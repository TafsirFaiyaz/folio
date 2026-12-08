export const PRINT_THEMES = {
  GitHub: {
    id: 'GitHub',
    label: 'GitHub',
    description: 'Clean technical documentation style with crisp borders',
    css: `
:root {
  --md-font-body: -apple-system, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  --md-font-head: -apple-system, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  --md-font-mono: "JetBrains Mono", "Cascadia Mono", Consolas, "Courier New", monospace;
  --md-fg: #1f2328;
  --md-muted: #59636e;
  --md-bg: #ffffff;
  --md-accent: #0969da;
  --md-border: #d1d9e0;
  --md-code-bg: #f6f8fa;
  --md-th-bg: #f6f8fa;
  --md-quote-bg: transparent;
}
.md-doc h1, .md-doc h2 { border-bottom: 1px solid var(--md-border); padding-bottom: 0.3em; }
.md-doc blockquote { border-left-color: #d1d9e0; }
`,
  },
  Clean: {
    id: 'Clean',
    label: 'Clean',
    description: 'Modern editorial sans-serif with subtle accent callouts',
    css: `
:root {
  --md-font-body: "Inter Variable", "Inter", "Segoe UI", Calibri, Arial, sans-serif;
  --md-font-head: "Space Grotesk Variable", "Space Grotesk", "Segoe UI", sans-serif;
  --md-font-mono: "JetBrains Mono", "Cascadia Mono", Consolas, monospace;
  --md-fg: #202124;
  --md-muted: #5f6368;
  --md-bg: #ffffff;
  --md-accent: #2b59c3;
  --md-border: #e3e5e8;
  --md-code-bg: #f4f6f8;
  --md-th-bg: #f8f9fa;
  --md-quote-bg: #f8f9fa;
}
.md-doc h1 { border: none; font-size: 2.15em; letter-spacing: -0.02em; }
.md-doc h2 { border: none; margin-top: 2.1em; font-weight: 600; }
.md-doc h3 { font-weight: 600; }
.md-doc blockquote {
  border-left: 3px solid var(--md-accent);
  border-radius: 0 6px 6px 0;
  padding: 0.55em 1.15em;
}
.md-doc table { border: 0; }
.md-doc th { border: 0; border-bottom: 2px solid var(--md-border); }
.md-doc td { border: 0; border-bottom: 1px solid var(--md-border); }
.md-doc pre { border: 0; background: var(--md-code-bg); }
.md-doc .toc { background: #f8f9fa; border: 0; }
`,
  },
  Academic: {
    id: 'Academic',
    label: 'Academic',
    description: 'Classic serif typography, justified body, booktabs tables',
    css: `
:root {
  --md-font-body: Cambria, Georgia, "Times New Roman", serif;
  --md-font-head: "Palatino Linotype", Palatino, Georgia, serif;
  --md-font-mono: "JetBrains Mono", "Cascadia Mono", Consolas, monospace;
  --md-fg: #1a1a1a;
  --md-muted: #4a4a4a;
  --md-bg: #ffffff;
  --md-accent: #7b2d26;
  --md-border: #cfcfcf;
  --md-code-bg: #f7f7f4;
  --md-th-bg: #f2f0ea;
  --md-quote-bg: transparent;
}
.md-doc { text-align: justify; }
.md-doc h1 { text-align: center; border: none; font-size: 1.95em; letter-spacing: 0.02em; }
.md-doc h2 {
  border-bottom: 1px solid var(--md-border);
  font-variant: small-caps;
  letter-spacing: 0.04em;
  font-size: 1.35em;
}
.md-doc h3 { font-size: 1.12em; font-style: italic; }
.md-doc blockquote { border-left: 2px solid var(--md-accent); font-style: italic; }
.md-doc th, .md-doc td { border-left: 0; border-right: 0; }
.md-doc th { border-top: 2px solid var(--md-fg); }
.md-doc tr:last-child td { border-bottom: 2px solid var(--md-fg); }
.md-doc table { font-size: 0.92em; }
.md-doc pre, .md-doc code { text-align: left; }
.md-doc .toc {
  border: 0;
  border-top: 1px solid var(--md-border);
  border-bottom: 1px solid var(--md-border);
  border-radius: 0;
}
`,
  },
};

export const HIGHLIGHT_CSS = `
.hljs { color: #24292e; background: transparent; }
.hljs-comment, .hljs-quote { color: #6a737d; font-style: italic; }
.hljs-keyword, .hljs-selector-tag, .hljs-subst { color: #d73a49; font-weight: 600; }
.hljs-number, .hljs-literal, .hljs-variable, .hljs-template-variable, .hljs-tag .hljs-attr { color: #005cc5; }
.hljs-string, .hljs-doctag { color: #032f62; }
.hljs-title, .hljs-section, .hljs-selector-id { color: #6f42c1; font-weight: 600; }
.hljs-type, .hljs-class .hljs-title { color: #445588; font-weight: 600; }
.hljs-tag, .hljs-name, .hljs-attribute { color: #22863a; font-weight: normal; }
.hljs-regexp, .hljs-link { color: #009926; }
.hljs-symbol, .hljs-bullet { color: #990073; }
.hljs-built_in, .hljs-builtin-name { color: #e36209; }
.hljs-meta { color: #6a737d; font-weight: 600; }
.hljs-deletion { background: #ffeef0; color: #b31d28; }
.hljs-addition { background: #e6ffed; color: #22863a; }
`;

