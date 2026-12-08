import { CheckCircle2, Download, Scissors, X } from 'lucide-react';
import { formatBytes, formatDuration } from '../../lib/files';
import type { MergeResult } from '../../types';

interface SuccessDialogProps {
  result: MergeResult | null;
  onClose: () => void;
  onDownloadAgain: () => void;
  onInspectInExtractor?: () => void;
}

export function SuccessDialog({
  result,
  onClose,
  onDownloadAgain,
  onInspectInExtractor,
}: SuccessDialogProps) {
  if (!result) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-card" role="dialog" aria-labelledby="merge-success-title">
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: 'var(--emerald-soft)',
                color: 'var(--emerald)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CheckCircle2 size={22} />
            </div>
            <div>
              <h2 id="merge-success-title" className="panel-heading">
                PDF Ready
              </h2>
              <p className="section-subtitle" style={{ marginTop: 2, fontSize: 12.5 }}>
                {result.filename}
              </p>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <X size={17} />
          </button>
        </div>

        <div className="stat-strip" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className="stat-box">
            <div className="stat-label">Files</div>
            <div className="stat-value" style={{ fontSize: 17 }}>
              {result.mergedFiles}
            </div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Pages</div>
            <div className="stat-value" style={{ fontSize: 17 }}>
              {result.mergedPages}
            </div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Size / Time</div>
            <div className="stat-value" style={{ fontSize: 13.5, marginTop: 6 }}>
              {formatBytes(result.blob.size)} · {formatDuration(result.elapsedMs)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {onInspectInExtractor && (
            <button type="button" className="btn btn-secondary" onClick={onInspectInExtractor}>
              <Scissors size={15} />
              Inspect Pages
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onDownloadAgain}>
            <Download size={15} />
            Download Again
          </button>
        </div>
      </div>
    </div>
  );
}
