import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const ROOT_DIR = path.resolve(__dirname, '..');
export const CLIENT_DIST_DIR = path.join(ROOT_DIR, 'dist');
export const DATA_DIR = process.env.FOLIO_DATA_DIR
  ? path.resolve(process.env.FOLIO_DATA_DIR)
  : path.join(ROOT_DIR, '.data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export const CONVERTED_DIR = path.join(DATA_DIR, 'converted');

export const MAX_FILES_PER_MERGE = 20;
export const MAX_FILE_SIZE = 60 * 1024 * 1024; // 60 MB
export const UPLOAD_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
export const CLEANUP_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

export const PDF_MIME = 'application/pdf';
export const HTML_MIME = 'text/html; charset=utf-8';

export const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.docx',
  '.doc',
  '.md',
  '.markdown',
  '.txt',
]);

export async function ensureDirectories() {
  await Promise.all([
    fs.mkdir(DATA_DIR, { recursive: true }),
    fs.mkdir(UPLOAD_DIR, { recursive: true }),
    fs.mkdir(CONVERTED_DIR, { recursive: true }),
  ]);
}