export const BASE_DOCUMENT_CSS = `
* { box-sizing: border-box; }
.md-doc {
  color: var(--md-fg);
  background: var(--md-bg);
  font-family: var(--md-font-body);
  font-size: 15.5px;
  line-height: 1.68;
  overflow-wrap: break-word;
  -webkit-font-smoothing: antialiased;
}
.md-doc > :first-child { margin-top: 0; }
.md-doc h1, .md-doc h2, .md-doc h3, .md-doc h4, .md-doc h5, .md-doc h6 {
  font-family: var(--md-font-head);
  font-weight: 700;
  line-height: 1.25;
  margin: 1.55em 0 0.6em;
  color: var(--md-fg);
}
.md-doc h1 { font-size: 2em; }
.md-doc h2 { font-size: 1.48em; }
.md-doc h3 { font-size: 1.2em; }
.md-doc h4 { font-size: 1.04em; }
.md-doc h5, .md-doc h6 { font-size: 0.94em; color: var(--md-muted); }
.md-doc p { margin: 0 0 1em; }
.md-doc a { color: var(--md-accent); text-decoration: none; }
.md-doc a:hover { text-decoration: underline; }
.md-doc strong { font-weight: 700; }
.md-doc del { color: var(--md-muted); }
.md-doc hr { border: 0; border-top: 1px solid var(--md-border); margin: 2em 0; }
.md-doc ul, .md-doc ol { margin: 0 0 1em; padding-left: 1.7em; }
.md-doc li { margin: 0.25em 0; }
.md-doc li > p { margin: 0.3em 0; }
.md-doc .contains-task-list { padding-left: 1.2em; }
.md-doc .task-list-item { list-style: none; }
.md-doc .task-list-item-checkbox { margin-right: 0.55em; vertical-align: middle; accent-color: var(--md-accent); }
.md-doc blockquote {
  margin: 1.2em 0;
  padding: 0.25em 1.1em;
  color: var(--md-muted);
  border-left: 4px solid var(--md-border);
  background: var(--md-quote-bg);
}
.md-doc blockquote > :last-child { margin-bottom: 0; }
.md-doc code {
  font-family: var(--md-font-mono);
  font-size: 0.87em;
  background: var(--md-code-bg);
  padding: 0.14em 0.38em;
  border-radius: 4px;
}
.md-doc pre {
  font-family: var(--md-font-mono);
  font-size: 0.85em;
  line-height: 1.55;
  background: var(--md-code-bg);
  border: 1px solid var(--md-border);
  border-radius: 8px;
  padding: 14px 16px;
  margin: 1.15em 0;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-word;
}
.md-doc pre code { background: transparent; padding: 0; font-size: 1em; border: 0; }
.md-doc table {
  border-collapse: collapse;
  width: 100%;
  margin: 1.25em 0;
  font-size: 0.94em;
  display: table;
}
.md-doc th, .md-doc td {
  border: 1px solid var(--md-border);
  padding: 8px 12px;
  text-align: left;
  vertical-align: top;
}
.md-doc th { background: var(--md-th-bg); font-weight: 600; }
.md-doc img { max-width: 100%; height: auto; border-radius: 6px; }
.md-doc .toc {
  border: 1px solid var(--md-border);
  background: var(--md-quote-bg);
  border-radius: 8px;
  padding: 12px 20px 14px;
  margin: 1.4em 0 2em;
  font-size: 0.92em;
}
.md-doc .toc-title {
  display: block;
  margin: 0 0 0.45em;
  font-size: 0.76em;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--md-muted);
}
.md-doc .toc ul { margin: 0; padding-left: 1.15em; list-style: disc; }
.md-doc .toc > ul { padding-left: 1em; }
.md-doc .toc li { margin: 0.14em 0; }
.md-doc .toc a { color: var(--md-fg); }
.md-doc .footnotes { font-size: 0.9em; color: var(--md-muted); margin-top: 2em; }
.md-doc .footnotes-sep { margin: 1.5em 0 1em; }
.md-doc kbd {
  font-family: var(--md-font-mono);
  font-size: 0.82em;
  border: 1px solid var(--md-border);
  border-bottom-width: 2px;
  border-radius: 4px;
  padding: 0.1em 0.35em;
  background: var(--md-code-bg);
}
`;

export function buildDocumentCss({
  theme = 'GitHub',
  pageSize = 'A4',
  marginMm = 18,
  forExport = false,
} = {}) {
  const chosen = PRINT_THEMES[theme] ?? PRINT_THEMES.GitHub;
  const safePageSize = pageSize === 'Letter' ? 'Letter' : 'A4';
  const safeMargin = Math.max(8, Math.min(40, Number(marginMm) || 18));

  const pageStyles = forExport
    ? `
html, body { margin: 0; padding: 0; background: var(--md-bg); }
body {
  padding: 40px 48px 72px;
  max-width: 900px;
  margin: 0 auto;
}
@media print {
  @page { size: ${safePageSize}; margin: ${safeMargin}mm; }
  html, body { background: #ffffff; }
  body {
    max-width: none;
    margin: 0;
    padding: 0;
  }
  .md-doc {
    font-size: 11pt;
    line-height: 1.55;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .md-doc a { color: inherit; text-decoration: underline; }
  .md-doc h1, .md-doc h2, .md-doc h3, .md-doc h4, .md-doc h5, .md-doc h6 {
    break-after: avoid;
    page-break-after: avoid;
  }
  .md-doc pre, .md-doc table, .md-doc blockquote, .md-doc img, .md-doc .toc, .md-doc .footnotes {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .md-doc tr, .md-doc th, .md-doc td { break-inside: avoid; }
}
`
    : '';

  return `${chosen.css}\n${BASE_DOCUMENT_CSS}\n${HIGHLIGHT_CSS}\n${pageStyles}`;
}
