import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { iconButton } from '../lib/utils';
import { useUiStore } from '../store/useUiStore';

type Props = { title: string; onClose: () => void; children: ReactNode };

export default function Modal({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  // Fokus masuk ke dialog, dijebak di dalamnya, lalu dikembalikan saat ditutup
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      const node = ref.current;
      if (!node) return;
      // Hanya dialog paling atas yang bereaksi
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      if (dialogs[dialogs.length - 1] !== node) return;
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const items = node.querySelectorAll<HTMLElement>('button, input, textarea, select, a[href]');
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === node)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.15 }}
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-card border bg-surface p-5 shadow-soft outline-none"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className={iconButton} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

export function ConfirmDialog() {
  const confirm = useUiStore((s) => s.confirm);
  if (!confirm) return null;
  const close = () => useUiStore.getState().set({ confirm: null });
  return (
    <Modal title={confirm.title} onClose={close}>
      <p className="text-subtle">{confirm.body}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button className="rounded-btn border px-3 py-1.5 hover:bg-muted" onClick={close}>
          Cancel
        </button>
        <button
          className="rounded-btn bg-danger px-3 py-1.5 font-medium text-bg hover:opacity-90"
          onClick={() => {
            confirm.onConfirm();
            close();
          }}
        >
          {confirm.action}
        </button>
      </div>
    </Modal>
  );
}
