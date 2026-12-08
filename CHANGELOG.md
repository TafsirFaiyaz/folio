# Changelog

All notable changes to **Folio** are documented in this file.

## [1.0.0] — 2026-12-08

### Added
- **Unified Local-First Document Studio** merging the workflows of `pdf-merger`, `pdf-page-extractor`, and `markdown-studio` around a shared **Workspace Shelf**.
- **Merge Studio**: Multi-format upload (`.pdf`, `.docx`, `.doc`, `.md`), drag-to-reorder queue with accessible up/down controls, per-document page ranges with live validation, optional blank separator pages, custom output filenames, and LibreOffice / headless Chromium conversion.
- **Page Extractor**: Lazy-rendered `pdfjs-dist` thumbnail grid, high-resolution zoomable page preview stage, Click / Shift+Click / range-expression selection (`20-35`, `5, 8-12`), quick selection helpers (All, Clear, Invert, Odd, Even), ascending or custom click order extraction, and one-click handoff to Merge Studio.
- **Markdown Studio**: Split-view editor with 200 ms debounced live preview, draggable splitter, synchronized scrolling, formatting toolbar & shortcuts, syntax highlighting, footnotes, task lists, automatic Table of Contents (`[TOC]` or 3+ headings), three print themes (`GitHub`, `Clean`, `Academic`), standalone HTML export, print-ready PDF export with selectable vector page numbers, and one-click **Send to Merger**.
- **Editorial UI & Productivity**: Ivory Paper (light) & Warm Obsidian (dark) themes, self-hosted Inter/Space Grotesk/JetBrains Mono typography, `Ctrl+K` Command Palette, and `Ctrl+1/2/3` studio switching.
- **Verification & Deployment**: Vitest unit tests, Supertest end-to-end API tests, GitHub Actions CI matrix (Node 20 & 22), and Chromium-ready Dockerfile + Docker Compose setup.
