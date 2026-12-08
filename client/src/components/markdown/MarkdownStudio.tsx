import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  Clock,
  Code,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  FilePlus2,
  FileUp,
  Heading2,
  Italic,
  Layers,
  Link2,
  ListChecks,
  ListTree,
  Loader2,
  Quote,
  RefreshCw,
  Save,
  Table,
} from 'lucide-react';
import {
  exportMarkdownHtml,
  exportMarkdownPdf,
  exportMarkdownPdfToWorkspace,
} from '../../api';
import { stripExtension, triggerDownload, triggerTextDownload } from '../../lib/files';
import {
  STARTER_MARKDOWN,
  getPreviewThemeCss,
  renderClientMarkdown,
} from '../../lib/markdown';
import type {
  HealthInfo,
  MarkdownExportOptions,
  PrintThemeName,
  RecentMarkdownDoc,
  WorkspaceFile,
} from '../../types';
import { PdfExportDialog } from './PdfExportDialog';

const DRAFT_KEY = 'folio.md.draft';
const SETTINGS_KEY = 'folio.md.settings';
const RECENTS_KEY = 'folio.md.recents';

interface StoredSettings {
  options: MarkdownExportOptions;
  splitPercent: number;
  syncScroll: boolean;
  showPreview: boolean;
}

const DEFAULT_OPTIONS: MarkdownExportOptions = {
  theme: 'Clean',
  pageSize: 'A4',
  marginMm: 18,
  pageNumbers: true,
  autoToc: true,
};

function loadSettings(): StoredSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        options: { ...DEFAULT_OPTIONS, ...(parsed.options ?? {}) },
        splitPercent: typeof parsed.splitPercent === 'number' ? parsed.splitPercent : 50,
        syncScroll: parsed.syncScroll !== false,
        showPreview: parsed.showPreview !== false,
      };
    }
  } catch {
    // fallback
  }
  return {
    options: DEFAULT_OPTIONS,
    splitPercent: 50,
    syncScroll: true,
    showPreview: true,
  };
}

function loadInitialDraft(): { name: string; content: string } {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.content === 'string') {
        return {
          name: typeof parsed.name === 'string' && parsed.name ? parsed.name : 'project-brief.md',
          content: parsed.content,
        };
      }
    }
  } catch {
    // ignore
  }
  return { name: 'project-brief.md', content: STARTER_MARKDOWN };
}

function loadRecents(): RecentMarkdownDoc[] {
  try {
    const raw = window.localStorage.getItem(RECENTS_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) return list.slice(0, 8);
    }
  } catch {
    // ignore
  }
  return [];
}

interface MarkdownStudioProps {
  health: HealthInfo | null;
  onAddCompiledPdf: (file: WorkspaceFile, addToMergeQueue: boolean) => void;
  onNotify: (tone: 'info' | 'success' | 'error', message: string) => void;
}

