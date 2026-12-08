import { describe, expect, it } from 'vitest';
import {
  buildStandaloneHtml,
  deriveMarkdownTitle,
  renderMarkdownToFragment,
} from '../server/lib/markdownEngine.js';
import { sanitizeWordHtml } from '../server/lib/wordConverter.js';

describe('Markdown engine', () => {
  it('derives title from the first ATX heading', () => {
    expect(deriveMarkdownTitle('# **Quarterly** Report\n\nBody text')).toBe('Quarterly Report');
    expect(deriveMarkdownTitle('No headings here', 'Fallback')).toBe('Fallback');
  });

  it('auto-inserts Table of Contents after <h1> when 3+ headings exist', () => {
    const sample = [
      '# Main Title',
      '## Overview',
      '## Architecture',
      '### Storage',
      'Paragraph text.',
    ].join('\n\n');

    const withToc = renderMarkdownToFragment(sample, { autoToc: true });
    expect(withToc.headingCount).toBe(3);
    expect(withToc.bodyHtml).toContain('<nav class="toc"');
    expect(withToc.bodyHtml.indexOf('</h1>')).toBeLessThan(
      withToc.bodyHtml.indexOf('<nav class="toc"')
    );

    const withoutToc = renderMarkdownToFragment(sample, { autoToc: false });
    expect(withoutToc.bodyHtml).not.toContain('<nav class="toc"');
  });

  it('supports explicit [TOC], task lists, footnotes, and syntax highlighting', () => {
    const md = [
      '# Spec',
      '[TOC]',
      '## Tasks',
      '- [x] Done item[^1]',
      '```js',
      'const x = 42;',
      '```',
      '[^1]: Footnote body',
    ].join('\n\n');

    const { bodyHtml } = renderMarkdownToFragment(md, { autoToc: false });
    expect(bodyHtml).toContain('<nav class="toc"');
    expect(bodyHtml).toContain('task-list-item-checkbox');
    expect(bodyHtml).toContain('hljs-keyword');
    expect(bodyHtml).toContain('Footnote body');
  });

  it('builds self-contained standalone HTML for GitHub, Clean, and Academic themes', () => {
    for (const theme of ['GitHub', 'Clean', 'Academic']) {
      const html = buildStandaloneHtml('# Paper\n\nHello **world**.', {
        theme,
        pageSize: 'Letter',
        marginMm: 22,
      });
      expect(html).toContain('<!doctype html>');
      expect(html).toContain('@page { size: Letter; margin: 22mm; }');
      expect(html).toContain('Content-Security-Policy');
      expect(html).toContain('<strong>world</strong>');
    }
  });
});

describe('Word HTML sanitizer', () => {
  it('strips scripts and unsafe URLs while preserving clean formatting', () => {
    const dirty =
      '<h1>Title</h1><script>alert(1)</script><p><a href="javascript:evil()">bad</a><strong>ok</strong></p>';
    const clean = sanitizeWordHtml(dirty);
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('javascript:');
    expect(clean).toContain('<h1>Title</h1>');
    expect(clean).toContain('<strong>ok</strong>');
  });
});
