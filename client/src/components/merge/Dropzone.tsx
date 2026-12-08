import { useRef, useState } from 'react';
import { FileUp, Loader2 } from 'lucide-react';

interface DropzoneProps {
  compact?: boolean;
  uploading: boolean;
  disabled?: boolean;
  accept?: string;
  title?: string;
  subtitle?: string;
  onFiles: (files: File[]) => void;
}

export function Dropzone({
  compact = false,
  uploading,
  disabled = false,
  accept = '.pdf,.docx,.doc,.md,.markdown,.txt',
  title = 'Drop PDF, Word, or Markdown files here',
  subtitle = 'Supports .pdf, .docx, .doc, and .md — up to 60 MB each. Everything stays local.',
  onFiles,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleSelect = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    onFiles(Array.from(fileList));
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div
      className={`dropzone ${compact ? 'compact' : ''} ${dragging ? 'dragging' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={title}
      onClick={() => {
        if (!disabled && !uploading) inputRef.current?.click();
      }}
      onKeyDown={(event) => {
        if ((event.key === 'Enter' || event.key === ' ') && !disabled && !uploading) {
          event.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDragging(false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (!disabled && !uploading) {
          handleSelect(event.dataTransfer.files);
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={accept}
        style={{ display: 'none' }}
        onChange={(event) => handleSelect(event.target.files)}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexDirection: compact ? 'row' : 'column' }}>
        <div className="dropzone-icon">
          {uploading ? <Loader2 size={20} className="spin" /> : <FileUp size={20} />}
        </div>
        <div>
          <h3>{uploading ? 'Processing documents…' : title}</h3>
          <p>{subtitle}</p>
        </div>
      </div>

      {compact && (
        <span className="btn btn-secondary btn-sm" aria-hidden="true">
          Browse files
        </span>
      )}
    </div>
  );
}
