<div align="center">
  <img src="client/public/favicon.svg" width="68" height="68" alt="Folio logo" />
  <h1>Folio</h1>
  <p><strong>Local-first Document Studio — Write Markdown, Extract PDF Pages, and Merge PDF, Word &amp; Markdown in one elegant workspace.</strong></p>
  <p>
    <a href="https://github.com/TafsirFaiyaz/folio/actions/workflows/ci.yml">
      <img src="https://github.com/TafsirFaiyaz/folio/actions/workflows/ci.yml/badge.svg" alt="CI status" />
    </a>
    <img src="https://img.shields.io/badge/node-20%2B-3c873a" alt="Node 20+" />
    <img src="https://img.shields.io/badge/react-19-2952cc" alt="React 19" />
    <img src="https://img.shields.io/badge/license-MIT-c84b31" alt="MIT license" />
  </p>
  <p>
    <a href="https://github.com/TafsirFaiyaz/folio/releases/latest/download/Folio-1.0.0-Portable.exe">
      <img src="https://img.shields.io/badge/Download-Folio%20Portable%20(.exe)-2952cc?style=for-the-badge&logo=windows11&logoColor=white" alt="Download Folio Portable for Windows" />
    </a>
    <a href="https://github.com/TafsirFaiyaz/folio/releases/latest/download/Folio-1.0.0-Setup.exe">
      <img src="https://img.shields.io/badge/Download-Folio%20Installer%20(.exe)-c84b31?style=for-the-badge&logo=windows11&logoColor=white" alt="Download Folio Installer for Windows" />
    </a>
  </p>
</div>

## Download for Windows

