import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import {
  CLIENT_DIST_DIR,
  CONVERTED_DIR,
  HTML_MIME,
  MAX_FILES_PER_MERGE,
  MAX_FILE_SIZE,
  PDF_MIME,
  UPLOAD_TTL_MS,
  ensureDirectories,
} from './config.js';
import { HttpError } from './lib/errors.js';
import {
  baseName,
  extensionOf,
  looksLikeOle,
  looksLikePdf,
  looksLikeText,
  looksLikeZip,
  toExtractedFilename,
  toHtmlFilename,
  toPdfFilename,
} from './lib/filenames.js';
import {
  buildStandaloneHtml,
  deriveMarkdownTitle,
  renderMarkdownToPdf,
} from './lib/markdownEngine.js';
import { PageRangeError, describePages, parsePageRanges } from './lib/pageRanges.js';
import { extractPages, getPdfPageCount, mergeDocuments } from './lib/pdf.js';
import { addFile, getFile, listFiles, removeFile } from './lib/store.js';
import { uploadSingleFile } from './lib/upload.js';
import {
  convertWordToPdf,
  getMarkdownPdfInfo,
  getWordConversionInfo,
} from './lib/wordConverter.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        workerSrc: ["'self'", 'blob:'],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        fontSrc: ["'self'", 'data:'],
        connectSrc: ["'self'", 'blob:'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: null,
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use('/api', (_request, response, next) => {
  response.setHeader('Cache-Control', 'no-store');
  next();
});

app.get('/api/health', (_request, response) => {
  response.json({
    ok: true,
    name: 'Folio',
    version: '1.0.0',
    wordConversion: getWordConversionInfo(),
    markdownPdf: getMarkdownPdfInfo(),
    limits: {
      maxFiles: MAX_FILES_PER_MERGE,
      maxFileSize: MAX_FILE_SIZE,
      uploadTtlMs: UPLOAD_TTL_MS,
    },
  });
});

app.get('/api/files', (_request, response) => {
  response.json({
    files: listFiles().map(publicFile),
  });
});

app.post('/api/files', uploadSingleFile, async (request, response) => {
  if (!request.file) {
    throw new HttpError(400, 'No file was received. Choose a PDF, Word, or Markdown document.');
  }

  const uploaded = request.file;
  const extension = extensionOf(uploaded.originalname);
  const displayName = baseName(uploaded.originalname) || `document${extension}`;
  const id = crypto.randomUUID();
  const cleanupPaths = new Set([uploaded.path]);
  let pdfPath = uploaded.path;
  let converted = false;
  let engine = null;

  try {
    const header = await readHeader(uploaded.path, 512);

    if (extension === '.pdf' && !looksLikePdf(header)) {
      throw new HttpError(415, `"${displayName}" does not look like a valid PDF.`);
    }
    if (extension === '.docx' && !looksLikeZip(header)) {
      throw new HttpError(415, `"${displayName}" does not look like a valid DOCX file.`);
    }
    if (extension === '.doc' && !looksLikeOle(header)) {
      throw new HttpError(415, `"${displayName}" does not look like a valid DOC file.`);
    }
    if (['.md', '.markdown', '.txt'].includes(extension) && !looksLikeText(header)) {
      throw new HttpError(415, `"${displayName}" does not look like a plain-text Markdown file.`);
    }

    let pageCount;
    let finalSize = uploaded.size;

    if (extension === '.pdf') {
      pageCount = await getPdfPageCount(await fsp.readFile(uploaded.path));
    } else if (extension === '.docx' || extension === '.doc') {
      const conversionInfo = getWordConversionInfo();
      if (!conversionInfo.available) {
        throw new HttpError(
          503,
          'Word conversion is unavailable on this machine. Install Chrome, Edge, or LibreOffice.'
        );
      }
      pdfPath = path.join(CONVERTED_DIR, `${id}.pdf`);
      cleanupPaths.add(pdfPath);
      const conversion = await convertWordToPdf(uploaded.path, pdfPath, extension);
      const pdfBytes = await fsp.readFile(pdfPath);
      pageCount = await getPdfPageCount(pdfBytes);
      finalSize = pdfBytes.length;
      converted = true;
      engine = conversion.engine;
    } else {
      const mdInfo = getMarkdownPdfInfo();
      if (!mdInfo.available) {
        throw new HttpError(
          503,
          'Markdown-to-PDF conversion requires Chrome, Edge, Chromium, or Brave installed locally.'
        );
      }
      const rawMarkdown = await fsp.readFile(uploaded.path, 'utf8');
      const requestedTheme = String(request.query.theme || 'Clean');
      const pdfBytes = await renderMarkdownToPdf(rawMarkdown, {
        title: deriveMarkdownTitle(rawMarkdown, displayName),
        theme: requestedTheme,
        pageSize: 'A4',
        marginMm: 18,
        autoToc: true,
        pageNumbers: false,
      });
      pdfPath = path.join(CONVERTED_DIR, `${id}.pdf`);
      cleanupPaths.add(pdfPath);
      await fsp.writeFile(pdfPath, pdfBytes);
      pageCount = await getPdfPageCount(pdfBytes);
      finalSize = pdfBytes.length;
      converted = true;
      engine = 'chromium';
    }

    const record = addFile({
      id,
      name: displayName,
      kind: extension === '.markdown' ? 'md' : extension.slice(1),
      size: finalSize,
      pages: pageCount,
      originalPath: uploaded.path,
      pdfPath,
      converted,
      engine,
      source: 'upload',
      createdAt: Date.now(),
    });

    response.status(201).json({ file: publicFile(record) });
  } catch (error) {
    await Promise.allSettled(
      [...cleanupPaths].map((filePath) => fsp.rm(filePath, { force: true }))
    );
    throw error;
  }
});

app.get('/api/files/:id/content', async (request, response) => {
  const record = getFile(request.params.id);
  if (!record) {
    throw new HttpError(404, 'That document is no longer available. Upload it again.');
  }
  const bytes = await fsp.readFile(record.pdfPath);
  response.setHeader('Content-Type', PDF_MIME);
  response.setHeader('Content-Length', bytes.length);
  response.setHeader('Content-Disposition', `inline; filename="${safeAscii(record.name)}"`);
  response.send(bytes);
});

app.delete('/api/files/:id', async (request, response) => {
  const removed = await removeFile(request.params.id);
  if (!removed) {
    throw new HttpError(404, 'That document is no longer available. Upload it again.');
  }
  response.status(204).end();
});

app.post('/api/merge', async (request, response) => {
  const { files, outputName, blankPageBetween, saveToWorkspace } = request.body ?? {};

  if (!Array.isArray(files) || files.length === 0) {
    throw new HttpError(400, 'Add at least one document before merging.');
  }
  if (files.length > MAX_FILES_PER_MERGE) {
    throw new HttpError(400, `You can merge up to ${MAX_FILES_PER_MERGE} documents at once.`);
  }

  const documents = [];
  for (const item of files) {
    if (!item || typeof item.id !== 'string') {
      throw new HttpError(400, 'One of the documents in the list is invalid.');
    }
    const record = getFile(item.id);
    if (!record) {
      throw new HttpError(
        404,
        'One of the documents has expired. Remove it from the list and upload it again.'
      );
    }

    let pages;
    try {
      pages = parsePageRanges(item.pages, record.pages);
    } catch (error) {
      if (error instanceof PageRangeError) {
        throw new PageRangeError(`${record.name}: ${error.message}`);
      }
      throw error;
    }

    documents.push({
      bytes: await fsp.readFile(record.pdfPath),
      pages,
      name: record.name,
    });
  }

  const filename = toPdfFilename(outputName, 'merged.pdf');
  const startedAt = Date.now();
  const result = await mergeDocuments(documents, {
    blankPageBetween: blankPageBetween === true,
    title: filename.replace(/\.pdf$/i, ''),
  });
  const elapsedMs = Date.now() - startedAt;
  const buffer = Buffer.from(result.bytes);

  if (saveToWorkspace === true) {
    const savedRecord = await saveBufferToWorkspace(buffer, {
      name: filename,
      kind: 'pdf',
      pages: result.pageCount,
      source: 'merged',
    });
    response.status(201).json({
      file: publicFile(savedRecord),
      mergedFiles: result.documentCount,
      mergedPages: result.pageCount,
      elapsedMs,
    });
    return;
  }

  response.setHeader('Content-Type', PDF_MIME);
  response.setHeader('Content-Disposition', contentDisposition(filename));
  response.setHeader('Content-Length', buffer.length);
  response.setHeader('X-Merged-Files', String(result.documentCount));
  response.setHeader('X-Merged-Pages', String(result.pageCount));
  response.setHeader('X-Merge-Time', String(elapsedMs));
  response.setHeader(
    'Access-Control-Expose-Headers',
    'Content-Disposition, X-Merged-Files, X-Merged-Pages, X-Merge-Time'
  );
  response.send(buffer);
});

app.post('/api/extract', async (request, response) => {
  const {
    fileId,
    pages,
    range,
    outputName,
    preserveOrder = false,
    saveToWorkspace = false,
  } = request.body ?? {};

  if (!fileId || typeof fileId !== 'string') {
    throw new HttpError(400, 'Choose a PDF document before extracting pages.');
  }

  const record = getFile(fileId);
  if (!record) {
    throw new HttpError(404, 'That PDF has expired. Open or upload it again.');
  }

  let oneBasedPages = [];
  if (Array.isArray(pages) && pages.length > 0) {
    oneBasedPages = pages.map((p) => Number(p));
  } else if (typeof range === 'string' && range.trim()) {
    const zeroBased = parsePageRanges(range, record.pages);
    oneBasedPages = zeroBased.map((idx) => idx + 1);
  } else {
    throw new HttpError(400, 'Select at least one page or enter a valid page range.');
  }

  const filename = toExtractedFilename(record.name, outputName);
  const startedAt = Date.now();
  const sourceBytes = await fsp.readFile(record.pdfPath);
  const result = await extractPages(sourceBytes, oneBasedPages, {
    preserveOrder: preserveOrder === true,
    title: filename.replace(/\.pdf$/i, ''),
  });
  const elapsedMs = Date.now() - startedAt;
  const buffer = Buffer.from(result.bytes);

  if (saveToWorkspace === true) {
    const savedRecord = await saveBufferToWorkspace(buffer, {
      name: filename,
      kind: 'pdf',
      pages: result.pageCount,
      source: 'extracted',
    });
    response.status(201).json({
      file: publicFile(savedRecord),
      extractedPages: result.pageCount,
      selectionSummary: describePages(result.pages),
      elapsedMs,
    });
    return;
  }

  response.setHeader('Content-Type', PDF_MIME);
  response.setHeader('Content-Disposition', contentDisposition(filename));
  response.setHeader('Content-Length', buffer.length);
  response.setHeader('X-Extracted-Pages', String(result.pageCount));
  response.setHeader('X-Selection-Summary', describePages(result.pages));
  response.setHeader('X-Extract-Time', String(elapsedMs));
  response.setHeader(
    'Access-Control-Expose-Headers',
    'Content-Disposition, X-Extracted-Pages, X-Selection-Summary, X-Extract-Time'
  );
  response.send(buffer);
});

app.post('/api/markdown/export-html', (request, response) => {
  const {
    markdown = '',
    title,
    theme = 'GitHub',
    pageSize = 'A4',
    marginMm = 18,
    autoToc = true,
    outputName,
  } = request.body ?? {};

  const derivedTitle = title?.trim() || deriveMarkdownTitle(markdown, 'document');
  const filename = toHtmlFilename(outputName || derivedTitle, 'document.html');
  const html = buildStandaloneHtml(markdown, {
    title: derivedTitle,
    theme,
    pageSize,
    marginMm,
    autoToc,
  });

  const buffer = Buffer.from(html, 'utf8');
  response.setHeader('Content-Type', HTML_MIME);
  response.setHeader('Content-Disposition', contentDisposition(filename));
  response.setHeader('Content-Length', buffer.length);
  response.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
  response.send(buffer);
});

app.post('/api/markdown/export-pdf', async (request, response) => {
  const {
    markdown = '',
    title,
    theme = 'GitHub',
    pageSize = 'A4',
    marginMm = 18,
    autoToc = true,
    pageNumbers = false,
    outputName,
    saveToWorkspace = false,
  } = request.body ?? {};

  const derivedTitle = title?.trim() || deriveMarkdownTitle(markdown, 'document');
  const filename = toPdfFilename(outputName || derivedTitle, 'document.pdf');
  const startedAt = Date.now();

  const pdfBytes = await renderMarkdownToPdf(markdown, {
    title: derivedTitle,
    theme,
    pageSize,
    marginMm,
    autoToc,
    pageNumbers: pageNumbers === true,
  });

  const pageCount = await getPdfPageCount(pdfBytes);
  const elapsedMs = Date.now() - startedAt;
  const buffer = Buffer.from(pdfBytes);

  if (saveToWorkspace === true) {
    const savedRecord = await saveBufferToWorkspace(buffer, {
      name: filename,
      kind: 'md',
      pages: pageCount,
      converted: true,
      engine: 'chromium',
      source: 'markdown',
    });
    response.status(201).json({
      file: publicFile(savedRecord),
      pages: pageCount,
      elapsedMs,
    });
    return;
  }

  response.setHeader('Content-Type', PDF_MIME);
  response.setHeader('Content-Disposition', contentDisposition(filename));
  response.setHeader('Content-Length', buffer.length);
  response.setHeader('X-Export-Pages', String(pageCount));
  response.setHeader('X-Export-Time', String(elapsedMs));
  response.setHeader(
    'Access-Control-Expose-Headers',
    'Content-Disposition, X-Export-Pages, X-Export-Time'
  );
  response.send(buffer);
});

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'API endpoint not found.' });
});

