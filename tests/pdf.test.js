import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import {
  extractPages,
  getPdfPageCount,
  mergeDocuments,
  stampPageNumbers,
} from '../server/lib/pdf.js';

async function makePdf(pageSizes) {
  const doc = await PDFDocument.create();
  for (const [width, height] of pageSizes) {
    doc.addPage([width, height]);
  }
  return Buffer.from(await doc.save());
}

describe('PDF engine', () => {
  it('merges multiple PDFs in exact order with optional blank pages', async () => {
    const first = await makePdf([
      [400, 600],
      [420, 600],
    ]);
    const second = await makePdf([
      [500, 700],
      [520, 700],
      [540, 700],
    ]);

    const result = await mergeDocuments(
      [
        { bytes: first, pages: [1] },
        { bytes: second, pages: [0, 2] },
      ],
      { blankPageBetween: true, title: 'Combined' }
    );

    expect(result.documentCount).toBe(2);
    expect(result.pageCount).toBe(4); // 1 + blank + 2

    const merged = await PDFDocument.load(result.bytes);
    expect(Math.round(merged.getPage(0).getSize().width)).toBe(420);
    expect(Math.round(merged.getPage(1).getSize().width)).toBe(420); // blank matches prev
    expect(Math.round(merged.getPage(2).getSize().width)).toBe(500);
    expect(Math.round(merged.getPage(3).getSize().width)).toBe(540);
  });

  it('extracts selected pages in ascending or custom click order', async () => {
    const source = await makePdf([
      [300, 400],
      [350, 400],
      [400, 400],
      [450, 400],
    ]);

    const asc = await extractPages(source, [4, 2], { preserveOrder: false });
    expect(asc.pages).toEqual([2, 4]);
    expect(asc.pageCount).toBe(2);
    const ascDoc = await PDFDocument.load(asc.bytes);
    expect(Math.round(ascDoc.getPage(0).getSize().width)).toBe(350);
    expect(Math.round(ascDoc.getPage(1).getSize().width)).toBe(450);

    const custom = await extractPages(source, [4, 2], { preserveOrder: true });
    expect(custom.pages).toEqual([4, 2]);
    const customDoc = await PDFDocument.load(custom.bytes);
    expect(Math.round(customDoc.getPage(0).getSize().width)).toBe(450);
    expect(Math.round(customDoc.getPage(1).getSize().width)).toBe(350);
  });

  it('stamps vector page numbers without altering page count', async () => {
    const source = await makePdf([
      [595, 842],
      [595, 842],
      [595, 842],
    ]);
    const stamped = await stampPageNumbers(source);
    expect(await getPdfPageCount(stamped)).toBe(3);
    expect(stamped.length).toBeGreaterThan(source.length);
  });
});
