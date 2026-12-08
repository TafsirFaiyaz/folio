import path from 'node:path';

const UNSAFE_CHARS = /[<>:"/\\|?*\u0000-\u001F]/g;

/** Return a clean basename stripped of path segments and control characters. */
export function baseName(filename) {
  const raw = String(filename ?? '')
    .replaceAll('\\', '/')
    .split('/')
    .pop();
  return (raw ?? '').replace(UNSAFE_CHARS, '').trim();
}

/** Return the lowercased extension including the leading dot, or "". */
export function extensionOf(filename) {
  return path.extname(baseName(filename)).toLowerCase();
}

/** Return filename stem without its final extension. */
export function stemOf(filename, fallback = 'document') {
  const clean = baseName(filename);
  const ext = path.extname(clean);
  const stem = (ext ? clean.slice(0, -ext.length) : clean).replace(/\.+$/, '').trim();
  return stem || fallback;
}

/** Produce a safe `.pdf` filename from arbitrary user input. */
export function toPdfFilename(input, fallback = 'merged.pdf') {
  const clean = baseName(input)
    .replace(/\.pdf$/i, '')
    .replace(/\.+$/, '')
    .trim()
    .slice(0, 120);
  if (!clean) {
    return fallback;
  }
  return `${clean}.pdf`;
}

/** Produce a safe `.html` filename from arbitrary user input. */
export function toHtmlFilename(input, fallback = 'document.html') {
  const clean = baseName(input)
    .replace(/\.html?$/i, '')
    .replace(/\.+$/, '')
    .trim()
    .slice(0, 120);
  if (!clean) {
    return fallback;
  }
  return `${clean}.html`;
}

/** Default output name for PDF Page Extractor: `<stem>_selected_pages.pdf`. */
export function toExtractedFilename(originalName, customOutputName) {
  if (customOutputName && String(customOutputName).trim()) {
    return toPdfFilename(customOutputName, 'selected_pages.pdf');
  }
  const stem = stemOf(originalName, 'document').slice(0, 100);
  return `${stem}_selected_pages.pdf`;
}

/** PDF files start with `%PDF-` (allowing up to 4 leading whitespace/BOM bytes). */
export function looksLikePdf(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) {
    return false;
  }
  const head = buffer.subarray(0, Math.min(buffer.length, 16)).toString('latin1');
  return head.includes('%PDF-');
}

/** DOCX files are ZIP archives starting with `PK\x03\x04` (or empty/spanned ZIP). */
export function looksLikeZip(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) {
    return false;
  }
  return (
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07) &&
    (buffer[3] === 0x04 || buffer[3] === 0x06 || buffer[3] === 0x08)
  );
}

/** Legacy DOC files use the OLE2 Compound Document header `D0 CF 11 E0 A1 B1 1A E1`. */
export function looksLikeOle(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8) {
    return false;
  }
  const magic = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
  return magic.every((byte, idx) => buffer[idx] === byte);
}

/** Reject obvious binary payloads masquerading as Markdown/text. */
export function looksLikeText(buffer) {
  if (!Buffer.isBuffer(buffer)) {
    return false;
  }
  const sample = buffer.subarray(0, Math.min(buffer.length, 512));
  for (let i = 0; i < sample.length; i += 1) {
    if (sample[i] === 0x00) {
      return false;
    }
  }
  return true;
}
