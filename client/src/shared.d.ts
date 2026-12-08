declare module '@shared/markdownThemes.js' {
  export interface ThemeMeta {
    id: string;
    label: string;
    description: string;
    css: string;
  }

  export const PRINT_THEMES: Record<string, ThemeMeta>;
  export const HIGHLIGHT_CSS: string;
  export const BASE_DOCUMENT_CSS: string;
  export function buildDocumentCss(options?: {
    theme?: string;
    pageSize?: string;
    marginMm?: number;
    forExport?: boolean;
  }): string;
}

declare module 'markdown-it-footnote' {
  import type MarkdownIt from 'markdown-it';
  const footnotePlugin: MarkdownIt.PluginSimple;
  export default footnotePlugin;
}

declare module 'markdown-it-task-lists' {
  import type MarkdownIt from 'markdown-it';
  const taskListsPlugin: MarkdownIt.PluginWithOptions<{
    enabled?: boolean;
    label?: boolean;
    labelAfter?: boolean;
  }>;
  export default taskListsPlugin;
}
