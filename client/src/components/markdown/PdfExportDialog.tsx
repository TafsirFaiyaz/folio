import { Download, Layers, Loader2, X } from 'lucide-react';
import type { MarkdownExportOptions, PageSizeName, PrintThemeName } from '../../types';

interface PdfExportDialogProps {
  open: boolean;
  filename: string;
  options: MarkdownExportOptions;
  exporting: boolean;
  pdfEngineAvailable: boolean;
  onChangeFilename: (name: string) => void;
  onChangeOptions: (next: MarkdownExportOptions) => void;
  onClose: () => void;
  onDownloadPdf: () => void;
  onSendToMerge: () => void;
}

export function PdfExportDialog({
  open,
  filename,
  options,
  exporting,
  pdfEngineAvailable,
  onChangeFilename,
  onChangeOptions,
  onClose,
  onDownloadPdf,
  onSendToMerge,
}: PdfExportDialogProps) {
  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-card" role="dialog" aria-labelledby="md-pdf-export-title">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 id="md-pdf-export-title" className="panel-heading">
              Export Print-Ready PDF
            </h2>
            <p className="section-subtitle" style={{ marginTop: 2, fontSize: 12.5 }}>
              Rendered locally with exact print typography &amp; vector text.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>

        <div className="field">
          <label htmlFor="md-pdf-filename" className="field-label">
            Output filename
          </label>
          <input
            id="md-pdf-filename"
            type="text"
            className="input"
            value={filename}
            onChange={(event) => onChangeFilename(event.target.value)}
            placeholder="document.pdf"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="field">
            <label htmlFor="md-pdf-theme" className="field-label">
              Print theme
            </label>
            <select
              id="md-pdf-theme"
              className="select"
              value={options.theme}
              onChange={(event) =>
                onChangeOptions({ ...options, theme: event.target.value as PrintThemeName })
              }
            >
              <option value="GitHub">GitHub</option>
              <option value="Clean">Clean</option>
              <option value="Academic">Academic</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="md-pdf-size" className="field-label">
              Page size
            </label>
            <select
              id="md-pdf-size"
              className="select"
              value={options.pageSize}
              onChange={(event) =>
                onChangeOptions({ ...options, pageSize: event.target.value as PageSizeName })
              }
            >
              <option value="A4">A4 (210 × 297 mm)</option>
              <option value="Letter">US Letter (8.5 × 11 in)</option>
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="md-pdf-margin" className="field-label">
            Page margins: <strong>{options.marginMm} mm</strong>
          </label>
          <input
            id="md-pdf-margin"
            type="range"
            min={10}
            max={34}
            step={2}
            value={options.marginMm}
            onChange={(event) =>
              onChangeOptions({ ...options, marginMm: Number(event.target.value) })
            }
          />
        </div>

        <label className="toggle-row">
          <span>Add selectable vector page numbers (1 / N)</span>
          <input
            type="checkbox"
            checked={options.pageNumbers}
            onChange={(event) =>
              onChangeOptions({ ...options, pageNumbers: event.target.checked })
            }
          />
        </label>

        <label className="toggle-row">
          <span>Automatic Table of Contents (3+ headings)</span>
          <input
            type="checkbox"
            checked={options.autoToc}
            onChange={(event) => onChangeOptions({ ...options, autoToc: event.target.checked })}
          />
        </label>

        {!pdfEngineAvailable && (
          <div className="engine-banner">
            <span className="engine-dot warn" />
            <span>
              Install Google Chrome, Microsoft Edge, or Brave locally to enable PDF rendering.
            </span>
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={exporting || !pdfEngineAvailable}
            onClick={onSendToMerge}
          >
            <Layers size={15} />
            Send to Merge Queue
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={exporting || !pdfEngineAvailable}
            onClick={onDownloadPdf}
          >
            {exporting ? <Loader2 size={15} className="spin" /> : <Download size={15} />}
            <span>{exporting ? 'Rendering PDF…' : 'Export PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