if (fs.existsSync(CLIENT_DIST_DIR)) {
  app.use(
    express.static(CLIENT_DIST_DIR, {
      index: false,
      maxAge: '1h',
      setHeaders: (response, filePath) => {
        if (filePath.endsWith('index.html')) {
          response.setHeader('Cache-Control', 'no-cache');
        }
      },
    })
  );

  app.use((request, response, next) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      next();
      return;
    }
    response.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
  });
} else {
  app.get('/', (_request, response) => {
    response
      .status(503)
      .type('text/plain')
      .send('The Folio client has not been built yet. Run "npm run build" or "npm run dev".');
  });
}

app.use((_request, response) => {
  response.status(404).json({ error: 'Not found.' });
});

app.use((error, _request, response, _next) => {
  const status = resolveStatus(error);
  const message = resolveMessage(error, status);

  if (status >= 500) {
    console.error(error);
  }

  if (response.headersSent) {
    return;
  }

  response.status(status).json({ error: message });
});

async function saveBufferToWorkspace(buffer, meta) {
  await ensureDirectories();
  const id = crypto.randomUUID();
  const pdfPath = path.join(CONVERTED_DIR, `${id}.pdf`);
  await fsp.writeFile(pdfPath, buffer);
  return addFile({
    id,
    name: meta.name,
    kind: meta.kind ?? 'pdf',
    size: buffer.length,
    pages: meta.pages,
    originalPath: pdfPath,
    pdfPath,
    converted: meta.converted ?? false,
    engine: meta.engine ?? null,
    source: meta.source ?? 'generated',
    createdAt: Date.now(),
  });
}

