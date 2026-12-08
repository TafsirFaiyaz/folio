import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  Download,
  FileUp,
  FolderKanban,
  Layers,
  Loader2,
  RotateCcw,
  Scissors,
  Square,
} from 'lucide-react';
import {
  extractPdfPages,
  extractPdfPagesToWorkspace,
  fetchPdfBytes,
  uploadDocument,
} from '../../api';
import { stripExtension, triggerDownload } from '../../lib/files';
import { describeClientPages, parseClientPageRanges } from '../../lib/pageRanges';
import { pdfjsLib, type PDFDocumentProxy } from '../../lib/pdfjs';
import type { WorkspaceFile } from '../../types';
import { PagePreviewStage } from './PagePreviewStage';
import { PageThumbnail } from './PageThumbnail';

interface ExtractorStudioProps {
  activeFile: WorkspaceFile | null;
  shelfFiles: WorkspaceFile[];
  onSelectFile: (file: WorkspaceFile) => void;
  onAddUploadedFile: (file: WorkspaceFile, addToMergeQueue?: boolean) => void;
  onOpenShelf: () => void;
  onNotify: (tone: 'info' | 'success' | 'error', message: string) => void;
}

export function ExtractorStudio({
  activeFile,
  shelfFiles,
  onSelectFile,
  onAddUploadedFile,
  onOpenShelf,
  onNotify,
}: ExtractorStudioProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [previewPage, setPreviewPage] = useState<number | null>(null);
  const [lastClickedPage, setLastClickedPage] = useState<number | null>(null);
  const [rangeInput, setRangeInput] = useState('');
  const [outputName, setOutputName] = useState('');
  const [preserveOrder, setPreserveOrder] = useState(false);

  const selectedSet = useMemo(() => new Set(selectedPages), [selectedPages]);
  const selectionSummary = useMemo(
    () => (preserveOrder ? selectedPages.join(', ') : describeClientPages(selectedPages)),
    [preserveOrder, selectedPages]
  );

  // Load PDF bytes whenever activeFile changes
  useEffect(() => {
    if (!activeFile) {
      setPdfDoc(null);
      setSelectedPages([]);
      setPreviewPage(null);
      return;
    }

    let cancelled = false;
    let loadedDoc: PDFDocumentProxy | null = null;
    setLoadingPdf(true);
    setSelectedPages([]);
    setLastClickedPage(null);
    setRangeInput('');
    setOutputName(`${stripExtension(activeFile.name)}_selected_pages.pdf`);

    async function load() {
      if (!activeFile) return;
      try {
        const buffer = await fetchPdfBytes(activeFile.id);
        if (cancelled) return;
        const task = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
        loadedDoc = await task.promise;
        if (cancelled) {
          void loadedDoc.destroy();
          return;
        }
        setPdfDoc(loadedDoc);
        setPreviewPage(1);
      } catch (error) {
        if (!cancelled) {
          onNotify('error', error instanceof Error ? error.message : 'Could not render PDF preview.');
        }
      } finally {
        if (!cancelled) {
          setLoadingPdf(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
      if (loadedDoc) {
        void loadedDoc.destroy();
      }
    };
  }, [activeFile?.id]);

  // Ctrl+O shortcut to open a PDF when inside Extractor
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        fileInputRef.current?.click();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const totalPages = pdfDoc?.numPages ?? activeFile?.pages ?? 0;

  const handleUploadPdf = async (file: File) => {
    setLoadingPdf(true);
    try {
      const uploaded = await uploadDocument(file);
      onAddUploadedFile(uploaded, false);
      onSelectFile(uploaded);
      onNotify('success', `Opened "${uploaded.name}" (${uploaded.pages} pages).`);
    } catch (error) {
      onNotify('error', error instanceof Error ? error.message : 'Could not open PDF.');
    } finally {
      setLoadingPdf(false);
    }
  };

  const handleThumbnailClick = (pageNumber: number, event: React.MouseEvent) => {
    setPreviewPage(pageNumber);

    if (event.shiftKey && lastClickedPage !== null) {
      const start = Math.min(lastClickedPage, pageNumber);
      const end = Math.max(lastClickedPage, pageNumber);
      const range: number[] = [];
      for (let p = start; p <= end; p += 1) range.push(p);
      setSelectedPages((prev) => {
        const next = [...prev];
        for (const p of range) {
          if (!next.includes(p)) next.push(p);
        }
        return next;
      });
    } else {
      setSelectedPages((prev) =>
        prev.includes(pageNumber) ? prev.filter((p) => p !== pageNumber) : [...prev, pageNumber]
      );
      setLastClickedPage(pageNumber);
    }
  };

  const handleApplyRange = (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!totalPages) return;
    const parsed = parseClientPageRanges(rangeInput, totalPages);
    if (!parsed.valid || parsed.pages.length === 0) {
      onNotify('error', parsed.error || 'Enter a valid range such as 20-35 or 5, 8-12.');
      return;
    }
    setSelectedPages(parsed.pages);
    setPreviewPage(parsed.pages[0]);
    onNotify('info', `Selected pages: ${describeClientPages(parsed.pages)}`);
  };

  const selectAll = () => {
    if (!totalPages) return;
    const all = Array.from({ length: totalPages }, (_, i) => i + 1);
    setSelectedPages(all);
    setPreviewPage(1);
  };

  const clearSelection = () => {
    setSelectedPages([]);
  };

  const invertSelection = () => {
    if (!totalPages) return;
    const next: number[] = [];
    for (let p = 1; p <= totalPages; p += 1) {
      if (!selectedSet.has(p)) next.push(p);
    }
    setSelectedPages(next);
    if (next.length > 0) setPreviewPage(next[0]);
  };

  const selectParity = (odd: boolean) => {
    if (!totalPages) return;
    const next: number[] = [];
    for (let p = 1; p <= totalPages; p += 1) {
      if (odd ? p % 2 === 1 : p % 2 === 0) next.push(p);
    }
    setSelectedPages(next);
    if (next.length > 0) setPreviewPage(next[0]);
  };

  const handleExtractDownload = async () => {
    if (!activeFile || selectedPages.length === 0) return;
    setExtracting(true);
    try {
      const result = await extractPdfPages({
        fileId: activeFile.id,
        pages: selectedPages,
        outputName,
        preserveOrder,
      });
      triggerDownload(result.blob, result.filename);
      onNotify(
        'success',
        `Saved "${result.filename}" (${result.extractedPages} page${result.extractedPages === 1 ? '' : 's'}).`
      );
    } catch (error) {
      onNotify('error', error instanceof Error ? error.message : 'Extraction failed.');
    } finally {
      setExtracting(false);
    }
  };

  const handleSendToMerge = async () => {
    if (!activeFile || selectedPages.length === 0) return;
    setExtracting(true);
    try {
      const result = await extractPdfPagesToWorkspace({
        fileId: activeFile.id,
        pages: selectedPages,
        outputName,
        preserveOrder,
      });
      onAddUploadedFile(result.file, true);
      onNotify(
        'success',
        `Extracted ${result.extractedPages} page(s) and added "${result.file.name}" to the Merge Queue.`
      );
    } catch (error) {
      onNotify('error', error instanceof Error ? error.message : 'Could not send pages to Merger.');
    } finally {
      setExtracting(false);
    }
  };

  return (
    <section
      className="extractor-layout"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files?.[0];
        if (file) void handleUploadPdf(file);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf"
        style={{ display: 'none' }}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleUploadPdf(file);
          event.target.value = '';
        }}
      />

      <div className="extractor-left">
        <div className="extractor-toolbar">
          <div style={{ minWidth: 0 }}>
            <h1 className="section-title" style={{ fontSize: 19 }}>
              Page Extractor
            </h1>
            <p className="section-subtitle" style={{ marginTop: 1, fontSize: 12.5 }}>
              {activeFile
                ? `${activeFile.name} · ${totalPages} page${totalPages === 1 ? '' : 's'} (original is never modified)`
                : 'Open a PDF, pick the pages to keep, and export a clean new PDF.'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <FileUp size={14} />
              Open PDF…
            </button>
            {shelfFiles.length > 0 && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenShelf}>
                <FolderKanban size={14} />
                From Shelf ({shelfFiles.length})
              </button>
            )}
          </div>
        </div>

        {activeFile && (
          <div className="extractor-controls">
            <form className="range-form" onSubmit={handleApplyRange}>
              <input
                type="text"
                className="input"
                value={rangeInput}
                onChange={(event) => setRangeInput(event.target.value)}
                placeholder="e.g. 20-35 or 5, 8-12"
                aria-label="Page range expression"
              />
              <button type="submit" className="btn btn-secondary btn-sm">
                Apply range
              </button>
            </form>

            <div className="toolbar-divider" />

            <button type="button" className="btn btn-ghost btn-sm" onClick={selectAll}>
              <CheckSquare size={14} />
              All
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearSelection}>
              <Square size={14} />
              Clear
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={invertSelection}>
              <RotateCcw size={13} />
              Invert
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => selectParity(true)}>
              Odd
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => selectParity(false)}>
              Even
            </button>
          </div>
        )}

        <div className="thumb-grid-scroll">
          {loadingPdf ? (
            <div className="empty-state" style={{ paddingTop: 80 }}>
              <Loader2 size={28} className="spin" color="var(--accent)" />
              <p style={{ margin: 0 }}>Rendering PDF pages locally…</p>
            </div>
          ) : !pdfDoc ? (
            <div className="empty-state" style={{ paddingTop: 64 }}>
              <div className="dropzone-icon" style={{ width: 56, height: 56 }}>
                <Scissors size={24} />
              </div>
              <h2 className="panel-heading" style={{ fontSize: 19 }}>
                Drop a PDF here to inspect &amp; extract pages
              </h2>
              <p style={{ margin: 0, maxWidth: 420 }}>
                Select pages visually with Click / Shift+Click or type ranges like{' '}
                <code>20-35</code> or <code>5, 8-12</code>. Export a standalone PDF or send the
                selection straight into Merge Studio.
              </p>
              <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <FileUp size={15} />
                  Choose PDF (Ctrl+O)
                </button>
                {shelfFiles.length > 0 && (
                  <button type="button" className="btn btn-secondary" onClick={onOpenShelf}>
                    <FolderKanban size={15} />
                    Open from Shelf
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="thumb-grid" aria-label="PDF pages">
              {Array.from({ length: totalPages }, (_, index) => {
                const pageNum = index + 1;
                return (
                  <PageThumbnail
                    key={`${activeFile?.id}-${pageNum}`}
                    pdfDoc={pdfDoc}
                    pageNumber={pageNum}
                    selected={selectedSet.has(pageNum)}
                    focused={previewPage === pageNum}
                    onClick={handleThumbnailClick}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      <aside className="extractor-right">
        <PagePreviewStage
          pdfDoc={pdfDoc}
          pageNumber={previewPage}
          totalPages={totalPages}
          onChangePreviewPage={setPreviewPage}
        />

        <div className="extractor-export-panel">
          <div className="selection-pill">
            <span>
              {selectedPages.length === 0
                ? 'No pages selected yet'
                : `${selectedPages.length} page${selectedPages.length === 1 ? '' : 's'} selected`}
            </span>
            {selectionSummary && (
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11.5,
                  maxWidth: 200,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={selectionSummary}
              >
                {selectionSummary}
              </span>
            )}
          </div>

          <div className="field">
            <label htmlFor="folio-extract-output" className="field-label">
              Output filename
            </label>
            <input
              id="folio-extract-output"
              type="text"
              className="input"
              value={outputName}
              onChange={(event) => setOutputName(event.target.value)}
              placeholder="document_selected_pages.pdf"
              disabled={!activeFile}
            />
          </div>

          <label className="toggle-row" style={{ padding: '8px 10px' }}>
            <span style={{ fontSize: 12.5 }}>Keep click order (instead of ascending)</span>
            <input
              type="checkbox"
              checked={preserveOrder}
              onChange={(event) => setPreserveOrder(event.target.checked)}
            />
          </label>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!activeFile || selectedPages.length === 0 || extracting}
              onClick={handleExtractDownload}
            >
              {extracting ? <Loader2 size={15} className="spin" /> : <Download size={15} />}
              <span>Make New PDF from Selected Pages</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              disabled={!activeFile || selectedPages.length === 0 || extracting}
              onClick={handleSendToMerge}
            >
              <Layers size={15} />
              <span>Send Selected Pages to Merge Studio</span>
            </button>
          </div>
        </div>
      </aside>
    </section>
  );
}
