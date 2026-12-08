import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import hljs from 'highlight.js';
import MarkdownIt from 'markdown-it';
import footnotePlugin from 'markdown-it-footnote';
import taskListsPlugin from 'markdown-it-task-lists';
import { buildDocumentCss } from '../../shared/markdownThemes.js';
import { stampPageNumbers } from './pdf.js';
import { printHtmlToPdf } from './wordConverter.js';

function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function slugify(text) {
  return String(text ?? '')
    .toLowerCase()
    .trim()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'section';
}

function createMarkdownRenderer() {
  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
    highlight(str, lang) {
      if (lang && hljs.getLanguage(lang)) {
        try {
          return `<pre class="hljs"><code>${hljs.highlight(str, { language: lang, ignoreIllegals: true }).value}</code></pre>`;
        } catch {
          // fallback below
        }
      }
      return `<pre class="hljs"><code>${escapeHtml(str)}</code></pre>`;
    },
  });

  md.use(footnotePlugin);
  md.use(taskListsPlugin, { enabled: false, label: true });
  return md;
}

/** Derive best-effort document title from first ATX heading. */
export function deriveMarkdownTitle(markdownText, fallback = 'Untitled Document') {
  for (const line of String(markdownText ?? '').split(/\r?\n/)) {
    const match = /^\s{0,3}#{1,6}\s+(.*\S)\s*$/.exec(line);
    if (match) {
      const cleaned = match[1].replace(/[*_`[\]]/g, '').trim();
      if (cleaned) {
        return cleaned;
      }
    }
  }
  return fallback;
}

/**
 * Render Markdown to HTML fragment + automatic or explicit `[TOC]` table of contents.
 * Matches Markdown Studio's behavior: inserts TOC after first <h1> when 3+ headings exist.
 */
export function renderMarkdownToFragment(markdownText, { autoToc = true } = {}) {
  const source = String(markdownText ?? '');
  const md = createMarkdownRenderer();
  const hasExplicitToc = /^\s*\[TOC\]\s*$/im.test(source);
  const prepared = hasExplicitToc
    ? source.replace(/^\s*\[TOC\]\s*$/gim, '\n<!--FOLIO_TOC_PLACEHOLDER-->\n')
    : source;

  let body = md.render(prepared);

  // Assign deterministic IDs to headings and collect TOC entries (H2-H4)
  const slugCounts = new Map();
  const tocEntries = [];

  body = body.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/gi, (full, levelStr, inner) => {
    const level = Number(levelStr);
    const plain = inner.replace(/<[^>]+>/g, '').trim();
    const baseSlug = slugify(plain);
    const seen = slugCounts.get(baseSlug) ?? 0;
    slugCounts.set(baseSlug, seen + 1);
    const id = seen === 0 ? baseSlug : `${baseSlug}-${seen}`;

    if (level >= 2 && level <= 4 && plain) {
      tocEntries.push({ level, id, text: plain });
    }
    return `<h${level} id="${id}">${inner}</h${level}>`;
  });

  const tocHtml = buildTocHtml(tocEntries);

  if (hasExplicitToc) {
    body = body.replace(/<!--FOLIO_TOC_PLACEHOLDER-->/g, tocHtml);
  } else if (autoToc && tocEntries.length >= 3 && tocHtml) {
    const h1Close = body.indexOf('</h1>');
    if (h1Close !== -1) {
      const insertAt = h1Close + '</h1>'.length;
      body = `${body.slice(0, insertAt)}\n${tocHtml}\n${body.slice(insertAt)}`;
    } else {
      body = `${tocHtml}\n${body}`;
    }
  }

  return { bodyHtml: body, tocHtml, headingCount: tocEntries.length };
}

function buildTocHtml(entries) {
  if (!entries.length) {
    return '';
  }
  const items = entries
    .map((entry) => {
      const indent = entry.level === 2 ? '' : ` style="margin-left:${(entry.level - 2) * 16}px"`;
      return `<li${indent}><a href="#${escapeHtml(entry.id)}">${escapeHtml(entry.text)}</a></li>`;
    })
    .join('\n');

  return `<nav class="toc" aria-label="Table of Contents">\n<span class="toc-title">Contents</span>\n<ul>\n${items}\n</ul>\n</nav>`;
}

/** Build a portable, single-file standalone HTML document with embedded theme + print CSS. */
export function buildStandaloneHtml(markdownText, options = {}) {
  const {
    title,
    theme = 'GitHub',
    pageSize = 'A4',
    marginMm = 18,
    autoToc = true,
  } = options;

  const docTitle = title?.trim() || deriveMarkdownTitle(markdownText, 'Document');
  const { bodyHtml } = renderMarkdownToFragment(markdownText, { autoToc });
  const css = buildDocumentCss({ theme, pageSize, marginMm, forExport: true });

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline';">
  <title>${escapeHtml(docTitle)}</title>
  <style>
${css}
  </style>
</head>
<body>
  <article class="md-doc">
${bodyHtml}
  </article>
</body>
</html>`;
}

/** Render Markdown text directly to a print-ready PDF buffer via headless Chromium + optional vector page numbers. */
export async function renderMarkdownToPdf(markdownText, options = {}) {
  const {
    title,
    theme = 'GitHub',
    pageSize = 'A4',
    marginMm = 18,
    autoToc = true,
    pageNumbers = false,
  } = options;

  const html = buildStandaloneHtml(markdownText, {
    title,
    theme,
    pageSize,
    marginMm,
    autoToc,
  });

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'folio-md-pdf-'));
  const rawPdfPath = path.join(tempDir, 'rendered.pdf');

  try {
    await printHtmlToPdf(html, rawPdfPath);
    let bytes = await fs.readFile(rawPdfPath);

    if (pageNumbers) {
      bytes = Buffer.from(
        await stampPageNumbers(bytes, {
          format: 'of',
          fontSize: 9,
          bottomOffsetPt: Math.max(14, Math.round((Number(marginMm) || 18) * 1.15)),
        })
      );
    }

    return bytes;
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}