function publicFile(record) {
  return {
    id: record.id,
    name: record.name,
    kind: record.kind,
    size: record.size,
    pages: record.pages,
    converted: record.converted,
    engine: record.engine,
    source: record.source ?? 'upload',
    createdAt: record.createdAt,
  };
}

async function readHeader(filePath, length) {
  const handle = await fsp.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(length);
    const { bytesRead } = await handle.read(buffer, 0, length, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

function safeAscii(filename) {
  return String(filename ?? 'document.pdf')
    .replace(/[^\x20-\x7e]/g, '_')
    .replace(/["\\]/g, '_');
}

function contentDisposition(filename) {
  const asciiFallback = safeAscii(filename);
  const encoded = encodeURIComponent(filename).replace(/['()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

function resolveStatus(error) {
  if (error?.code === 'LIMIT_FILE_SIZE') {
    return 413;
  }
  if (typeof error?.status === 'number' && error.status >= 400) {
    return error.status;
  }
  if (error?.type === 'entity.parse.failed') {
    return 400;
  }
  return 500;
}

function resolveMessage(error, status) {
  if (error?.code === 'LIMIT_FILE_SIZE') {
    return `That file is too large. Each file can be up to ${Math.round(
      MAX_FILE_SIZE / 1024 / 1024
    )} MB.`;
  }
  if (error?.code === 'LIMIT_UNEXPECTED_FILE') {
    return 'Upload one file at a time using the "file" field.';
  }
  if (error?.type === 'entity.parse.failed') {
    return 'The request body was not valid JSON.';
  }
  if (status >= 500) {
    return 'Something went wrong while processing your document. Please try again.';
  }
  return error?.message || 'The request could not be completed.';
}

export default app;
export { ensureDirectories };
