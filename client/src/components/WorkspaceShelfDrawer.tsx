import { FolderOpen, Layers, Scissors, Trash2, X } from 'lucide-react';
import { formatBytes } from '../lib/files';
import type { WorkspaceFile } from '../types';

interface WorkspaceShelfDrawerProps {
  open: boolean;
  files: WorkspaceFile[];
  onClose: () => void;
  onAddToMerge: (file: WorkspaceFile) => void;
  onOpenInExtractor: (file: WorkspaceFile) => void;
  onDeleteFile: (file: WorkspaceFile) => void;
}

const SOURCE_LABEL: Record<string, string> = {
  upload: 'Uploaded',
  merged: 'Merged PDF',
  extracted: 'Extracted Pages',
  markdown: 'From Markdown',
  generated: 'Generated',
};

export function WorkspaceShelfDrawer({
  open,
  files,
  onClose,
  onAddToMerge,
  onOpenInExtractor,
  onDeleteFile,
}: WorkspaceShelfDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="drawer-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside className="drawer-panel" aria-label="Workspace document shelf">
        <div className="drawer-header">
          <div>
            <h2 className="panel-heading">Workspace Shelf</h2>
            <p className="section-subtitle" style={{ marginTop: 2, fontSize: 12.5 }}>
              Documents shared across Merge, Extract &amp; Markdown
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close shelf">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {files.length === 0 ? (
            <div className="empty-state">
              <FolderOpen size={30} color="var(--text-muted)" />
              <p style={{ margin: 0, maxWidth: 260 }}>
                No documents on the shelf yet. Upload files in Merge or Extract, or send a
                compiled Markdown PDF here.
              </p>
            </div>
          ) : (
            files.map((file) => (
              <div key={file.id} className="shelf-item">
                <div className="shelf-item-top">
                  <div style={{ minWidth: 0 }}>
                    <div className="file-title-line">
                      <span className={`badge badge-${file.kind}`}>{file.kind}</span>
                      <span className="file-name" title={file.name}>
                        {file.name}
                      </span>
                    </div>
                    <div className="file-sub">
                      <span>
                        {file.pages} {file.pages === 1 ? 'page' : 'pages'}
                      </span>
                      <span>•</span>
                      <span>{formatBytes(file.size)}</span>
                      <span>•</span>
                      <span>{SOURCE_LABEL[file.source] ?? 'Document'}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="icon-btn danger"
                    onClick={() => onDeleteFile(file)}
                    title="Delete from workspace"
                    aria-label={`Delete ${file.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="shelf-item-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      onAddToMerge(file);
                      onClose();
                    }}
                  >
                    <Layers size={13} />
                    Add to Merge
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      onOpenInExtractor(file);
                      onClose();
                    }}
                  >
                    <Scissors size={13} />
                    Extract Pages
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
