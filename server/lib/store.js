import fs from 'node:fs/promises';
import { UPLOAD_TTL_MS } from '../config.js';

const files = new Map();

export function addFile(record) {
  files.set(record.id, record);
  return record;
}

export function getFile(id) {
  const record = files.get(id);
  if (!record) {
    return null;
  }
  if (Date.now() - record.createdAt > UPLOAD_TTL_MS) {
    void removeFile(id);
    return null;
  }
  return record;
}

export function listFiles() {
  const now = Date.now();
  const active = [];
  for (const [id, record] of files.entries()) {
    if (now - record.createdAt > UPLOAD_TTL_MS) {
      void removeFile(id);
    } else {
      active.push(record);
    }
  }
  return active.sort((a, b) => b.createdAt - a.createdAt);
}

export async function removeFile(id) {
  const record = files.get(id);
  if (!record) {
    return false;
  }
  files.delete(id);
  const paths = new Set([record.originalPath, record.pdfPath].filter(Boolean));
  await Promise.allSettled([...paths].map((filePath) => fs.rm(filePath, { force: true })));
  return true;
}

export async function sweepExpiredRecords() {
  const now = Date.now();
  const expiredIds = [];
  for (const [id, record] of files.entries()) {
    if (now - record.createdAt > UPLOAD_TTL_MS) {
      expiredIds.push(id);
    }
  }
  await Promise.allSettled(expiredIds.map((id) => removeFile(id)));
  return expiredIds.length;
}

export async function clearStore() {
  const ids = [...files.keys()];
  await Promise.allSettled(ids.map((id) => removeFile(id)));
}
