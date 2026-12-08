import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, ZoomIn, ZoomOut } from 'lucide-react';
import type { PDFDocumentProxy } from '../../lib/pdfjs';

interface PagePreviewStageProps {
  pdfDoc: PDFDocumentProxy | null;
  pageNumber: number | null;
  totalPages: number;
  onChangePreviewPage: (pageNumber: number) => void;
}

export function PagePreviewStage({
  pdfDoc,
  pageNumber,
  totalPages,
  onChangePreviewPage,
}: PagePreviewStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!pdfDoc || !pageNumber) return;
    let cancelled = false;
    let renderTask: { cancel?: () => void; promise: Promise<void> } | null = null;

    async function renderHighRes() {
      if (!pdfDoc || !pageNumber) return;
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const fitWidth = 370 * zoom;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssScale = fitWidth / baseViewport.width;
        const viewport = page.getViewport({ scale: cssScale * dpr });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(baseViewport.width * cssScale)}px`;
        canvas.style.height = `${Math.floor(baseViewport.height * cssScale)}px`;

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
      } catch {
        // Ignore cancelled renders.
      }
    }

    void renderHighRes();
    return () => {
      cancelled = true;
      renderTask?.cancel?.();
    };
  }, [pdfDoc, pageNumber, zoom]);

  return (
    <>
      <div className="preview-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="icon-btn"
            disabled={!pageNumber || pageNumber <= 1}
            onClick={() => pageNumber && onChangePreviewPage(pageNumber - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontSize: 12.5, fontWeight: 600 }}>
            {pageNumber ? `Page ${pageNumber} of ${totalPages}` : 'Preview'}
          </span>
          <button
            type="button"
            className="icon-btn"
            disabled={!pageNumber || pageNumber >= totalPages}
            onClick={() => pageNumber && onChangePreviewPage(pageNumber + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            type="button"
            className="icon-btn"
            disabled={!pageNumber || zoom <= 0.6}
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut size={15} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ fontSize: 11.5, padding: '0 6px', height: 26 }}
            onClick={() => setZoom(1)}
            title="Reset zoom"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            className="icon-btn"
            disabled={!pageNumber || zoom >= 2.2}
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn size={15} />
          </button>
        </div>
      </div>

      <div className="preview-stage">
        {pdfDoc && pageNumber ? (
          <canvas ref={canvasRef} />
        ) : (
          <div className="empty-state" style={{ marginTop: 48 }}>
            <FileText size={32} color="var(--text-muted)" />
            <p style={{ margin: 0, maxWidth: 250 }}>
              Open a PDF and click any page thumbnail to inspect it here at full clarity.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
