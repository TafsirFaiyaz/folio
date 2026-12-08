import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FilePenLine,
  FolderKanban,
  Layers,
  Moon,
  Scissors,
  Search,
  Sun,
} from 'lucide-react';
import type { AppTheme } from '../hooks/useTheme';
import type { StudioTab } from '../types';

export interface PaletteCommand {
  id: string;
  label: string;
  hint?: string;
  keywords: string;
  icon: 'merge' | 'extract' | 'markdown' | 'shelf' | 'theme';
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  theme: AppTheme;
  onClose: () => void;
  onSelectTab: (tab: StudioTab) => void;
  onOpenShelf: () => void;
  onToggleTheme: () => void;
}

export function CommandPalette({
  open,
  theme,
  onClose,
  onSelectTab,
  onOpenShelf,
  onToggleTheme,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo<PaletteCommand[]>(
    () => [
      {
        id: 'go-merge',
        label: 'Switch to Merge Studio',
        hint: 'Ctrl+1',
        keywords: 'merge pdf word docx combine queue',
        icon: 'merge',
        run: () => onSelectTab('merge'),
      },
      {
        id: 'go-extract',
        label: 'Switch to Page Extractor',
        hint: 'Ctrl+2',
        keywords: 'extract split pages range thumbnail preview pdf',
        icon: 'extract',
        run: () => onSelectTab('extract'),
      },
      {
        id: 'go-markdown',
        label: 'Switch to Markdown Studio',
        hint: 'Ctrl+3',
        keywords: 'markdown write editor preview export html pdf notes',
        icon: 'markdown',
        run: () => onSelectTab('markdown'),
      },
      {
        id: 'open-shelf',
        label: 'Open Workspace Shelf',
        hint: 'Shared docs',
        keywords: 'shelf library files documents workspace',
        icon: 'shelf',
        run: () => onOpenShelf(),
      },
      {
        id: 'toggle-theme',
        label: theme === 'dark' ? 'Switch to Ivory Paper (Light Theme)' : 'Switch to Warm Obsidian (Dark Theme)',
        hint: 'Appearance',
        keywords: 'theme dark light mode appearance color',
        icon: 'theme',
        run: () => onToggleTheme(),
      },
    ],
    [onOpenShelf, onSelectTab, onToggleTheme, theme]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (cmd) =>
        cmd.label.toLowerCase().includes(q) || cmd.keywords.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  if (!open) return null;

  const execute = (cmd: PaletteCommand | undefined) => {
    if (!cmd) return;
    onClose();
    cmd.run();
  };

  const renderIcon = (kind: PaletteCommand['icon']) => {
    switch (kind) {
      case 'merge':
        return <Layers size={15} />;
      case 'extract':
        return <Scissors size={15} />;
      case 'markdown':
        return <FilePenLine size={15} />;
      case 'shelf':
        return <FolderKanban size={15} />;
      case 'theme':
        return theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />;
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="command-card" role="dialog" aria-label="Command palette">
        <div className="command-search">
          <Search size={16} color="var(--text-muted)" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                onClose();
              } else if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActiveIndex((idx) => (filtered.length ? (idx + 1) % filtered.length : 0));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActiveIndex((idx) =>
                  filtered.length ? (idx - 1 + filtered.length) % filtered.length : 0
                );
              } else if (event.key === 'Enter') {
                event.preventDefault();
                execute(filtered[activeIndex]);
              }
            }}
            placeholder="Jump to a studio, shelf, or action..."
          />
          <span className="kbd-chip">ESC</span>
        </div>

        <div className="command-list">
          {filtered.length === 0 ? (
            <div style={{ padding: '18px 12px', textAlign: 'center', color: 'var(--text-muted)' }}>
              No matching commands
            </div>
          ) : (
            filtered.map((cmd, index) => (
              <button
                key={cmd.id}
                type="button"
                className={`command-item ${index === activeIndex ? 'active' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => execute(cmd)}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                  {renderIcon(cmd.icon)}
                  <span>{cmd.label}</span>
                </span>
                {cmd.hint && <span className="kbd-chip">{cmd.hint}</span>}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
