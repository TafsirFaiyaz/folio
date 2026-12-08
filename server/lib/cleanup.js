import fs from 'node:fs/promises';
import path from 'node:path';
import {
  CLEANUP_INTERVAL_MS,
  CONVERTED_DIR,
  UPLOAD_DIR,
  UPLOAD_TTL_MS,
} from '../config.js';
import { sweepExpiredRecords } from './store.js';

export async function sweepStaleFiles(maxAgeMs = UPLOAD_TTL_MS) {
  await sweepExpiredRecords();
  const now = Date.now();
  let removed = 0;

  for (const directory of [UPLOAD_DIR, CONVERTED_DIR]) {
    let entries = [];
    try {
      entries = await fs.readdir(directory, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (!entry.isFile()) {
        continue;
      }
      const fullPath = path.join(directory, entry.name);
      try {
        const stats = await fs.stat(fullPath);
        if (now - stats.mtimeMs > maxAgeMs) {
          await fs.rm(fullPath, { force: true });
          removed += 1;
        }
      } catch {
        // File already removed.
      }
    }
  }

  return removed;
}

export function startCleanupTimer() {
  const timer = setInterval(() => {
    void sweepStaleFiles();
  }, CLEANUP_INTERVAL_MS);
  timer.unref?.();
  return timer;
}
