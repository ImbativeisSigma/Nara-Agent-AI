import { create } from 'zustand';
import type { DraftFile } from '../lib/files';
import { prepareFiles } from '../lib/files';
import { toast } from './useToastStore';

export type Preview =
  | { kind: 'file'; name: string; type: string; url: string; size: number }
  | { kind: 'code'; language: string; code: string };

export type Confirm = { title: string; body: string; action: string; onConfirm: () => void };

type UiState = {
  sidebarOpen: boolean; // desktop
  drawerOpen: boolean; // mobile
  settingsOpen: boolean;
  preview: Preview | null;
  confirm: Confirm | null;
  draftText: string;
  draftFiles: DraftFile[];
  focusSignal: number;
  set: (patch: Partial<Omit<UiState, 'set'>>) => void;
  addFiles: (files: File[]) => void;
  removeFile: (id: string) => void;
  resetDraft: () => void;
};

export const useUiStore = create<UiState>((set, get) => ({
  sidebarOpen: true,
  drawerOpen: false,
  settingsOpen: false,
  preview: null,
  confirm: null,
  draftText: '',
  draftFiles: [],
  focusSignal: 0,
  set: (patch) => set(patch),
  addFiles: (files) => {
    const { accepted, errors } = prepareFiles(files, get().draftFiles.length);
    errors.forEach((e) => toast('error', e));
    set({ draftFiles: [...get().draftFiles, ...accepted] });
  },
  removeFile: (id) => {
    const file = get().draftFiles.find((f) => f.id === id);
    if (file) URL.revokeObjectURL(file.url);
    set((s) => ({
      draftFiles: s.draftFiles.filter((f) => f.id !== id),
      preview: s.preview?.kind === 'file' && s.preview.url === file?.url ? null : s.preview,
    }));
  },
  resetDraft: () => {
    get().draftFiles.forEach((f) => URL.revokeObjectURL(f.url));
    set({ draftText: '', draftFiles: [], preview: null });
  },
}));
