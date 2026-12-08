import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { HttpError } from './errors.js';

export class PdfProcessingError extends HttpError {
  constructor(message) {
    super(422, message);
    this.name = 'PdfProcessingError';
  }
}

/** Load a PDF and return its page count, with friendly errors. */
export async function getPdfPageCount(bytes) {
  const document = await loadPdf(bytes);
  return document.getPageCount();
}

export async function loadPdf(bytes) {
  try {
    return await PDFDocument.load(bytes, {
      updateMetadata: false,
      throwOnInvalidObject: false,
    });
  } catch (error) {
    const message = String(error?.message ?? '');
    if (/encrypt/i.test(message)) {
      throw new PdfProcessingError(
        'This PDF is password-protected. Remove the password and upload it again.'
      );
    }
    throw new PdfProcessingError(
      'This file could not be read as a valid PDF. It may be damaged or incomplete.'
    );
  }
}

/**
 * Merge PDFs in order. Each document is { bytes, pages } where pages is a
 * zero-based page index array returned by parsePageRanges().
 */
export async function mergeDocuments(documents, options = {}) {
  const { blankPageBetween = false, title } = options;

  if (!Array.isArray(documents) || documents.length === 0) {
    throw new HttpError(400, 'Add at least one document before merging.');
  }

  const merged = await PDFDocument.create();

  for (let index = 0; index < documents.length; index += 1) {
    const document = documents[index];
    if (!document.pages || document.pages.length === 0) {
      throw new HttpError(400, 'Every document needs at least one page selected.');
    }

    const source = await loadPdf(document.bytes);
    const lastPageNumber = source.getPageCount();
    const invalidPage = document.pages.find(
      (pageIndex) => !Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex >= lastPageNumber
    );
    if (invalidPage !== undefined) {
      throw new HttpError(400, 'A selected page does not exist in one of the documents.');
    }

    const copiedPages = await merged.copyPages(source, document.pages);
    for (const page of copiedPages) {
      merged.addPage(page);
    }

    if (blankPageBetween && index < documents.length - 1) {
      const lastPage = copiedPages.at(-1);
      const size = lastPage ? lastPage.getSize() : { width: 595.28, height: 841.89 };
      merged.addPage([size.width, size.height]);
    }
  }

  if (merged.getPageCount() === 0) {
    throw new HttpError(400, 'The selection produced an empty PDF.');
  }

  if (title) {
    merged.setTitle(title);
  }
  merged.setAuthor('Folio Document Studio');
  merged.setCreator('Folio Document Studio');
  merged.setProducer('Folio Document Studio');
  merged.setCreationDate(new Date());
  merged.setModificationDate(new Date());

  return {
    bytes: await merged.save(),
    pageCount: merged.getPageCount(),
    documentCount: documents.length,
  };
}

/**
 * Extract specific 1-based page numbers from a PDF into a new PDF.
 * Original bytes are never mutated.
 */
export async function extractPages(sourceBytes, oneBasedPages, options = {}) {
  const { preserveOrder = false, title } = options;

  if (!Array.isArray(oneBasedPages) || oneBasedPages.length === 0) {
    throw new HttpError(400, 'Select at least one page to extract.');
  }

  const source = await loadPdf(sourceBytes);
  const totalPages = source.getPageCount();

  const seen = new Set();
  let ordered = [];
  for (const pageNum of oneBasedPages) {
    if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > totalPages) {
      throw new HttpError(
        400,
        `Page ${pageNum} is out of range. This document has ${totalPages} page(s).`
      );
    }
    if (!seen.has(pageNum)) {
      seen.add(pageNum);
      ordered.push(pageNum);
    }
  }

  if (!preserveOrder) {
    ordered = ordered.sort((a, b) => a - b);
  }

  const zeroBased = ordered.map((pageNum) => pageNum - 1);
  const extracted = await PDFDocument.create();
  const copied = await extracted.copyPages(source, zeroBased);
  for (const page of copied) {
    extracted.addPage(page);
  }

  if (title) {
    extracted.setTitle(title);
  }
  extracted.setAuthor('Folio Document Studio');
  extracted.setCreator('Folio Document Studio');
  extracted.setProducer('Folio Document Studio');
  extracted.setCreationDate(new Date());
  extracted.setModificationDate(new Date());

  return {
    bytes: await extracted.save(),
    pageCount: extracted.getPageCount(),
    pages: ordered,
  };
}

/**
 * Stamp selectable vector page numbers ("1 / N") in the bottom margin of a PDF.
 */
export async function stampPageNumbers(pdfBytes, options = {}) {
  const { format = 'of', fontSize = 9, bottomOffsetPt = 20 } = options;
  const doc = await loadPdf(pdfBytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;

  pages.forEach((page, index) => {
    const label = format === 'simple' ? String(index + 1) : `${index + 1} / ${total}`;
    const textWidth = font.widthOfTextAtSize(label, fontSize);
    const { width } = page.getSize();
    page.drawText(label, {
      x: (width - textWidth) / 2,
      y: bottomOffsetPt,
      size: fontSize,
      font,
      color: rgb(0.42, 0.44, 0.48),
    });
  });

  return doc.save();
}
