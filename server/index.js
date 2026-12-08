import 'dotenv/config';
import app, { ensureDirectories } from './app.js';
import { startCleanupTimer, sweepStaleFiles } from './lib/cleanup.js';
import { getMarkdownPdfInfo, getWordConversionInfo } from './lib/wordConverter.js';

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  await ensureDirectories();
  await sweepStaleFiles();
  startCleanupTimer();

  const server = app.listen(PORT, '127.0.0.1', () => {
    const word = getWordConversionInfo();
    const mdPdf = getMarkdownPdfInfo();
    console.log(`Folio server running at http://localhost:${PORT}`);
    console.log(`  Word engine:         ${word.label}`);
    console.log(`  Markdown PDF engine: ${mdPdf.label}`);
  });

  const shutdown = () => {
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((error) => {
  console.error('Failed to start Folio server:', error);
  process.exit(1);
});
