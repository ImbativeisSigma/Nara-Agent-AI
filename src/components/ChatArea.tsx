import { ArrowDown, ChevronDown, Download, Menu, PanelLeft, PanelRight, UploadCloud } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type DragEvent } from 'react';
import { MODELS, cx, downloadConversation, iconButton } from '../lib/utils';
import { useChatStore } from '../store/useChatStore';
import { useUiStore } from '../store/useUiStore';
import Composer from './Composer';
import EmptyState from './EmptyState';
import MessageBubble from './MessageBubble';

export default function ChatArea() {
  const hydrated = useChatStore((s) => s.hydrated);
  const conversation = useChatStore((s) => s.conversations.find((c) => c.id === s.activeId));
  const streamingId = useChatStore((s) => (s.activeId ? s.streaming[s.activeId] : undefined));
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);

  const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes('Files');

  return (
    <main
      className="relative flex min-w-0 flex-1 flex-col"
      onDragEnter={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        dragDepth.current++;
        setDragging(true);
      }}
      onDragOver={(e) => hasFiles(e) && e.preventDefault()}
      onDragLeave={(e) => {
        if (hasFiles(e) && --dragDepth.current <= 0) setDragging(false);
      }}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        useUiStore.getState().addFiles(Array.from(e.dataTransfer.files));
      }}
    >
      <Header />
      {hydrated ? (
        <MessageList key={conversation?.id ?? 'new'} streamingId={streamingId} />
      ) : (
        <Skeleton />
      )}
      {hydrated && <Composer />}
      {dragging && (
        <div className="pointer-events-none absolute inset-3 z-20 flex flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-accent bg-bg/90">
          <UploadCloud size={32} className="text-accent" />
          <p className="font-medium">Drop files to attach</p>
          <p className="text-sm text-subtle">Images, PDF, TXT, MD, DOCX · max 5 files, 10 MB each</p>
        </div>
      )}
    </main>
  );
}