export function MarkdownStudio({
  health,
  onAddCompiledPdf,
  onNotify,
}: MarkdownStudioProps) {
  const initialDraft = useMemo(loadInitialDraft, []);
  const initialSettings = useMemo(loadSettings, []);

  const [docName, setDocName] = useState(initialDraft.name);
  const [content, setContent] = useState(initialDraft.content);
  const [debouncedContent, setDebouncedContent] = useState(initialDraft.content);
  const [dirty, setDirty] = useState(false);

  const [options, setOptions] = useState<MarkdownExportOptions>(initialSettings.options);
  const [splitPercent, setSplitPercent] = useState(initialSettings.splitPercent);
  const [syncScroll, setSyncScroll] = useState(initialSettings.syncScroll);
  const [showPreview, setShowPreview] = useState(initialSettings.showPreview);
  const [recents, setRecents] = useState<RecentMarkdownDoc[]>(loadRecents);
  const [recentsOpen, setRecentsOpen] = useState(false);

  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [pdfOutputName, setPdfOutputName] = useState(`${stripExtension(initialDraft.name)}.pdf`);
  const [exporting, setExporting] = useState(false);
  const [draggingSplitter, setDraggingSplitter] = useState(false);

  const editorRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const openInputRef = useRef<HTMLInputElement>(null);

  // 200ms debounce for flicker-free live preview
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedContent(content);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [content]);

  // Persist draft & studio settings
  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ name: docName, content }));
    } catch {
      // ignore
    }
  }, [docName, content]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ options, splitPercent, syncScroll, showPreview })
      );
    } catch {
      // ignore
    }
  }, [options, splitPercent, syncScroll, showPreview]);

  const rendered = useMemo(
    () => renderClientMarkdown(debouncedContent, options.autoToc),
    [debouncedContent, options.autoToc]
  );

  const previewCss = useMemo(() => getPreviewThemeCss(options.theme), [options.theme]);

  const metrics = useMemo(() => {
    const words = content.trim() ? content.trim().split(/\s+/).length : 0;
    const chars = content.length;
    const readMin = Math.max(1, Math.ceil(words / 220));
    return { words, chars, readMin };
  }, [content]);

  const saveRecentSnapshot = useCallback((name: string, text: string) => {
    setRecents((prev) => {
      const next: RecentMarkdownDoc[] = [
        { id: `${Date.now()}`, name, content: text, updatedAt: Date.now() },
        ...prev.filter((item) => item.name !== name),
      ].slice(0, 8);
      try {
        window.localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const updateCursor = () => {
    const textarea = editorRef.current;
    if (!textarea) return;
    const before = textarea.value.slice(0, textarea.selectionStart);
    const lines = before.split('\n');
    setCursor({ line: lines.length, col: (lines.at(-1)?.length ?? 0) + 1 });
  };

  const wrapSelection = useCallback((before: string, after = before, placeholder = 'text') => {
    const textarea = editorRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = textarea.value.slice(start, end) || placeholder;
    const replacement = `${before}${selected}${after}`;
    const nextValue =
      textarea.value.slice(0, start) + replacement + textarea.value.slice(end);
    setContent(nextValue);
    setDirty(true);
    window.requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }, []);

  const insertSnippet = useCallback((snippet: string) => {
    const textarea = editorRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const nextValue = textarea.value.slice(0, start) + snippet + textarea.value.slice(end);
    setContent(nextValue);
    setDirty(true);
    window.requestAnimationFrame(() => {
      textarea.focus();
      const pos = start + snippet.length;
      textarea.setSelectionRange(pos, pos);
    });
  }, []);

  const handleNewDocument = useCallback(() => {
    if (dirty && !window.confirm('Discard unsaved changes and start a new document?')) {
      return;
    }
    if (content.trim()) {
      saveRecentSnapshot(docName, content);
    }
    setDocName('untitled.md');
    setContent('# Untitled Document\n\n');
    setDebouncedContent('# Untitled Document\n\n');
    setDirty(false);
    setPdfOutputName('untitled.pdf');
    onNotify('info', 'Started a new Markdown document.');
  }, [content, dirty, docName, onNotify, saveRecentSnapshot]);

  const handleOpenFile = useCallback(
    async (file: File) => {
      if (dirty && !window.confirm('Discard unsaved changes and open this file?')) {
        return;
      }
      const text = await file.text();
      if (content.trim()) {
        saveRecentSnapshot(docName, content);
      }
      setDocName(file.name);
      setContent(text);
      setDebouncedContent(text);
      setDirty(false);
      setPdfOutputName(`${stripExtension(file.name)}.pdf`);
      saveRecentSnapshot(file.name, text);
      onNotify('success', `Opened "${file.name}".`);
    },
    [content, dirty, docName, onNotify, saveRecentSnapshot]
  );

  const handleSaveMarkdown = useCallback(() => {
    const safeName = docName.endsWith('.md') || docName.endsWith('.txt') ? docName : `${docName}.md`;
    triggerTextDownload(content, safeName);
    setDirty(false);
    saveRecentSnapshot(safeName, content);
    onNotify('success', `Saved "${safeName}".`);
  }, [content, docName, onNotify, saveRecentSnapshot]);

  const handleExportHtml = useCallback(async () => {
    setExporting(true);
    try {
      const result = await exportMarkdownHtml({
        markdown: content,
        outputName: `${stripExtension(docName)}.html`,
        options,
      });
      triggerDownload(result.blob, result.filename);
      onNotify('success', `Exported standalone HTML "${result.filename}".`);
    } catch (error) {
      onNotify('error', error instanceof Error ? error.message : 'HTML export failed.');
    } finally {
      setExporting(false);
    }
  }, [content, docName, onNotify, options]);

  const handleExportPdfDownload = useCallback(async () => {
    setExporting(true);
    try {
      const result = await exportMarkdownPdf({
        markdown: content,
        outputName: pdfOutputName || `${stripExtension(docName)}.pdf`,
        options,
      });
      triggerDownload(result.blob, result.filename);
      setExportDialogOpen(false);
      onNotify('success', `Exported "${result.filename}" (${result.pages} page(s)).`);
    } catch (error) {
      onNotify('error', error instanceof Error ? error.message : 'PDF export failed.');
    } finally {
      setExporting(false);
    }
  }, [content, docName, onNotify, options, pdfOutputName]);

  const handleSendPdfToMerge = useCallback(async () => {
    setExporting(true);
    try {
      const result = await exportMarkdownPdfToWorkspace({
        markdown: content,
        outputName: pdfOutputName || `${stripExtension(docName)}.pdf`,
        options,
      });
      onAddCompiledPdf(result.file, true);
      setExportDialogOpen(false);
      onNotify(
        'success',
        `Compiled "${result.file.name}" (${result.pages} page(s)) and added to Merge Queue.`
      );
    } catch (error) {
      onNotify('error', error instanceof Error ? error.message : 'Could not send PDF to Merger.');
    } finally {
      setExporting(false);
    }
  }, [content, docName, onAddCompiledPdf, onNotify, options, pdfOutputName]);

  // Studio keyboard shortcuts (Ctrl+N, Ctrl+O, Ctrl+S, Ctrl+E, Ctrl+Shift+E, Ctrl+Shift+P, Ctrl+B, Ctrl+I, F5)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();

      if (event.key === 'F5') {
        event.preventDefault();
        setDebouncedContent(content);
        onNotify('info', 'Preview refreshed.');
        return;
      }

      if (!mod) return;

      if (key === 'n') {
        event.preventDefault();
        handleNewDocument();
      } else if (key === 'o') {
        event.preventDefault();
        openInputRef.current?.click();
      } else if (key === 's') {
        event.preventDefault();
        handleSaveMarkdown();
      } else if (key === 'e' && event.shiftKey) {
        event.preventDefault();
        void handleExportHtml();
      } else if (key === 'e') {
        event.preventDefault();
        setPdfOutputName(`${stripExtension(docName)}.pdf`);
        setExportDialogOpen(true);
      } else if (key === 'p' && event.shiftKey) {
        event.preventDefault();
        setShowPreview((v) => !v);
      } else if (key === 'b' && document.activeElement === editorRef.current) {
        event.preventDefault();
        wrapSelection('**', '**', 'bold text');
      } else if (key === 'i' && document.activeElement === editorRef.current) {
        event.preventDefault();
        wrapSelection('*', '*', 'italic text');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    content,
    docName,
    handleExportHtml,
    handleNewDocument,
    handleSaveMarkdown,
    onNotify,
    wrapSelection,
  ]);

  // Draggable splitter resize handling
  useEffect(() => {
    if (!draggingSplitter) return;
    const onMove = (event: MouseEvent) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const percent = ((event.clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.max(25, Math.min(75, Math.round(percent))));
    };
    const onUp = () => setDraggingSplitter(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [draggingSplitter]);

  const handleEditorScroll = () => {
    if (!syncScroll || !showPreview) return;
    const editor = editorRef.current;
    const preview = previewRef.current;
    if (!editor || !preview) return;
    const editorMax = editor.scrollHeight - editor.clientHeight;
    if (editorMax <= 0) return;
    const ratio = editor.scrollTop / editorMax;
    const previewMax = preview.scrollHeight - preview.clientHeight;
    preview.scrollTop = ratio * previewMax;
  };

  const pdfAvailable = health?.markdownPdf.available ?? true;

  return (
    <section
      className="md-studio-shell"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = event.dataTransfer.files?.[0];
        if (file && /\.(md|markdown|mdown|mkd|txt)$/i.test(file.name)) {
          void handleOpenFile(file);
        }
      }}
    >
      <style>{previewCss}</style>

      <input
        ref={openInputRef}
        type="file"
        accept=".md,.markdown,.mdown,.mkd,.txt"
        style={{ display: 'none' }}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handleOpenFile(file);
          event.target.value = '';
        }}
      />

      <div className="md-toolbar">
        <div className="md-toolbar-group">
          <input
            type="text"
            className="input md-title-input"
            value={docName}
            onChange={(event) => {
              setDocName(event.target.value);
              setPdfOutputName(`${stripExtension(event.target.value)}.pdf`);
              setDirty(true);
            }}
            aria-label="Document filename"
          />

          <button type="button" className="icon-btn" onClick={handleNewDocument} title="New document (Ctrl+N)">
            <FilePlus2 size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => openInputRef.current?.click()}
            title="Open Markdown file (Ctrl+O)"
          >
            <FileUp size={15} />
          </button>
          <button type="button" className="icon-btn" onClick={handleSaveMarkdown} title="Save .md (Ctrl+S)">
            <Save size={15} />
          </button>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setRecentsOpen((v) => !v)}
              title="Recent documents"
            >
              <Clock size={15} />
            </button>
            {recentsOpen && (
              <div
                className="card"
                style={{
                  position: 'absolute',
                  top: 36,
                  left: 0,
                  zIndex: 50,
                  width: 240,
                  padding: 6,
                  boxShadow: 'var(--shadow-md)',
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                    padding: '4px 8px',
                    textTransform: 'uppercase',
                  }}
                >
                  Recent drafts
                </div>
                {recents.length === 0 ? (
                  <div style={{ padding: '8px', fontSize: 12, color: 'var(--text-muted)' }}>
                    No recent documents yet.
                  </div>
                ) : (
                  recents.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="command-item"
                      style={{ padding: '7px 8px', fontSize: 12.5 }}
                      onClick={() => {
                        setDocName(item.name);
                        setContent(item.content);
                        setDebouncedContent(item.content);
                        setDirty(false);
                        setRecentsOpen(false);
                      }}
                    >
                      <span className="file-name">{item.name}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="toolbar-divider" />

          <button type="button" className="icon-btn" onClick={() => wrapSelection('## ', '', 'Heading')} title="Heading">
            <Heading2 size={15} />
          </button>
          <button type="button" className="icon-btn" onClick={() => wrapSelection('**', '**', 'bold')} title="Bold (Ctrl+B)">
            <Bold size={15} />
          </button>
          <button type="button" className="icon-btn" onClick={() => wrapSelection('*', '*', 'italic')} title="Italic (Ctrl+I)">
            <Italic size={15} />
          </button>
          <button type="button" className="icon-btn" onClick={() => wrapSelection('\n```\n', '\n```\n', 'code')} title="Code block">
            <Code size={15} />
          </button>
          <button type="button" className="icon-btn" onClick={() => wrapSelection('> ', '', 'Quote')} title="Blockquote">
            <Quote size={15} />
          </button>
          <button type="button" className="icon-btn" onClick={() => wrapSelection('[', '](https://example.com)', 'link')} title="Insert link">
            <Link2 size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() =>
              insertSnippet('\n| Column A | Column B |\n| --- | --- |\n| Value 1 | Value 2 |\n')
            }
            title="Insert table"
          >
            <Table size={15} />
          </button>
          <button type="button" className="icon-btn" onClick={() => insertSnippet('\n- [ ] Task item\n')} title="Insert task list">
            <ListChecks size={15} />
          </button>
          <button type="button" className="icon-btn" onClick={() => insertSnippet('\n[TOC]\n')} title="Insert [TOC] marker">
            <ListTree size={15} />
          </button>
        </div>

        <div className="md-toolbar-group">
          <select
            aria-label="Print theme"
            className="select"
            style={{ height: 31, fontSize: 12.5 }}
            value={options.theme}
            onChange={(event) =>
              setOptions((prev) => ({ ...prev, theme: event.target.value as PrintThemeName }))
            }
          >
            <option value="GitHub">Theme: GitHub</option>
            <option value="Clean">Theme: Clean</option>
            <option value="Academic">Theme: Academic</option>
          </select>

          <button
            type="button"
            className={`btn btn-sm ${options.autoToc ? 'btn-secondary' : 'btn-ghost'}`}
            onClick={() => setOptions((prev) => ({ ...prev, autoToc: !prev.autoToc }))}
            title="Toggle automatic Table of Contents (3+ headings)"
          >
            Auto TOC
          </button>

          <button
            type="button"
            className={`btn btn-sm ${syncScroll ? 'btn-secondary' : 'btn-ghost'}`}
            onClick={() => setSyncScroll((v) => !v)}
            title="Synchronize editor & preview scrolling"
          >
            Sync
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setShowPreview((v) => !v)}
            title="Toggle preview (Ctrl+Shift+P)"
          >
            {showPreview ? <Eye size={15} /> : <EyeOff size={15} />}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => setDebouncedContent(content)}
            title="Refresh preview (F5)"
          >
            <RefreshCw size={14} />
          </button>

          <div className="toolbar-divider" />

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={exporting}
            onClick={() => void handleExportHtml()}
            title="Export standalone single-file HTML (Ctrl+Shift+E)"
          >
            <FileCode2 size={14} />
            HTML
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={exporting || !pdfAvailable}
            onClick={() => void handleSendPdfToMerge()}
            title="Compile this Markdown document to PDF and push it straight into the Merge Queue"
          >
            {exporting ? <Loader2 size={14} className="spin" /> : <Layers size={14} />}
            Send to Merger
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setPdfOutputName(`${stripExtension(docName)}.pdf`);
              setExportDialogOpen(true);
            }}
            title="Export print-ready PDF (Ctrl+E)"
          >
            <Download size={14} />
            Export PDF
          </button>
        </div>
      </div>

      <div ref={splitContainerRef} className="md-split-pane">
        <div
          className="md-editor-pane"
          style={{ width: showPreview ? `${splitPercent}%` : '100%' }}
        >
          <textarea
            ref={editorRef}
            className="md-textarea"
            value={content}
            spellCheck={false}
            placeholder="Start writing Markdown here…"
            onChange={(event) => {
              setContent(event.target.value);
              setDirty(true);
              updateCursor();
            }}
            onClick={updateCursor}
            onKeyUp={updateCursor}
            onScroll={handleEditorScroll}
            onKeyDown={(event) => {
              if (event.key === 'Tab') {
                event.preventDefault();
                insertSnippet('  ');
              }
            }}
          />
        </div>

        {showPreview && (
          <>
            <div
              className={`md-splitter ${draggingSplitter ? 'active' : ''}`}
              role="separator"
              aria-orientation="vertical"
              title="Drag to resize editor and preview"
              onMouseDown={() => setDraggingSplitter(true)}
            />
            <div ref={previewRef} className="md-preview-pane">
              <div className="md-paper-sheet">
                <article
                  className="md-doc"
                  dangerouslySetInnerHTML={{
                    __html:
                      rendered.html ||
                      '<p style="color:#9aa4ae;font-style:italic">Start typing to see the live preview…</p>',
                  }}
                />
              </div>
            </div>
          </>
        )}
      </div>

      <footer className="md-statusbar">
        <div className="md-status-group">
          <span>
            {dirty && <span className="dirty-dot" title="Unsaved changes" />}
            {docName}
          </span>
          <span>Theme: {options.theme}</span>
          <span>
            {options.pageSize} · {options.marginMm} mm
          </span>
        </div>
        <div className="md-status-group">
          <span>
            {metrics.words} words · {metrics.chars} chars · ~{metrics.readMin} min read
          </span>
          <span>
            Ln {cursor.line}, Col {cursor.col}
          </span>
        </div>
      </footer>

      <PdfExportDialog
        open={exportDialogOpen}
        filename={pdfOutputName}
        options={options}
        exporting={exporting}
        pdfEngineAvailable={pdfAvailable}
        onChangeFilename={setPdfOutputName}
        onChangeOptions={setOptions}
        onClose={() => setExportDialogOpen(false)}
        onDownloadPdf={() => void handleExportPdfDownload()}
        onSendToMerge={() => void handleSendPdfToMerge()}
      />
    </section>
  );
}
