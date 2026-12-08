import { FolderPlus, Layers, Loader2 } from 'lucide-react';
import type { HealthInfo } from '../../types';

interface MergePanelProps {
  fileCount: number;
  totalPages: number;
  hasInvalidRange: boolean;
  outputName: string;
  blankPageBetween: boolean;
  merging: boolean;
  health: HealthInfo | null;
  onOutputNameChange: (value: string) => void;
  onBlankPageToggle: (checked: boolean) => void;
  onMergeDownload: () => void;
  onMergeToShelf: () => void;
}

export function MergePanel({
  fileCount,
  totalPages,
  hasInvalidRange,
  outputName,
  blankPageBetween,
  merging,
  health,
  onOutputNameChange,
  onBlankPageToggle,
  onMergeDownload,
  onMergeToShelf,
}: MergePanelProps) {
  const effectivePages =
    blankPageBetween && fileCount > 1 ? totalPages + (fileCount - 1) : totalPages;
  const disabled = fileCount === 0 || hasInvalidRange || merging;

  return (
    <aside className="card merge-panel">
      <h2 className="panel-heading">Output Settings</h2>

      <div className="stat-strip">
        <div className="stat-box">
          <div className="stat-label">Documents</div>
          <div className="stat-value">{fileCount}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Total Pages</div>
          <div className="stat-value">{effectivePages}</div>
        </div>
      </div>

      <div className="field">
        <label htmlFor="folio-merge-output" className="field-label">
          Output filename
        </label>
        <input
          id="folio-merge-output"
          type="text"
          className="input"
          value={outputName}
          onChange={(event) => onOutputNameChange(event.target.value)}
          placeholder="merged-document.pdf"
        />
      </div>

      <label className="toggle-row">
        <span>Insert blank page between documents</span>
        <input
          type="checkbox"
          checked={blankPageBetween}
          onChange={(event) => onBlankPageToggle(event.target.checked)}
        />
      </label>

      {health && (
        <div className="engine-banner">
          <span className={`engine-dot ${health.wordConversion.available ? '' : 'warn'}`} />
          <span>
            {health.wordConversion.available
              ? `Word & Markdown engine: ${health.wordConversion.label}`
              : 'PDF-only mode (install Chrome, Edge, or LibreOffice for Word/MD)'}
          </span>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={disabled}
          onClick={onMergeDownload}
        >
          {merging ? <Loader2 size={16} className="spin" /> : <Layers size={16} />}
          <span>{merging ? 'Merging documents…' : 'Merge & Download PDF'}</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          disabled={disabled}
          onClick={onMergeToShelf}
          title="Save the merged PDF to the Workspace Shelf so you can inspect or split it in Page Extractor"
        >
          <FolderPlus size={15} />
          <span>Merge to Workspace Shelf</span>
        </button>
      </div>
    </aside>
  );
}