function Header() {
  const conversation = useChatStore((s) => s.conversations.find((c) => c.id === s.activeId));
  const model = useChatStore((s) => s.settings.model);
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const preview = useUiStore((s) => s.preview);
  const [title, setTitle] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    setTitle(null);
    setMenu(false);
  }, [conversation?.id]);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [menu]);

  const commit = () => {
    if (conversation && title !== null) useChatStore.getState().rename(conversation.id, title);
    setTitle(null);
  };

  /** Buka panel dengan attachment atau code block terbaru */
  const openLatest = () => {
    const ui = useUiStore.getState();
    if (ui.preview) return ui.set({ preview: null });
    for (const m of [...(conversation?.messages ?? [])].reverse()) {
      const file = m.attachments?.[m.attachments.length - 1];
      if (file) return ui.set({ preview: { kind: 'file', ...file } });
      const code = [...m.content.matchAll(/```(\S*)\n([\s\S]*?)\n```/g)].pop();
      if (code) return ui.set({ preview: { kind: 'code', language: code[1], code: code[2] } });
    }
  };

  const hasPreviewable = conversation?.messages.some((m) => m.attachments?.length || m.content.includes('```'));

  return (
    <header className="flex h-14 shrink-0 items-center gap-1 border-b px-2 md:px-4">
      <button className={cx(iconButton, 'md:hidden')} aria-label="Open sidebar" onClick={() => useUiStore.getState().set({ drawerOpen: true })}>
        <Menu size={20} />
      </button>
      {!sidebarOpen && (
        <button
          className={cx(iconButton, 'hidden md:inline-flex')}
          aria-label="Show sidebar"
          title="Show sidebar (Ctrl/⌘ + /)"
          onClick={() => useUiStore.getState().set({ sidebarOpen: true })}
        >
          <PanelLeft size={18} />
        </button>
      )}
      <div className="min-w-0 flex-1">
        {title !== null ? (
          <input
            autoFocus
            aria-label="Conversation title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') setTitle(null);
            }}
            className="w-full rounded-btn border bg-surface px-2 py-1 font-semibold"
          />
        ) : (
          <button
            disabled={!conversation}
            title={conversation ? 'Rename' : undefined}
            onClick={() => setTitle(conversation?.title ?? '')}
            className="max-w-full truncate rounded-btn px-2 py-1 font-semibold enabled:hover:bg-muted disabled:cursor-default"
          >
            {conversation?.title ?? 'New chat'}
          </button>
        )}
      </div>

      <label className="relative shrink-0">
        <span className="sr-only">Model</span>
        <select
          value={model}
          onChange={(e) => useChatStore.getState().updateSettings({ model: e.target.value })}
          className="appearance-none rounded-btn border bg-surface py-1 pr-7 pl-2 text-sm"
        >
          {MODELS.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-subtle" />
      </label>

      {conversation && (
        <div className="relative">
          <button
            className={iconButton}
            aria-label="Export chat"
            title="Export"
            aria-expanded={menu}
            onClick={(e) => {
              e.stopPropagation();
              setMenu(!menu);
            }}
          >
            <Download size={18} />
          </button>
          {menu && (
            <div className="absolute top-full right-0 z-20 mt-1 w-44 rounded-card border bg-surface p-1 text-sm shadow-soft">
              {(['md', 'txt'] as const).map((format) => (
                <button
                  key={format}
                  className="block w-full rounded-btn px-3 py-1.5 text-left hover:bg-muted"
                  onClick={() => downloadConversation(conversation, format)}
                >
                  Export as .{format}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <button className={iconButton} aria-label="Toggle preview panel" title="Preview panel" disabled={!preview && !hasPreviewable} onClick={openLatest}>
        <PanelRight size={18} />
      </button>
    </header>
  );
}

function MessageList({ streamingId }: { streamingId?: string }) {
  const messages = useChatStore((s) => s.conversations.find((c) => c.id === s.activeId)?.messages);
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const [away, setAway] = useState(false);
  const lastUserId = [...(messages ?? [])].reverse().find((m) => m.role === 'user')?.id;

  const toBottom = () => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  // Pesan baru dari user selalu membawa tampilan ke bawah
  useLayoutEffect(() => {
    stick.current = true;
    toBottom();
  }, [lastUserId]);

  // Auto-scroll pintar: ikuti konten hanya jika user masih di bawah
  const hasMessages = Boolean(messages?.length);
  useEffect(() => {
    if (!content.current) return;
    const observer = new ResizeObserver(() => stick.current && toBottom());
    observer.observe(content.current);
    return () => observer.disconnect();
  }, [hasMessages]);

  return (
    <div className="relative min-h-0 flex-1">
      <div
        ref={scroller}
        data-testid="scroller"
        className="h-full overflow-y-auto"
        onScroll={(e) => {
          const el = e.currentTarget;
          const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
          stick.current = atBottom;
          setAway(!atBottom);
        }}
      >
        {messages?.length ? (
          <div ref={content} className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
            {messages.map((m, i) => (
              <MessageBubble
                key={m.id}
                message={m}
                streaming={m.id === streamingId}
                busy={Boolean(streamingId)}
                isLast={i === messages.length - 1}
              />
            ))}
          </div>
        ) : (
          <EmptyState />
        )}
      </div>
      {away && hasMessages && (
        <button
          aria-label="Scroll to bottom"
          onClick={() => {
            stick.current = true;
            toBottom();
          }}
          className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full border bg-surface p-2 shadow-soft"
        >
          <ArrowDown size={16} />
        </button>
      )}
    </div>
  );
}

function Skeleton() {
  return (
    <div role="status" aria-label="Loading history" className="mx-auto w-full max-w-3xl flex-1 animate-pulse space-y-6 px-4 py-8">
      <div className="ml-auto h-10 w-1/2 rounded-card bg-muted" />
      <div className="h-24 w-4/5 rounded-card bg-muted" />
      <div className="ml-auto h-10 w-1/3 rounded-card bg-muted" />
      <div className="h-32 w-3/4 rounded-card bg-muted" />
    </div>
  );
}
