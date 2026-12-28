import { PanelLeftClose, Pencil, Pin, PinOff, Plus, Search, Settings, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AGENT_NAME, cx, groupConversations, iconButton } from '../lib/utils';
import { useChatStore } from '../store/useChatStore';
import { useUiStore } from '../store/useUiStore';
import type { Conversation } from '../types';

export default function Sidebar() {
  const { sidebarOpen, drawerOpen } = useUiStore();
  const conversations = useChatStore((s) => s.conversations);
  const hydrated = useChatStore((s) => s.hydrated);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const filtered = q
    ? conversations.filter(
        (c) => c.title.toLowerCase().includes(q) || c.messages.some((m) => m.content.toLowerCase().includes(q)),
      )
    : conversations;
  const closeDrawer = () => useUiStore.getState().set({ drawerOpen: false });

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeDrawer();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  return (
    <>
      {drawerOpen && <div className="fixed inset-0 z-30 bg-overlay md:hidden" onClick={closeDrawer} />}
      {/* < 768px: drawer. >= 768px: kolom yang bisa dilipat */}
      <aside
        aria-label="Sidebar"
        className={cx(
          'fixed inset-y-0 left-0 z-40 flex w-[260px] shrink-0 flex-col border-r bg-bg transition-transform duration-200 md:static md:visible md:translate-x-0',
          drawerOpen ? 'translate-x-0' : 'invisible -translate-x-full',
          !sidebarOpen && 'md:hidden',
        )}
      >
        <div className="flex items-center gap-2 p-3">
          <span className="flex size-8 items-center justify-center rounded-btn bg-accent text-on-accent">
            <Sparkles size={17} />
          </span>
          <h1 className="flex-1 text-lg font-semibold">{AGENT_NAME}</h1>
          <button
            className={cx(iconButton, 'hidden md:inline-flex')}
            aria-label="Hide sidebar"
            title="Hide sidebar (Ctrl/⌘ + /)"
            onClick={() => useUiStore.getState().set({ sidebarOpen: false })}
          >
            <PanelLeftClose size={18} />
          </button>
        </div>
        <div className="space-y-2 px-3">
          <button
            disabled={!hydrated}
            onClick={() => useChatStore.getState().newChat()}
            title="New chat (Ctrl/⌘ + K)"
            className="flex w-full items-center justify-center gap-2 rounded-btn bg-accent py-2 font-semibold text-on-accent transition-colors hover:bg-accent-hover"
          >
            <Plus size={17} /> New Chat
          </button>
          <label className="flex items-center gap-2 rounded-btn border bg-surface px-2.5 py-1.5 focus-within:border-accent">
            <Search size={15} className="text-subtle" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search chats"
              aria-label="Search chats"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
        </div>

        <nav className="mt-2 min-h-0 flex-1 overflow-y-auto px-2 pb-2">
          {!hydrated ? (
            <div className="animate-pulse space-y-2 p-1">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-7 rounded-btn bg-muted" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <p className="px-2 py-4 text-sm text-subtle">{q ? 'No matching chats.' : 'No conversations yet.'}</p>
          ) : (
            groupConversations(filtered).map(([label, items]) => (
              <section key={label} className="mt-3">
                <h2 className="px-2 pb-1 text-xs font-semibold text-subtle">{label}</h2>
                <ul>
                  {items.map((c) => (
                    <Row key={c.id} conversation={c} />
                  ))}
                </ul>
              </section>
            ))
          )}
        </nav>

        <div className="flex items-center gap-2 border-t p-3">
          <span className="flex size-8 items-center justify-center rounded-full bg-muted text-sm font-semibold">U</span>
          <span className="flex-1 text-sm font-medium">You</span>
          <button
            className={iconButton}
            disabled={!hydrated}
            aria-label="Settings"
            onClick={() => useUiStore.getState().set({ settingsOpen: true, drawerOpen: false })}
          >
            <Settings size={18} />
          </button>
        </div>
      </aside>
    </>
  );
}

function Row({ conversation: c }: { conversation: Conversation }) {
  const active = useChatStore((s) => s.activeId === c.id);
  const [name, setName] = useState<string | null>(null);

  const commit = () => {
    if (name !== null) useChatStore.getState().rename(c.id, name);
    setName(null);
  };

  if (name !== null) {
    return (
      <li>
        <input
          autoFocus
          aria-label="Rename conversation"
          value={name}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setName(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') {
              e.stopPropagation();
              setName(null);
            }
          }}
          className="w-full rounded-btn border bg-surface px-2 py-1.5 text-sm"
        />
      </li>
    );
  }

  return (
    <li className={cx('group flex items-center rounded-btn hover:bg-muted', active && 'bg-muted')}>
      <button
        onClick={() => useChatStore.getState().select(c.id)}
        aria-current={active ? 'page' : undefined}
        className="min-w-0 flex-1 truncate px-2 py-1.5 text-left text-sm"
      >
        {c.title}
      </button>
      {/* Layar sentuh: tampil pada item aktif. Mouse: tampil saat hover/fokus */}
      <span
        className={cx(
          'shrink-0 group-focus-within:flex group-hover:flex',
          active ? 'flex [@media(hover:hover)]:hidden' : 'hidden',
        )}
      >
        <button
          className={iconButton}
          aria-label={c.pinned ? 'Unpin' : 'Pin'}
          title={c.pinned ? 'Unpin' : 'Pin'}
          onClick={() => useChatStore.getState().togglePin(c.id)}
        >
          {c.pinned ? <PinOff size={14} /> : <Pin size={14} />}
        </button>
        <button className={iconButton} aria-label="Rename" title="Rename" onClick={() => setName(c.title)}>
          <Pencil size={14} />
        </button>
        <button
          className={iconButton}
          aria-label="Delete"
          title="Delete"
          onClick={() =>
            useUiStore.getState().set({
              confirm: {
                title: 'Delete conversation?',
                body: `"${c.title}" will be permanently deleted.`,
                action: 'Delete',
                onConfirm: () => useChatStore.getState().remove(c.id),
              },
            })
          }
        >
          <Trash2 size={14} />
        </button>
      </span>
    </li>
  );
}
