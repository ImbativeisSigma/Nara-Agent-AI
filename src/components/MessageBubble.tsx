import { motion } from 'framer-motion';
import { CircleAlert, Copy, Pencil, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { memo, useState } from 'react';
import { copyText } from '../lib/clipboard';
import { cx, formatTime, iconButton } from '../lib/utils';
import { useChatStore } from '../store/useChatStore';
import { useUiStore } from '../store/useUiStore';
import type { Message } from '../types';
import FilePreview from './FilePreview';
import Markdown from './Markdown';

type Props = { message: Message; streaming: boolean; busy: boolean; isLast: boolean };

export default memo(function MessageBubble({ message, streaming, busy, isLast }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const isUser = message.role === 'user';

  /** Regenerate / edit di tengah percakapan membuang pesan sesudahnya */
  const guard = (run: () => void) => {
    if (isLast) return run();
    useUiStore.getState().set({
      confirm: {
        title: 'Replace later messages?',
        body: 'Everything after this point will be removed.',
        action: 'Continue',
        onConfirm: run,
      },
    });
  };

  const submitEdit = () => {
    if (draft === null || (!draft.trim() && !message.attachments?.length)) return;
    // Pesan terakhir user, atau yang hanya diikuti balasannya, tidak perlu konfirmasi
    const list = useChatStore.getState().conversations.find((c) => c.messages.some((m) => m.id === message.id));
    const after = list ? list.messages.length - 1 - list.messages.findIndex((m) => m.id === message.id) : 0;
    const run = () => {
      useChatStore.getState().editAndResend(message.id, draft);
      setDraft(null);
    };
    if (after <= 1) return run();
    useUiStore.getState().set({
      confirm: {
        title: 'Replace later messages?',
        body: 'Everything after this message will be removed.',
        action: 'Continue',
        onConfirm: run,
      },
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      data-role={message.role}
      className={cx('group flex flex-col gap-1', isUser ? 'items-end' : 'items-start')}
    >
      {message.attachments && (
        <div className="flex flex-wrap justify-end gap-2">
          {message.attachments.map((a) => (
            <FilePreview key={a.id} file={a} />
          ))}
        </div>
      )}

      {draft !== null ? (
        <div className="w-full rounded-card border bg-surface p-3">
          <textarea
            autoFocus
            aria-label="Edit message"
            value={draft}
            rows={Math.min(8, draft.split('\n').length + 1)}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setDraft(null);
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submitEdit();
              }
            }}
            className="w-full resize-none bg-transparent outline-none"
          />
          <div className="flex justify-end gap-2 text-sm">
            <button className="rounded-btn border px-3 py-1 hover:bg-muted" onClick={() => setDraft(null)}>
              Cancel
            </button>
            <button className="rounded-btn bg-accent px-3 py-1 font-medium text-on-accent hover:bg-accent-hover" onClick={submitEdit}>
              Send
            </button>
          </div>
        </div>
      ) : isUser ? (
        message.content && (
          <div className="max-w-[85%] rounded-card bg-muted px-4 py-2.5 break-words whitespace-pre-wrap">
            {message.content}
          </div>
        )
      ) : (
        <div className="flex w-full gap-3">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-btn bg-accent text-on-accent">
            <Sparkles size={15} />
          </span>
          <div className="min-w-0 flex-1">
            {streaming && !message.content ? (
              <div role="status" aria-label="Agent is typing" className="flex gap-1 py-2.5">
                {[0, 150, 300].map((delay) => (
                  <span key={delay} className="typing-dot size-1.5 rounded-full bg-subtle" style={{ animationDelay: `${delay}ms` }} />
                ))}
              </div>
            ) : (
              <Markdown text={message.content} streaming={streaming} />
            )}
            {message.stopped && <p className="mt-1 text-sm text-subtle italic">Generation stopped.</p>}
            {message.error && (
              <div role="alert" className="mt-1 flex flex-wrap items-center gap-2 rounded-card border border-danger px-3 py-2 text-sm">
                <CircleAlert size={16} className="text-danger" />
                <span className="flex-1">{message.error}</span>
                <button
                  disabled={busy}
                  className="rounded-btn border px-2 py-1 font-medium hover:bg-muted"
                  onClick={() => guard(() => useChatStore.getState().regenerate(message.id))}
                >
                  Retry
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {draft === null && !streaming && (
        // Di layar sentuh selalu terlihat; dengan mouse muncul saat hover/fokus
        <div
          className={cx(
            'flex items-center gap-0.5 transition-opacity focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0',
            !isUser && 'pl-10',
          )}
        >
          <button className={iconButton} aria-label="Copy message" title="Copy" onClick={() => void copyText(message.content)}>
            <Copy size={14} />
          </button>
          {isUser ? (
            <button className={iconButton} aria-label="Edit message" title="Edit" disabled={busy} onClick={() => setDraft(message.content)}>
              <Pencil size={14} />
            </button>
          ) : (
            <button
              className={iconButton}
              aria-label="Regenerate response"
              title="Regenerate"
              disabled={busy}
              onClick={() => guard(() => useChatStore.getState().regenerate(message.id))}
            >
              <RefreshCw size={14} />
            </button>
          )}
          <button
            className={iconButton}
            aria-label="Delete message"
            title="Delete"
            disabled={busy}
            onClick={() => useChatStore.getState().deleteMessage(message.id)}
          >
            <Trash2 size={14} />
          </button>
          <time className="ml-2 text-xs text-subtle" dateTime={new Date(message.createdAt).toISOString()}>
            {formatTime(message.createdAt)}
          </time>
        </div>
      )}
    </motion.div>
  );
});
