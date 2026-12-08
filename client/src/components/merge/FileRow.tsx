import { ArrowDown, ArrowUp, GripVertical, Scissors, Trash2 } from 'lucide-react';
import { formatBytes } from '../../lib/files';
import { parseClientPageRanges } from '../../lib/pageRanges';
import type { MergeQueueItem } from '../../types';

interface FileRowProps {
  item: MergeQueueItem;
  index: number;
  total: number;
  isDragging: boolean;
  isDragOver: boolean;
  onRangeChange: (queueId: string, value: string) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onRemove: (queueId: string) => void;
  onInspectPages: (item: MergeQueueItem) => void;
  onDragStart: (index: number) => void;
  onDragEnter: (index: number) => void;
  onDragEnd: () => void;
}

export function FileRow({
  item,
  index,
  total,
  isDragging,
  isDragOver,
  onRangeChange,
  onMoveUp,
  onMoveDown,
  onRemove,
  onInspectPages,
  onDragStart,
  onDragEnter,
  onDragEnd,
}: FileRowProps) {
  const { file, pages } = item;
  const parsed = parseClientPageRanges(pages, file.pages);

  return (
    <div
      className={`file-row ${isDragging ? 'dragging' : ''} ${isDragOver ? 'drag-over' : ''}`}
      draggable
      onDragStart={() => onDragStart(index)}
      onDragEnter={() => onDragEnter(index)}
      onDragOver={(event) => event.preventDefault()}
      onDragEnd={onDragEnd}
    >
      <div className="drag-handle" title="Drag to reorder">
        <GripVertical size={16} />
        <span className="row-order">{index + 1}</span>
      </div>

      <div className="file-meta">
        <div className="file-title-line">
          <span className={`badge badge-${file.kind}`}>{file.kind}</span>
          <span className="file-name" title={file.name}>
            {file.name}
          </span>
          {file.converted && (
            <span className="badge badge-neutral" title={`Converted via ${file.engine ?? 'local engine'}`}>
              converted
            </span>
          )}
        </div>
        <div className="file-sub">
          <span>
            {parsed.valid ? `${parsed.pages.length} of ${file.pages}` : file.pages}{' '}
            {file.pages === 1 ? 'page' : 'pages'}
          </span>
          <span>•</span>
          <span>{formatBytes(file.size)}</span>
        </div>
      </div>

      <div className="range-cell">
        <input
          type="text"
          className={`input ${!parsed.valid ? 'invalid' : ''}`}
          value={pages}
          onChange={(event) => onRangeChange(item.queueId, event.target.value)}
          placeholder={`All (1-${file.pages})`}
          aria-label={`Page range for ${file.name}`}
          title="Leave blank for all pages, or enter e.g. 1-3, 5, 8-"
        />
        {!parsed.valid && <span className="range-error">{parsed.error}</span>}
      </div>

      <div className="row-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={() => onInspectPages(item)}
          title="Inspect & pick pages in Page Extractor"
          aria-label={`Open ${file.name} in Page Extractor`}
        >
          <Scissors size={15} />
        </button>
        <button
          type="button"
          className="icon-btn"
          disabled={index === 0}
          onClick={() => onMoveUp(index)}
          title="Move up"
          aria-label={`Move ${file.name} up`}
        >
          <ArrowUp size={15} />
        </button>
        <button
          type="button"
          className="icon-btn"
          disabled={index === total - 1}
          onClick={() => onMoveDown(index)}
          title="Move down"
          aria-label={`Move ${file.name} down`}
        >
          <ArrowDown size={15} />
        </button>
        <button
          type="button"
          className="icon-btn danger"
          onClick={() => onRemove(item.queueId)}
          title="Remove from queue"
          aria-label={`Remove ${file.name}`}
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
}
