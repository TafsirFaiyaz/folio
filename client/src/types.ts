export type StudioTab = 'merge' | 'extract' | 'markdown';

export type DocumentKind = 'pdf' | 'docx' | 'doc' | 'md' | 'txt';
export type DocumentSource = 'upload' | 'merged' | 'extracted' | 'markdown' | 'generated';

export interface WorkspaceFile {
  id: string;
  name: string;
  kind: DocumentKind;
  size: number;
  pages: number;
  converted: boolean;
  engine: string | null;
  source: DocumentSource;
  createdAt: number;
}

export interface MergeQueueItem {
  queueId: string;
  file: WorkspaceFile;
  pages: string;
}

export interface HealthInfo {
  ok: boolean;
  name: string;
  version: string;
  wordConversion: {
    available: boolean;
    engine: string;
    label: string;
    supportsDoc: boolean;
  };
  markdownPdf: {
    available: boolean;
    engine: string;
    label: string;
  };
  limits: {
    maxFiles: number;
    maxFileSize: number;
    uploadTtlMs: number;
  };
}

export interface MergeResult {
  blob: Blob;
  filename: string;
  mergedFiles: number;
  mergedPages: number;
  elapsedMs: number;
}

export interface ExtractResult {
  blob: Blob;
  filename: string;
  extractedPages: number;
  selectionSummary: string;
  elapsedMs: number;
}

export type PrintThemeName = 'GitHub' | 'Clean' | 'Academic';
export type PageSizeName = 'A4' | 'Letter';

export interface MarkdownExportOptions {
  theme: PrintThemeName;
  pageSize: PageSizeName;
  marginMm: number;
  pageNumbers: boolean;
  autoToc: boolean;
}

export interface RecentMarkdownDoc {
  id: string;
  name: string;
  content: string;
  updatedAt: number;
}

export interface ToastItem {
  id: string;
  tone: 'info' | 'success' | 'error';
  message: string;
}
