import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import type { PDFDocumentProxy } from '../../lib/pdfjs';

interface PageThumbnailProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  selected: boolean;
  focused: boolean;
  onClick: (pageNumber: number, event: React.MouseEvent) => void;
}

export function PageThumbnail({
  pdfDoc,
  pageNumber,
  selected,
  focused,
  onClick,
}: PageThumbnailProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(pageNumber <= 18);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (visible) return;
    const node = cardRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '220px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let renderTask: { cancel?: () => void; promise: Promise<void> } | null = null;

    async function draw() {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = 220;
        const scale = targetWidth / baseViewport.width;
        const viewport = page.getViewport({ scale });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
        if (!cancelled) {
          setRendered(true);
        }
      } catch {
        // Ignore cancelled renders when switching PDFs quickly.
      }
    }

    setRendered(false);
    void draw();

    return () => {
      cancelled = true;
      renderTask?.cancel?.();
    };
  }, [pdfDoc, pageNumber, visible]);

  return (
    <div
      ref={cardRef}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      className={`page-card ${selected ? 'selected' : ''} ${focused ? 'focused' : ''}`}
      onClick={(event) => onClick(pageNumber, event)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick(pageNumber, event as unknown as React.MouseEvent);
        }
      }}
    >
      <div className="page-card-canvas-wrap">
        <canvas
          ref={canvasRef}
          style={{ opacity: rendered ? 1 : 0.25, transition: 'opacity 180ms ease' }}
        />
      </div>
      <div className="page-card-footer">
        <span>Page {pageNumber}</span>
        <span className="page-check" aria-hidden="true">
          <Check size={13} strokeWidth={3} />
        </span>
      </div>
    </div>
  );
}
