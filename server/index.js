import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import app, { ensureDirectories } from './app.js';
import { startCleanupTimer, sweepStaleFiles } from './lib/cleanup.js';
import { getMarkdownPdfInfo, getWordConversionInfo } from './lib/wordConverter.js';

export async function startServer({
  port = Number(process.env.PORT) || 3000,
  host = '127.0.0.1',
} = {}) {
  await ensureDirectories();
  await sweepStaleFiles();
  const cleanupTimer = startCleanupTimer();

  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(port, host, () => resolve(instance));
    instance.once('error', reject);
  });

  const address = server.address();
  const boundPort = typeof address === 'object' && address ? address.port : port;

  const word = getWordConversionInfo();
  const mdPdf = getMarkdownPdfInfo();
  console.log(`Folio server running at http://${host}:${boundPort}`);
  console.log(`  Word engine:         ${word.label}`);
  console.log(`  Markdown PDF engine: ${mdPdf.label}`);

  const close = () =>
    new Promise((resolve) => {
      clearInterval(cleanupTimer);
      server.close(() => resolve());
    });

  return { server, port: boundPort, host, close };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  startServer()
    .then(({ close }) => {
      const shutdown = () => {
        void close().finally(() => process.exit(0));
      };
      process.on('SIGINT', shutdown);
      process.on('SIGTERM', shutdown);
    })
    .catch((error) => {
      console.error('Failed to start Folio server:', error);
      process.exit(1);
    });
}
