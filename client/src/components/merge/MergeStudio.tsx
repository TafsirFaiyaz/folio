import { useMemo, useRef, useState } from 'react';
import { FolderKanban, Trash2 } from 'lucide-react';
import { mergeFiles, mergeFilesToWorkspace, uploadDocument } from '../../api';
import { triggerDownload } from '../../lib/files';
import { parseClientPageRanges } from '../../lib/pageRanges';
import type { HealthInfo, MergeQueueItem, MergeResult, WorkspaceFile } from '../../types';
import { Dropzone } from './Dropzone';
import { FileRow } from './FileRow';
import { MergePanel } from './MergePanel';
import { SuccessDialog } from './SuccessDialog';

interface MergeStudioProps {
  queue: MergeQueueItem[];
  health: HealthInfo | null;
  shelfCount: number;
  onAddUploadedFile: (file: WorkspaceFile, addToQueue?: boolean) => void;
  onUpdateRange: (queueId: string, range: string) => void;
  onReorderQueue: (fromIndex: number, toIndex: number) => void;
  onRemoveFromQueue: (queueId: string) => void;
  onClearQueue: () => void;
  onInspectInExtractor: (file: WorkspaceFile) => void;
  onOpenShelf: () => void;
  onNotify: (tone: 'info' | 'success' | 'error', message: string) => void;
}

export function MergeStudio({
  queue,
  health,
  shelfCount,
  onAddUploadedFile,
  onUpdateRange,
  onReorderQueue,
  onRemoveFromQueue,
  onClearQueue,
  onInspectInExtractor,
  onOpenShelf,
  onNotify,
}: MergeStudioProps) {
  const [uploading, setUploading] = useState(false);
  const [merging, setMerging] = useState(false);
  const [outputName, setOutputName] = useState('folio-merged.pdf');
  const [blankPageBetween, setBlankPageBetween] = useState(false);
  const [successResult, setSuccessResult] = useState<MergeResult | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const dragFromRef = useRef<number | null>(null);

  const summary = useMemo(() => {
    let totalPages = 0;
    let hasInvalidRange = false;
    for (const item of queue) {
      const parsed = parseClientPageRanges(item.pages, item.file.pages);
      if (!parsed.valid) {
        hasInvalidRange = true;
      } else {
        totalPages += parsed.pages.length;
      }
    }
    return { totalPages, hasInvalidRange };
  }, [queue]);

  const handleUpload = async (files: File[]) => {
    const maxFiles = health?.limits.maxFiles ?? 20;
    if (queue.length + files.length > maxFiles) {
      onNotify('error', `You can combine up to ${maxFiles} documents in one merge.`);
      return;
    }

    setUploading(true);
    let added = 0;
    try {
      for (const file of files) {
        try {
          const uploaded = await uploadDocument(file);
          onAddUploadedFile(uploaded, true);
          added += 1;
        } catch (error) {
          onNotify('error', error instanceof Error ? error.message : `Failed to upload ${file.name}`);
        }
      }
      if (added > 0) {
        onNotify(
          'success',
          added === 1 ? 'Added 1 document to the merge queue.' : `Added ${added} documents to the merge queue.`
        );
      }
    } finally {
      setUploading(false);
    }
  };

  const handleMergeDownload = async () => {
    if (queue.length === 0 || summary.hasInvalidRange) return;
    setMerging(true);
    try {
      const result = await mergeFiles({
        files: queue.map((item) => ({ id: item.file.id, pages: item.pages })),
        outputName,
        blankPageBetween,
      });
      triggerDownload(result.blob, result.filename);
      setSuccessResult(result);
      onNotify('success', `Merged ${result.mergedFiles} documents (${result.mergedPages} pages).`);
    } catch (error) {
      onNotify('error', error instanceof Error ? error.message : 'Merge failed.');
    } finally {
      setMerging(false);
    }
  };

  const handleMergeToShelf = async () => {
    if (queue.length === 0 || summary.hasInvalidRange) return;
    setMerging(true);
    try {
      const result = await mergeFilesToWorkspace({
        files: queue.map((item) => ({ id: item.file.id, pages: item.pages })),
        outputName,
        blankPageBetween,
      });
      onAddUploadedFile(result.file, false);
      onNotify(
        'success',
        `Saved "${result.file.name}" (${result.mergedPages} pages) to the Workspace Shelf.`
      );
    } catch (error) {
      onNotify('error', error instanceof Error ? error.message : 'Could not save merged PDF.');
    } finally {
      setMerging(false);
    }
  };

  const handleInspectMerged = async () => {
    if (!successResult) return;
    const mergedFile = new File([successResult.blob], successResult.filename, {
      type: 'application/pdf',
    });
    try {
      const uploaded = await uploadDocument(mergedFile);
      onAddUploadedFile(uploaded, false);
      setSuccessResult(null);
      onInspectInExtractor(uploaded);
    } catch (error) {
      onNotify('error', error instanceof Error ? error.message : 'Could not open merged PDF.');
    }
  };

  return (
    <section className="workspace-container">
      <div className="section-header">
        <div>
          <h1 className="section-title">Merge Studio</h1>
          <p className="section-subtitle">
            Combine PDF, Word (.docx / .doc), and Markdown files in exact sequence with per-document page ranges.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {shelfCount > 0 && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenShelf}>
              <FolderKanban size={14} />
              Pick from Shelf ({shelfCount})
            </button>
          )}
          {queue.length > 0 && (
            <button type="button" className="btn btn-danger-ghost btn-sm" onClick={onClearQueue}>
              <Trash2 size={14} />
              Clear queue
            </button>
          )}
        </div>
      </div>

      <div className="merge-grid">
        <div>
          <Dropzone compact={queue.length > 0} uploading={uploading} onFiles={handleUpload} />

          {queue.length > 0 && (
            <div className="queue-list" aria-label="Merge queue">
              {queue.map((item, index) => (
                <FileRow
                  key={item.queueId}
                  item={item}
                  index={index}
                  total={queue.length}
                  isDragging={dragIndex === index}
                  isDragOver={dragOverIndex === index && dragIndex !== index}
                  onRangeChange={onUpdateRange}
                  onMoveUp={(idx) => onReorderQueue(idx, idx - 1)}
                  onMoveDown={(idx) => onReorderQueue(idx, idx + 1)}
                  onRemove={onRemoveFromQueue}
                  onInspectPages={(row) => onInspectInExtractor(row.file)}
                  onDragStart={(idx) => {
                    dragFromRef.current = idx;
                    setDragIndex(idx);
                  }}
                  onDragEnter={(idx) => setDragOverIndex(idx)}
                  onDragEnd={() => {
                    if (
                      dragFromRef.current !== null &&
                      dragOverIndex !== null &&
                      dragFromRef.current !== dragOverIndex
                    ) {
                      onReorderQueue(dragFromRef.current, dragOverIndex);
                    }
                    dragFromRef.current = null;
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <MergePanel
          fileCount={queue.length}
          totalPages={summary.totalPages}
          hasInvalidRange={summary.hasInvalidRange}
          outputName={outputName}
          blankPageBetween={blankPageBetween}
          merging={merging}
          health={health}
          onOutputNameChange={setOutputName}
          onBlankPageToggle={setBlankPageBetween}
          onMergeDownload={handleMergeDownload}
          onMergeToShelf={handleMergeToShelf}
        />
      </div>

      <SuccessDialog
        result={successResult}
        onClose={() => setSuccessResult(null)}
        onDownloadAgain={() => {
          if (successResult) triggerDownload(successResult.blob, successResult.filename);
        }}
        onInspectInExtractor={handleInspectMerged}
      />
    </section>
  );
}
