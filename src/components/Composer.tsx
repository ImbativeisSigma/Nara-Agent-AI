import { ArrowUp, Paperclip, Square } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { ACCEPT } from '../lib/files';
import { AGENT_NAME, cx, iconButton } from '../lib/utils';
import { useChatStore } from '../store/useChatStore';
import { useUiStore } from '../store/useUiStore';
import FilePreview from './FilePreview';

export default function Composer() {
  const text = useUiStore((s) => s.draftText);
  const files = useUiStore((s) => s.draftFiles);
  const focusSignal = useUiStore((s) => s.focusSignal);
  const activeId = useChatStore((s) => s.activeId);
  const streaming = useChatStore((s) => Boolean(s.activeId && s.streaming[s.activeId]));
  const textarea = useRef<HTMLTextAreaElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const canSend = !streaming && (text.trim().length > 0 || files.length > 0);

  // Auto-focus: saat mount, New Chat, dan ganti percakapan (desktop saja)
  useEffect(() => {
    if (window.matchMedia('(min-width: 768px)').matches) textarea.current?.focus();
  }, [focusSignal, activeId]);

  // Tinggi textarea mengikuti isi
  useEffect(() => {
    const el = textarea.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [text]);

  const submit = () => {
    if (!canSend) return;
    useChatStore.getState().send(text, files);
    useUiStore.getState().set({ draftText: '', draftFiles: [] });
    textarea.current?.focus();
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="rounded-2xl border bg-surface p-2 shadow-soft focus-within:border-accent">
        {files.length > 0 && (
          <div className="flex flex-wrap gap-3 px-2 pt-2 pb-1">
            {files.map((f) => (
              <FilePreview key={f.id} file={f} onRemove={() => useUiStore.getState().removeFile(f.id)} />
            ))}
          </div>
        )}
        <textarea
          ref={textarea}
          rows={1}
          value={text}
          aria-label="Message"
          placeholder={`Message ${AGENT_NAME}…`}
          onChange={(e) => useUiStore.getState().set({ draftText: e.target.value })}
          onPaste={(e) => {
            const pasted = Array.from(e.clipboardData.files);
            if (pasted.length) {
              e.preventDefault();
              useUiStore.getState().addFiles(pasted);
            }
          }}
          onKeyDown={(e) => {
            // Enter = kirim, Shift+Enter = baris baru. isComposing: input IME
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          className="block w-full resize-none bg-transparent px-2 py-1.5 outline-none"
        />
        <div className="flex items-center justify-between">
          <input
            ref={input}
            type="file"
            multiple
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => {
              useUiStore.getState().addFiles(Array.from(e.target.files ?? []));
              e.target.value = '';
            }}
          />
          <button className={iconButton} aria-label="Attach files" title="Attach files" onClick={() => input.current?.click()}>
            <Paperclip size={18} />
          </button>
          {streaming ? (
            <button
              aria-label="Stop generating"
              title="Stop generating"
              onClick={() => activeId && useChatStore.getState().stop(activeId)}
              className="rounded-btn bg-ink p-2 text-bg"
            >
              <Square size={16} fill="currentColor" />
            </button>
          ) : (
            <button
              aria-label="Send message"
              onClick={submit}
              disabled={!canSend}
              className={cx('rounded-btn p-2', canSend ? 'bg-accent text-on-accent hover:bg-accent-hover' : 'bg-muted text-subtle')}
            >
              <ArrowUp size={16} />
            </button>
          )}
        </div>
      </div>
      <p className="mt-1.5 text-center text-xs text-subtle">Enter to send · Shift+Enter for a new line</p>
    </div>
  );
}
