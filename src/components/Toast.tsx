import { AnimatePresence, motion } from 'framer-motion';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { useToastStore } from '../store/useToastStore';

const ICON = {
  success: <CircleCheck size={16} className="text-success" />,
  error: <CircleAlert size={16} className="text-danger" />,
  info: <Info size={16} className="text-accent" />,
};

export default function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-3"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="pointer-events-auto flex max-w-sm items-center gap-2 rounded-card border bg-surface px-3 py-2 text-sm shadow-soft"
          >
            {ICON[t.kind]}
            <span className="min-w-0 break-words">{t.text}</span>
            {t.action && (
              <button
                className="font-semibold text-accent"
                onClick={() => {
                  t.action?.run();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-subtle">
              <X size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

