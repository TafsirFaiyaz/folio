import type {
  ExtractResult,
  HealthInfo,
  MarkdownExportOptions,
  MergeResult,
  WorkspaceFile,
} from './types';

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function parseError(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (data && typeof data.error === 'string') {
      return data.error;
    }
  } catch {
    // ignore non-JSON body
  }
  return `Request failed (${response.status}).`;
}

function parseFilenameFromHeader(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf8Match) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      // fall through
    }
  }
  const asciiMatch = /filename="([^"]+)"/i.exec(header);
  if (asciiMatch) {
    return asciiMatch[1];
  }
  return fallback;
}

export async function fetchHealth(): Promise<HealthInfo> {
  const response = await fetch('/api/health');
  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }
  return response.json();
}

export async function fetchWorkspaceFiles(): Promise<WorkspaceFile[]> {
  const response = await fetch('/api/files');
  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }
  const data = await response.json();
  return data.files ?? [];
}

export async function uploadDocument(
  file: File,
  options?: { theme?: string }
): Promise<WorkspaceFile> {
  const form = new FormData();
  form.append('file', file);
  const query = options?.theme ? `?theme=${encodeURIComponent(options.theme)}` : '';
  const response = await fetch(`/api/files${query}`, {
    method: 'POST',
    body: form,
  });
  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }
  const data = await response.json();
  return data.file;
}

export async function deleteWorkspaceFile(id: string): Promise<void> {
  const response = await fetch(`/api/files/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!response.ok && response.status !== 404) {
    throw new ApiError(response.status, await parseError(response));
  }
}

export async function fetchPdfBytes(id: string): Promise<ArrayBuffer> {
  const response = await fetch(`/api/files/${encodeURIComponent(id)}/content`);
  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }
  return response.arrayBuffer();
}

export async function mergeFiles(payload: {
  files: Array<{ id: string; pages: string }>;
  outputName: string;
  blankPageBetween: boolean;
}): Promise<MergeResult> {
  const response = await fetch('/api/merge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }
  const blob = await response.blob();
  return {
    blob,
    filename: parseFilenameFromHeader(
      response.headers.get('Content-Disposition'),
      payload.outputName || 'merged.pdf'
    ),
    mergedFiles: Number(response.headers.get('X-Merged-Files')) || payload.files.length,
    mergedPages: Number(response.headers.get('X-Merged-Pages')) || 0,
    elapsedMs: Number(response.headers.get('X-Merge-Time')) || 0,
  };
}

export async function mergeFilesToWorkspace(payload: {
  files: Array<{ id: string; pages: string }>;
  outputName: string;
  blankPageBetween: boolean;
}): Promise<{ file: WorkspaceFile; mergedFiles: number; mergedPages: number; elapsedMs: number }> {
  const response = await fetch('/api/merge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, saveToWorkspace: true }),
  });
  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }
  return response.json();
}

export async function extractPdfPages(payload: {
  fileId: string;
  pages: number[];
  outputName?: string;
  preserveOrder?: boolean;
}): Promise<ExtractResult> {
  const response = await fetch('/api/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }
  const blob = await response.blob();
  return {
    blob,
    filename: parseFilenameFromHeader(
      response.headers.get('Content-Disposition'),
      payload.outputName || 'selected_pages.pdf'
    ),
    extractedPages: Number(response.headers.get('X-Extracted-Pages')) || payload.pages.length,
    selectionSummary: response.headers.get('X-Selection-Summary') || '',
    elapsedMs: Number(response.headers.get('X-Extract-Time')) || 0,
  };
}

export async function extractPdfPagesToWorkspace(payload: {
  fileId: string;
  pages: number[];
  outputName?: string;
  preserveOrder?: boolean;
}): Promise<{ file: WorkspaceFile; extractedPages: number; selectionSummary: string; elapsedMs: number }> {
  const response = await fetch('/api/extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, saveToWorkspace: true }),
  });
  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }
  return response.json();
}

export async function exportMarkdownHtml(payload: {
  markdown: string;
  title?: string;
  outputName?: string;
  options: MarkdownExportOptions;
}): Promise<{ blob: Blob; filename: string }> {
  const response = await fetch('/api/markdown/export-html', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      markdown: payload.markdown,
      title: payload.title,
      outputName: payload.outputName,
      theme: payload.options.theme,
      pageSize: payload.options.pageSize,
      marginMm: payload.options.marginMm,
      autoToc: payload.options.autoToc,
    }),
  });
  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }
  const blob = await response.blob();
  return {
    blob,
    filename: parseFilenameFromHeader(
      response.headers.get('Content-Disposition'),
      'document.html'
    ),
  };
}

export async function exportMarkdownPdf(payload: {
  markdown: string;
  title?: string;
  outputName?: string;
  options: MarkdownExportOptions;
}): Promise<{ blob: Blob; filename: string; pages: number; elapsedMs: number }> {
  const response = await fetch('/api/markdown/export-pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      markdown: payload.markdown,
      title: payload.title,
      outputName: payload.outputName,
      theme: payload.options.theme,
      pageSize: payload.options.pageSize,
      marginMm: payload.options.marginMm,
      autoToc: payload.options.autoToc,
      pageNumbers: payload.options.pageNumbers,
    }),
  });
  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }
  const blob = await response.blob();
  return {
    blob,
    filename: parseFilenameFromHeader(
      response.headers.get('Content-Disposition'),
      'document.pdf'
    ),
    pages: Number(response.headers.get('X-Export-Pages')) || 1,
    elapsedMs: Number(response.headers.get('X-Export-Time')) || 0,
  };
}

export async function exportMarkdownPdfToWorkspace(payload: {
  markdown: string;
  title?: string;
  outputName?: string;
  options: MarkdownExportOptions;
}): Promise<{ file: WorkspaceFile; pages: number; elapsedMs: number }> {
  const response = await fetch('/api/markdown/export-pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      markdown: payload.markdown,
      title: payload.title,
      outputName: payload.outputName,
      theme: payload.options.theme,
      pageSize: payload.options.pageSize,
      marginMm: payload.options.marginMm,
      autoToc: payload.options.autoToc,
      pageNumbers: payload.options.pageNumbers,
      saveToWorkspace: true,
    }),
  });
  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }
  return response.json();
}
