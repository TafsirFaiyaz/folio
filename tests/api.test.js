import { PDFDocument } from 'pdf-lib';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app, { ensureDirectories } from '../server/app.js';
import { clearStore } from '../server/lib/store.js';

async function createSamplePdf(pageCount) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i += 1) {
    doc.addPage([400 + i * 20, 600]);
  }
  return Buffer.from(await doc.save());
}

describe('Folio Express API', () => {
  beforeAll(async () => {
    await ensureDirectories();
  });

  afterAll(async () => {
    await clearStore();
  });

  it('reports health, engines, and upload limits', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.name).toBe('Folio');
    expect(res.body.limits.maxFiles).toBe(20);
  });

  it('rejects files with invalid magic bytes', async () => {
    const res = await request(app)
      .post('/api/files')
      .attach('file', Buffer.from('not really a pdf'), 'fake.pdf')
      .expect(415);
    expect(res.body.error).toMatch(/valid PDF/i);
  });

  it('supports end-to-end upload -> extract to workspace -> merge workflow', async () => {
    const pdfA = await createSamplePdf(4);
    const pdfB = await createSamplePdf(2);

    const upA = await request(app)
      .post('/api/files')
      .attach('file', pdfA, 'book.pdf')
      .expect(201);
    expect(upA.body.file.pages).toBe(4);

    const upB = await request(app)
      .post('/api/files')
      .attach('file', pdfB, 'cover.pdf')
      .expect(201);

    // Fetch raw PDF content for preview rendering
    const contentRes = await request(app)
      .get(`/api/files/${upA.body.file.id}/content`)
      .expect(200);
    expect(contentRes.headers['content-type']).toMatch(/application\/pdf/);

    // Extract pages 2 and 4 from book.pdf directly onto the Workspace Shelf
    const extractRes = await request(app)
      .post('/api/extract')
      .send({
        fileId: upA.body.file.id,
        pages: [2, 4],
        saveToWorkspace: true,
      })
      .expect(201);
    expect(extractRes.body.extractedPages).toBe(2);
    expect(extractRes.body.file.name).toBe('book_selected_pages.pdf');

    // Merge cover.pdf + extracted slice into a single downloaded PDF
    const mergeRes = await request(app)
      .post('/api/merge')
      .send({
        files: [
          { id: upB.body.file.id, pages: '1' },
          { id: extractRes.body.file.id, pages: '' },
        ],
        outputName: 'dossier.pdf',
        blankPageBetween: true,
      })
      .expect(200);

    expect(mergeRes.headers['x-merged-files']).toBe('2');
    expect(mergeRes.headers['x-merged-pages']).toBe('4'); // 1 + blank + 2
    expect(mergeRes.headers['content-disposition']).toContain('dossier.pdf');

    // Cleanup deletion
    await request(app).delete(`/api/files/${upA.body.file.id}`).expect(204);
  });

  it('exports standalone single-file HTML from Markdown', async () => {
    const res = await request(app)
      .post('/api/markdown/export-html')
      .send({
        markdown: '# Release Notes\n\n- [x] Ready to ship',
        theme: 'Academic',
        pageSize: 'A4',
        marginMm: 20,
      })
      .expect(200);

    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('Release Notes');
    expect(res.text).toContain('Cambria');
  });
});
