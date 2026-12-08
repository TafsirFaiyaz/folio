import hljs from 'highlight.js';
import MarkdownIt from 'markdown-it';
import footnotePlugin from 'markdown-it-footnote';
import taskListsPlugin from 'markdown-it-task-lists';
import { buildDocumentCss } from '@shared/markdownThemes.js';
import type { PrintThemeName } from '../types';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/<[^>]+>/g, '')
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'section'
  );
}

const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  highlight(str: string, lang: string): string {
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

export interface RenderedMarkdown {
  html: string;
  headingCount: number;
}

export function renderClientMarkdown(source: string, autoToc: boolean): RenderedMarkdown {
  const hasExplicitToc = /^\s*\[TOC\]\s*$/im.test(source);
  const prepared = hasExplicitToc
    ? source.replace(/^\s*\[TOC\]\s*$/gim, '\n<!--FOLIO_TOC_PLACEHOLDER-->\n')
    : source;

  let body = md.render(prepared);
  const slugCounts = new Map<string, number>();
  const tocEntries: Array<{ level: number; id: string; text: string }> = [];

  body = body.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/gi, (_full, levelStr: string, inner: string) => {
    const level = Number(levelStr);
    const plain = inner.replace(/<[^>]+>/g, '').trim();
    const base = slugify(plain);
    const count = slugCounts.get(base) ?? 0;
    slugCounts.set(base, count + 1);
    const id = count === 0 ? base : `${base}-${count}`;
    if (level >= 2 && level <= 4 && plain) {
      tocEntries.push({ level, id, text: plain });
    }
    return `<h${level} id="${id}">${inner}</h${level}>`;
  });

  const tocHtml = tocEntries.length
    ? `<nav class="toc" aria-label="Table of Contents"><span class="toc-title">Contents</span><ul>${tocEntries
        .map((entry) => {
          const style = entry.level === 2 ? '' : ` style="margin-left:${(entry.level - 2) * 16}px"`;
          return `<li${style}><a href="#${escapeHtml(entry.id)}">${escapeHtml(entry.text)}</a></li>`;
        })
        .join('')}</ul></nav>`
    : '';

  if (hasExplicitToc) {
    body = body.replace(/<!--FOLIO_TOC_PLACEHOLDER-->/g, tocHtml);
  } else if (autoToc && tocEntries.length >= 3 && tocHtml) {
    const h1End = body.indexOf('</h1>');
    if (h1End !== -1) {
      const idx = h1End + '</h1>'.length;
      body = `${body.slice(0, idx)}\n${tocHtml}\n${body.slice(idx)}`;
    } else {
      body = `${tocHtml}\n${body}`;
    }
  }

  return { html: body, headingCount: tocEntries.length };
}

export function getPreviewThemeCss(theme: PrintThemeName): string {
  return buildDocumentCss({ theme, forExport: false });
}

export const STARTER_MARKDOWN = `# Project Brief — Folio Document Studio

Welcome to **Folio**, your local-first workspace for writing Markdown, extracting PDF pages, and assembling print-ready multi-format documents.[^1]

## Unified Document Workflow

Everything you create in Folio connects seamlessly across all three studios:

- [x] Draft technical specs, cover letters, or essays in **Markdown Studio**
- [x] Visually pick pages from large PDFs in **Page Extractor**
- [x] Reorder PDF, Word (\`.docx\` / \`.doc\`), and Markdown files in **Merge Studio**
- [ ] Export a single polished PDF with one click

> **Tip:** Click **Send PDF to Merger** in the toolbar above to render this document using your active print theme (\`GitHub\`, \`Clean\`, or \`Academic\`) and drop it straight into the Merge queue.

## Print Themes & Formatting

| Theme | Typography | Best For |
| --- | --- | --- |
| **GitHub** | Crisp system sans & bordered tables | READMEs, engineering docs |
| **Clean** | Modern editorial sans & accent quotes | Proposals, briefs, memos |
| **Academic** | Classic serif, justified text, booktabs | Papers, reports, theses |

## Code Highlighting Example

\`\`\`typescript
export function assembleDossier(cover: MarkdownDoc, chapters: PdfSlice[]) {
  return {
    theme: 'Clean',
    pageNumbers: true,
    totalParts: 1 + chapters.length,
  };
}
\`\`\`

## Keyboard Shortcuts

Press <kbd>Ctrl+B</kbd> for **bold**, <kbd>Ctrl+I</kbd> for *italic*, <kbd>Ctrl+E</kbd> to export a print-ready PDF, <kbd>Ctrl+Shift+E</kbd> for standalone HTML, or <kbd>Ctrl+K</kbd> to open the Command Palette.

[^1]: All document rendering, page extraction, and PDF assembly runs strictly on your own machine with zero cloud uploads.
`;
