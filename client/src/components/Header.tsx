import {
  Command,
  FilePenLine,
  FolderKanban,
  Github,
  Layers,
  Moon,
  Scissors,
  Sun,
} from 'lucide-react';
import type { AppTheme } from '../hooks/useTheme';
import type { StudioTab } from '../types';

interface HeaderProps {
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  mergeQueueCount: number;
  shelfCount: number;
  onOpenShelf: () => void;
  onOpenPalette: () => void;
  theme: AppTheme;
  onToggleTheme: () => void;
}

export function Header({
  activeTab,
  onSelectTab,
  mergeQueueCount,
  shelfCount,
  onOpenShelf,
  onOpenPalette,
  theme,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="studio-header">
      <div className="brand-group">
        <img src="/favicon.svg" alt="Folio logo" className="brand-logo" />
        <div className="brand-text">
          <span className="brand-name">Folio</span>
          <span className="brand-pill">Local-First Studio</span>
        </div>
      </div>

      <nav className="studio-switcher" aria-label="Document workspaces">
        <button
          type="button"
          className={`studio-tab ${activeTab === 'merge' ? 'active' : ''}`}
          onClick={() => onSelectTab('merge')}
        >
          <Layers size={15} />
          <span>Merge</span>
          {mergeQueueCount > 0 && <span className="tab-badge">{mergeQueueCount}</span>}
          <span className="kbd-hint">1</span>
        </button>
        <button
          type="button"
          className={`studio-tab ${activeTab === 'extract' ? 'active' : ''}`}
          onClick={() => onSelectTab('extract')}
        >
          <Scissors size={15} />
          <span>Extract</span>
          <span className="kbd-hint">2</span>
        </button>
        <button
          type="button"
          className={`studio-tab ${activeTab === 'markdown' ? 'active' : ''}`}
          onClick={() => onSelectTab('markdown')}
        >
          <FilePenLine size={15} />
          <span>Markdown</span>
          <span className="kbd-hint">3</span>
        </button>
      </nav>

      <div className="header-actions">
        <button
          type="button"
          className="header-btn"
          onClick={onOpenShelf}
          title="Open Workspace Shelf — documents shared across all studios"
        >
          <FolderKanban size={15} />
          <span>Shelf</span>
          {shelfCount > 0 && <span className="shelf-count">{shelfCount}</span>}
        </button>

        <button
          type="button"
          className="header-btn"
          onClick={onOpenPalette}
          title="Command Palette (Ctrl+K)"
        >
          <Command size={14} />
          <span className="kbd-chip">Ctrl K</span>
        </button>

        <button
          type="button"
          className="header-btn icon-only"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Switch to Ivory Paper (Light)' : 'Switch to Warm Obsidian (Dark)'}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <a
          href="https://github.com/TafsirFaiyaz/folio"
          target="_blank"
          rel="noreferrer"
          className="header-btn icon-only"
          aria-label="View Folio on GitHub"
          title="GitHub Repository"
        >
          <Github size={16} />
        </a>
      </div>
    </header>
  );
}
