import { create } from 'zustand';
import { uid } from '../lib/utils';

export type Toast = {
  id: string;
  kind: 'success' | 'error' | 'info';
  text: string;
  action?: { label: string; run: () => void };
};

type ToastState = { toasts: Toast[]; dismiss: (id: string) => void };

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export function toast(kind: Toast['kind'], text: string, action?: Toast['action']): void {
  const id = uid();
  useToastStore.setState((s) => ({ toasts: [...s.toasts.slice(-3), { id, kind, text, action }] }));
  setTimeout(() => useToastStore.getState().dismiss(id), action || kind === 'error' ? 6000 : 2500);
}