No Node.js or Python installation needed — grab a ready-to-run 64-bit Windows `.exe` from the [latest release](https://github.com/TafsirFaiyaz/folio/releases/latest):

- **[⬇ Folio-1.0.0-Portable.exe](https://github.com/TafsirFaiyaz/folio/releases/latest/download/Folio-1.0.0-Portable.exe)** — Single portable executable, double-click and run immediately.
- **[⬇ Folio-1.0.0-Setup.exe](https://github.com/TafsirFaiyaz/folio/releases/latest/download/Folio-1.0.0-Setup.exe)** — Standard Windows installer with Start Menu and Desktop shortcuts.

> *(Windows SmartScreen may warn on unsigned open-source builds: click **More info → Run anyway**.)*

**Folio** unifies three focused local-first document utilities — [PDF Merger](https://github.com/TafsirFaiyaz/pdf-merger), [PDF Page Extractor](https://github.com/TafsirFaiyaz/pdf-page-extractor), and [Markdown Studio](https://github.com/TafsirFaiyaz/markdown-studio) — into a single cohesive desktop-grade application powered by a shared **Workspace Shelf**.

No accounts, no cloud uploads, no telemetry. Every conversion, preview, page extraction, and merge runs strictly on your own machine.

---

## Why Folio?

Instead of switching between three separate apps and juggling temporary files on disk, Folio connects every studio through a shared **Workspace Shelf**:

1. **Draft a cover letter, brief, or report** in **Markdown Studio** with live preview and print themes (`GitHub`, `Clean`, `Academic`), then click **Send to Merger** to compile a print-ready PDF directly into your merge queue.
2. **Open a 60-page PDF** in **Page Extractor**, visually inspect pages with lazy-rendered thumbnails and a zoomable high-res preview, select `20-35` or click individual pages, and click **Send Selected Pages to Merge Studio**.
3. **Combine PDFs, Word documents (`.docx` / `.doc`), and Markdown files** in **Merge Studio** in exact drag-and-drop order with per-document page ranges and optional blank separator pages.

---

## Workspaces & Features

### 1. Merge Studio
- Drag-and-drop upload for **`.pdf`**, **`.docx`**, **`.doc`**, and **`.md`** files
- Multi-file queue with drag-to-reorder handles and accessible Move Up / Move Down buttons
- Per-document page ranges (`1-3, 5, 8-`, `-3`, `all`, or blank) with instant inline validation
- Optional blank separator page between documents & custom output filename
- Word → PDF conversion via **LibreOffice** (highest fidelity + legacy `.doc`) or **Headless Chromium** (Mammoth + `sanitize-html`)
- One-click **Inspect Pages** button on any row to jump straight to Page Extractor
- Success dialog with file count, page count, size, elapsed time, and **Inspect Pages** / **Download Again**
- Automatic 2-hour TTL cleanup sweep for temporary uploaded & converted files

### 2. Page Extractor
- Open local PDFs (`Ctrl+O` or drag-and-drop) or pull any document from the **Workspace Shelf**
- Visual **page thumbnail grid** rendered locally with `pdfjs-dist` (lazy-rendered for large PDFs)
- High-resolution **live page preview stage** with Zoom In / Zoom Out / Fit and Next / Previous navigation
- Flexible selection: Click to toggle, **Shift+Click** range selection, typed range expressions (`20-35`, `5, 8-12`), plus **All**, **Clear**, **Invert**, **Odd**, and **Even** helpers
- Preserves original PDF untouched; defaults output to `<original>_selected_pages.pdf`
- Choice of ascending document order or custom click order
- **Make New PDF from Selected Pages** or **Send Selected Pages to Merge Studio**

### 3. Markdown Studio
- Split-view monospace editor and **200 ms debounced** live HTML preview
- Draggable resizable splitter, optional **synchronized scrolling**, and preview toggle (`Ctrl+Shift+P`)
- Full Markdown support: headings, bold/italic/strikethrough, GFM tables, blockquotes, links, images, fenced code blocks with `highlight.js` syntax highlighting, task lists, footnotes, and **Automatic Table of Contents** (auto-inserted after `<h1>` for 3+ headings, or explicit `[TOC]`)
- Three signature print themes: **GitHub**, **Clean**, and **Academic**
- **Print-ready PDF export** (`Ctrl+E`) with A4 / US Letter, adjustable margins (10–34 mm), and selectable vector page numbers (`1 / N`)
- **Standalone single-file HTML export** (`Ctrl+Shift+E`) with embedded CSS and print stylesheet
- Auto-saved local drafts, recent documents menu, formatting toolbar, and status bar (word count, characters, reading time, cursor `Ln, Col`)

### 4. Unified Studio Experience
- **Ivory Paper (Light)** and **Warm Obsidian (Dark)** editorial themes with self-hosted Inter, Space Grotesk, and JetBrains Mono fonts
- **Workspace Shelf** slide-over drawer sharing uploaded, extracted, merged, and compiled Markdown PDFs across all studios
- **Command Palette (`Ctrl+K`)** for instant studio switching and actions

---

## Keyboard Shortcuts

| Shortcut | Scope | Action |
| --- | --- | --- |
| `Ctrl+1` / `Ctrl+2` / `Ctrl+3` | Global | Switch between Merge, Extract, and Markdown studios |
| `Ctrl+K` | Global | Open Command Palette |
| `Ctrl+O` | Extract / Markdown | Open a PDF or Markdown file |
| `Ctrl+N` | Markdown | New document |
| `Ctrl+S` | Markdown | Save `.md` file |
| `Ctrl+E` | Markdown | Export print-ready PDF dialog |
| `Ctrl+Shift+E` | Markdown | Export standalone single-file HTML |
| `Ctrl+Shift+P` | Markdown | Toggle live preview pane |
| `Ctrl+B` / `Ctrl+I` | Markdown Editor | Wrap selection in `**bold**` / `*italic*` |
| `F5` | Markdown | Force refresh live preview |

---

## Quick Start

**Requirements:** Node.js 20 or newer. For Word (`.docx`) and Markdown → PDF rendering, have one of the following installed locally:
- Google Chrome, Microsoft Edge, Chromium, or Brave
- [LibreOffice](https://www.libreoffice.org/) (recommended for highest Word fidelity and legacy `.doc` support)

PDF merging, PDF page extraction, and Markdown live preview / HTML export work without any external browser binary.

```bash
git clone https://github.com/TafsirFaiyaz/folio.git
cd folio
npm install
npm run dev
```

Open **http://localhost:5173** (Vite proxies `/api` to the local Express server on port `3000`).

### Production Mode

```bash
npm run build
npm start
```

Open **http://localhost:3000**.

### Docker

The included Dockerfile bundles Chromium so Word and Markdown PDF conversion work out of the box:

```bash
docker compose up --build
```

---

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service status, detected Word/Markdown PDF engines, and upload limits |
| `GET` | `/api/files` | List active documents on the Workspace Shelf |
| `POST` | `/api/files` | Upload `.pdf`, `.docx`, `.doc`, or `.md` (`file` multipart field) |
| `GET` | `/api/files/:id/content` | Stream stored PDF bytes for in-browser preview |
| `DELETE` | `/api/files/:id` | Delete a document from the shelf immediately |
| `POST` | `/api/merge` | Merge ordered documents with page ranges (`saveToWorkspace: true` optional) |
| `POST` | `/api/extract` | Extract selected pages into a new PDF (`saveToWorkspace: true` optional) |
| `POST` | `/api/markdown/export-html` | Export self-contained standalone HTML with print CSS |
| `POST` | `/api/markdown/export-pdf` | Render print-ready PDF with margins, theme, and optional vector page numbers |

---

## Project Structure

```text
folio/
├── client/                     # React 19 + TypeScript + Vite frontend
│   ├── public/favicon.svg
│   └── src/
│       ├── components/
│       │   ├── merge/          # Merge Studio (Dropzone, FileRow, MergePanel, SuccessDialog)
│       │   ├── extractor/      # Page Extractor (ExtractorStudio, PageThumbnail, PagePreviewStage)
│       │   ├── markdown/       # Markdown Studio (MarkdownStudio, PdfExportDialog)
│       │   ├── Header.tsx
│       │   ├── CommandPalette.tsx
│       │   ├── WorkspaceShelfDrawer.tsx
│       │   └── Toasts.tsx
│       ├── hooks/useTheme.ts
│       ├── lib/                # pdfjs worker, client markdown renderer, range & file helpers
│       ├── api.ts
│       ├── styles.css          # Ivory Paper & Warm Obsidian design tokens
│       └── App.tsx
├── server/                     # Express 5 local API & document engines
│   ├── app.js
│   ├── config.js
│   ├── index.js
│   └── lib/
│       ├── browser.js          # Chrome/Edge/Brave/LibreOffice discovery
│       ├── cleanup.js          # 2-hour TTL orphaned-file sweeper
│       ├── filenames.js        # Sanitization & magic-byte checks
│       ├── markdownEngine.js   # Markdown-it + Highlight.js + auto-TOC + Chromium PDF export
│       ├── pageRanges.js       # Page range parser & compressor
│       ├── pdf.js              # pdf-lib merge, extract, and vector page-number stamper
│       ├── store.js            # In-memory Workspace Shelf store
│       ├── upload.js           # Multer configuration
│       └── wordConverter.js    # LibreOffice & Mammoth + headless Chromium pipeline
├── shared/
│   └── markdownThemes.js       # Shared GitHub, Clean & Academic print stylesheets
├── tests/                      # Vitest unit & Supertest integration tests
├── .github/workflows/ci.yml    # GitHub Actions CI (Node 20 & 22)
├── Dockerfile
└── docker-compose.yml
```

---

## Development & Tests

| Command | Description |
| --- | --- |
| `npm run dev` | Run Express API and Vite dev server together with hot reload |
| `npm run typecheck` | Run strict TypeScript type-checking (`tsc --noEmit`) |
| `npm run build` | Type-check and build optimized production client bundle to `dist/` |
| `npm run desktop:dev` | Run Vite + Electron desktop window together in development |
| `npm run desktop:build` | Build both Windows Portable and NSIS Setup `.exe` binaries to `release/` |
| `npm run icons:generate` | Regenerate `build/icon.png` and `build/icon.ico` |
| `npm start` | Serve built client and API from `http://localhost:3000` |
| `npm test` | Run Vitest unit and Supertest API test suite |

---

## License

[MIT](LICENSE) © 2026 [Tafsir Ahmed Faiyaz](https://github.com/TafsirFaiyaz)
