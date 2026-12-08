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
