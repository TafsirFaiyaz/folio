import { describe, expect, it } from 'vitest';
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
} from '../server/lib/filenames.js';

describe('filename helpers', () => {
  it('strips path segments and unsafe characters', () => {
    expect(baseName('C:\\Users\\demo\\report:final?.pdf')).toBe('reportfinal.pdf');
    expect(extensionOf('notes/Brief.MD')).toBe('.md');
  });

  it('normalizes output PDF, HTML, and extracted filenames', () => {
    expect(toPdfFilename('quarterly-report')).toBe('quarterly-report.pdf');
    expect(toPdfFilename('   ', 'fallback.pdf')).toBe('fallback.pdf');
    expect(toHtmlFilename('handbook.html')).toBe('handbook.html');
    expect(toExtractedFilename('thesis.pdf')).toBe('thesis_selected_pages.pdf');
    expect(toExtractedFilename('thesis.pdf', 'chapter-3')).toBe('chapter-3.pdf');
  });

  it('detects magic bytes accurately', () => {
    expect(looksLikePdf(Buffer.from('%PDF-1.7\n'))).toBe(true);
    expect(looksLikePdf(Buffer.from('not a pdf'))).toBe(false);
    expect(looksLikeZip(Buffer.from([0x50, 0x4b, 0x03, 0x04]))).toBe(true);
    expect(looksLikeOle(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))).toBe(true);
    expect(looksLikeText(Buffer.from('# Markdown heading\n'))).toBe(true);
    expect(looksLikeText(Buffer.from([0x41, 0x00, 0x42]))).toBe(false);
  });
});
