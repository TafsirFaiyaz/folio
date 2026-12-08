import { useCallback, useEffect, useState } from 'react';
import { deleteWorkspaceFile, fetchHealth, fetchWorkspaceFiles } from './api';
import { CommandPalette } from './components/CommandPalette';
import { Header } from './components/Header';
import { Toasts } from './components/Toasts';
import { WorkspaceShelfDrawer } from './components/WorkspaceShelfDrawer';
import { ExtractorStudio } from './components/extractor/ExtractorStudio';
import { MarkdownStudio } from './components/markdown/MarkdownStudio';
import { MergeStudio } from './components/merge/MergeStudio';
import { useTheme } from './hooks/useTheme';
import type {
  HealthInfo,
  MergeQueueItem,
  StudioTab,
  ToastItem,
  WorkspaceFile,
} from './types';

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<StudioTab>('merge');
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [shelfFiles, setShelfFiles] = useState<WorkspaceFile[]>([]);
  const [mergeQueue, setMergeQueue] = useState<MergeQueueItem[]>([]);
  const [extractorFile, setExtractorFile] = useState<WorkspaceFile | null>(null);
  const [shelfOpen, setShelfOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((tone: ToastItem['tone'], message: string) => {
    const id = makeId();
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Load initial health & workspace shelf from local server
  useEffect(() => {
    void fetchHealth()
      .then(setHealth)
      .catch(() => {
        notify('error', 'Could not reach the local Folio server.');
      });
    void fetchWorkspaceFiles()
      .then(setShelfFiles)
      .catch(() => {
        // ignore initial shelf error
      });
  }, [notify]);

  // Global keyboard shortcuts: Ctrl+1/2/3 to switch studios, Ctrl+K for Command Palette
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey;
      if (!mod) return;
      const key = event.key.toLowerCase();

      if (key === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (key === '1') {
        event.preventDefault();
        setActiveTab('merge');
      } else if (key === '2') {
        event.preventDefault();
        setActiveTab('extract');
      } else if (key === '3') {
        event.preventDefault();
        setActiveTab('markdown');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const registerWorkspaceFile = useCallback((file: WorkspaceFile, addToQueue = false) => {
    setShelfFiles((prev) => [file, ...prev.filter((item) => item.id !== file.id)]);
    if (addToQueue) {
      setMergeQueue((prev) => [...prev, { queueId: makeId(), file, pages: '' }]);
    }
  }, []);

  const handleAddShelfFileToMerge = useCallback(
    (file: WorkspaceFile) => {
      setMergeQueue((prev) => [...prev, { queueId: makeId(), file, pages: '' }]);
      setActiveTab('merge');
      notify('info', `Added "${file.name}" to the Merge Queue.`);
    },
    [notify]
  );

  const handleOpenInExtractor = useCallback((file: WorkspaceFile) => {
    setExtractorFile(file);
    setActiveTab('extract');
  }, []);

  const handleDeleteShelfFile = useCallback(
    async (file: WorkspaceFile) => {
      try {
        await deleteWorkspaceFile(file.id);
        setShelfFiles((prev) => prev.filter((item) => item.id !== file.id));
        setMergeQueue((prev) => prev.filter((item) => item.file.id !== file.id));
        setExtractorFile((current) => (current?.id === file.id ? null : current));
        notify('info', `Removed "${file.name}" from workspace.`);
      } catch (error) {
        notify('error', error instanceof Error ? error.message : 'Failed to delete document.');
      }
    },
    [notify]
  );

  const handleUpdateRange = useCallback((queueId: string, range: string) => {
    setMergeQueue((prev) =>
      prev.map((item) => (item.queueId === queueId ? { ...item, pages: range } : item))
    );
  }, []);

  const handleReorderQueue = useCallback((fromIndex: number, toIndex: number) => {
    setMergeQueue((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const handleRemoveFromQueue = useCallback((queueId: string) => {
    setMergeQueue((prev) => prev.filter((item) => item.queueId !== queueId));
  }, []);

  const handleClearQueue = useCallback(() => {
    setMergeQueue([]);
    notify('info', 'Cleared the merge queue.');
  }, [notify]);

  return (
    <div className="app-shell">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mergeQueueCount={mergeQueue.length}
        shelfCount={shelfFiles.length}
        onOpenShelf={() => setShelfOpen(true)}
        onOpenPalette={() => setPaletteOpen(true)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="studio-main">
        {activeTab === 'merge' && (
          <MergeStudio
            queue={mergeQueue}
            health={health}
            shelfCount={shelfFiles.length}
            onAddUploadedFile={registerWorkspaceFile}
            onUpdateRange={handleUpdateRange}
            onReorderQueue={handleReorderQueue}
            onRemoveFromQueue={handleRemoveFromQueue}
            onClearQueue={handleClearQueue}
            onInspectInExtractor={handleOpenInExtractor}
            onOpenShelf={() => setShelfOpen(true)}
            onNotify={notify}
          />
        )}

        {activeTab === 'extract' && (
          <ExtractorStudio
            activeFile={extractorFile}
            shelfFiles={shelfFiles}
            onSelectFile={setExtractorFile}
            onAddUploadedFile={(file, addToQueue) => {
              registerWorkspaceFile(file, addToQueue);
              if (addToQueue) {
                setActiveTab('merge');
              }
            }}
            onOpenShelf={() => setShelfOpen(true)}
            onNotify={notify}
          />
        )}

        {activeTab === 'markdown' && (
          <MarkdownStudio
            health={health}
            onAddCompiledPdf={(file, addToQueue) => {
              registerWorkspaceFile(file, addToQueue);
              if (addToQueue) {
                setActiveTab('merge');
              }
            }}
            onNotify={notify}
          />
        )}
      </main>

      <WorkspaceShelfDrawer
        open={shelfOpen}
        files={shelfFiles}
        onClose={() => setShelfOpen(false)}
        onAddToMerge={handleAddShelfFileToMerge}
        onOpenInExtractor={handleOpenInExtractor}
        onDeleteFile={(file) => void handleDeleteShelfFile(file)}
      />

      <CommandPalette
        open={paletteOpen}
        theme={theme}
        onClose={() => setPaletteOpen(false)}
        onSelectTab={setActiveTab}
        onOpenShelf={() => setShelfOpen(true)}
        onToggleTheme={toggleTheme}
      />

      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
