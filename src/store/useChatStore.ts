import { create } from 'zustand';
import { sendMessage } from '../lib/chatApi';
import type { DraftFile } from '../lib/files';
import * as storage from '../lib/storage';
import { MODELS, makeTitle, uid } from '../lib/utils';
import type { Attachment, Conversation, Message, Settings } from '../types';
import { toast } from './useToastStore';
import { useUiStore } from './useUiStore';

const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  model: MODELS[0],
  temperature: 0.7,
  systemPrompt: 'You are a helpful personal assistant.',
};

/** Satu AbortController per percakapan yang sedang streaming */
const controllers = new Map<string, AbortController>();

type ChatState = {
  hydrated: boolean;
  conversations: Conversation[];
  activeId: string | null; // null = chat baru yang belum disimpan
  settings: Settings;
  /** conversationId -> messageId yang sedang di-stream */
  streaming: Record<string, string>;
  hydrate: () => Promise<void>;
  newChat: () => void;
  select: (id: string) => void;
  send: (text: string, files?: DraftFile[]) => void;
  stop: (conversationId: string) => void;
  regenerate: (messageId: string) => void;
  editAndResend: (messageId: string, content: string) => void;
  deleteMessage: (messageId: string) => void;
  rename: (id: string, title: string) => void;
  togglePin: (id: string) => void;
  remove: (id: string) => void;
  clearAll: () => void;
  updateSettings: (patch: Partial<Settings>) => void;
};

export const useChatStore = create<ChatState>((set, get) => {
  const patchConversation = (id: string, fn: (c: Conversation) => Conversation) =>
    set((s) => ({ conversations: s.conversations.map((c) => (c.id === id ? fn(c) : c)) }));

  const patchMessage = (cid: string, mid: string, fn: (m: Message) => Message) =>
    patchConversation(cid, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === mid ? fn(m) : m)) }));

  const current = () => get().conversations.find((c) => c.id === get().activeId);

  /** Alur streaming: tambah bubble kosong -> baca stream -> tempel per potongan */
  async function reply(cid: string): Promise<void> {
    const history = get().conversations.find((c) => c.id === cid)?.messages;
    if (!history) return;
    const mid = uid();
    const controller = new AbortController();
    controllers.set(cid, controller);
    set((s) => ({ streaming: { ...s.streaming, [cid]: mid } }));
    patchConversation(cid, (c) => ({
      ...c,
      updatedAt: Date.now(),
      messages: [...c.messages, { id: mid, role: 'assistant', content: '', createdAt: Date.now() }],
    }));

    try {
      const { model, temperature, systemPrompt } = get().settings;
      const stream = await sendMessage(history, { model, temperature, systemPrompt, signal: controller.signal });
      const reader = stream.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (controller.signal.aborted) {
          await reader.cancel();
          throw new DOMException('Aborted', 'AbortError');
        }
        const text = done ? decoder.decode() : decoder.decode(value, { stream: true });
        if (text) patchMessage(cid, mid, (m) => ({ ...m, content: m.content + text }));
        if (done) break;
      }
    } catch (error) {
      if (controller.signal.aborted) {
        patchMessage(cid, mid, (m) => ({ ...m, stopped: true }));
      } else {
        const message = error instanceof Error ? error.message : 'Unknown error';
        patchMessage(cid, mid, (m) => ({ ...m, error: message }));
        toast('error', 'Failed to get a response');
      }
    } finally {
      // Jangan hapus status milik stream yang lebih baru
      if (controllers.get(cid) === controller) {
        controllers.delete(cid);
        set((s) => {
          const streaming = { ...s.streaming };
          delete streaming[cid];
          return { streaming };
        });
      }
    }
  }

  function abort(cid: string) {
    controllers.get(cid)?.abort();
    controllers.delete(cid);
    set((s) => {
      const streaming = { ...s.streaming };
      const mid = streaming[cid];
      delete streaming[cid];
      return {
        streaming,
        conversations: s.conversations.map((c) =>
          c.id === cid
            ? { ...c, messages: c.messages.map((m) => (m.id === mid ? { ...m, stopped: true } : m)) }
            : c,
        ),
      };
    });
  }

  return {
    hydrated: false,
    conversations: [],
    activeId: null,
    settings: DEFAULT_SETTINGS,
    streaming: {},

    hydrate: async () => {
      try {
        const data = await storage.load();
        if (data) {
          set({
            conversations: data.conversations,
            activeId: data.activeId,
            settings: { ...DEFAULT_SETTINGS, ...data.settings },
          });
        }
      } catch {
        try {
          storage.backupCorrupted();
        } catch {
          /* storage tidak tersedia */
        }
        toast('error', 'Could not load saved chats');
      }
      set({ hydrated: true });
    },

    newChat: () => {
      set({ activeId: null });
      const ui = useUiStore.getState();
      ui.resetDraft();
      ui.set({ drawerOpen: false, focusSignal: ui.focusSignal + 1 });
    },

    select: (id) => {
      if (id !== get().activeId) useUiStore.getState().resetDraft();
      set({ activeId: id });
      useUiStore.getState().set({ drawerOpen: false });
    },

    send: (text, files = []) => {
      const content = text.trim();
      if (!content && files.length === 0) return;
      let cid = current()?.id;
      if (cid && get().streaming[cid]) return;

      const attachments: Attachment[] = files.map(({ blob, ...meta }) => {
        storage.saveBlob(meta.id, blob).catch(() => toast('error', `${meta.name} will be lost after refresh`));
        return meta;
      });
      const message: Message = {
        id: uid(),
        role: 'user',
        content,
        createdAt: Date.now(),
        ...(attachments.length ? { attachments } : {}),
      };

      if (!cid) {
        cid = uid();
        const conversation: Conversation = {
          id: cid,
          title: makeTitle(content, attachments[0]?.name),
          messages: [message],
          pinned: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        set((s) => ({ conversations: [conversation, ...s.conversations], activeId: cid }));
      } else {
        patchConversation(cid, (c) => ({ ...c, updatedAt: Date.now(), messages: [...c.messages, message] }));
      }
      void reply(cid);
    },

    stop: abort,

    regenerate: (mid) => {
      const c = current();
      if (!c || get().streaming[c.id]) return;
      const index = c.messages.findIndex((m) => m.id === mid);
      if (index < 0) return;
      patchConversation(c.id, (x) => ({ ...x, messages: x.messages.slice(0, index) }));
      void reply(c.id);
    },

    editAndResend: (mid, content) => {
      const c = current();
      if (!c) return;
      const index = c.messages.findIndex((m) => m.id === mid);
      if (index < 0) return;
      if (get().streaming[c.id]) abort(c.id);
      patchConversation(c.id, (x) => ({
        ...x,
        messages: [...x.messages.slice(0, index), { ...x.messages[index], content: content.trim() }],
      }));
      void reply(c.id);
    },

    deleteMessage: (mid) => {
      const c = current();
      if (!c) return;
      const index = c.messages.findIndex((m) => m.id === mid);
      if (index < 0) return;
      if (get().streaming[c.id]) abort(c.id);
      const removed = get().conversations.find((x) => x.id === c.id)!.messages[index];
      patchConversation(c.id, (x) => ({ ...x, messages: x.messages.filter((m) => m.id !== mid) }));
      toast('info', 'Message deleted', {
        label: 'Undo',
        run: () =>
          patchConversation(c.id, (x) => {
            if (x.messages.some((m) => m.id === mid)) return x;
            const messages = [...x.messages];
            messages.splice(index, 0, removed);
            return { ...x, messages };
          }),
      });
    },

    rename: (id, title) => {
      if (title.trim()) patchConversation(id, (c) => ({ ...c, title: title.trim() }));
    },

    togglePin: (id) => patchConversation(id, (c) => ({ ...c, pinned: !c.pinned })),

    remove: (id) => {
      abort(id);
      if (get().activeId === id) useUiStore.getState().resetDraft();
      set((s) => ({
        conversations: s.conversations.filter((c) => c.id !== id),
        activeId: s.activeId === id ? null : s.activeId,
      }));
    },

    clearAll: () => {
      [...controllers.keys()].forEach(abort);
      useUiStore.getState().resetDraft();
      set({ conversations: [], activeId: null });
    },

    updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
  };
});

/**
 * Auto-save dengan debounce 500 ms. `maxWait` 2 detik memastikan tetap tersimpan
 * walau state berubah terus selama streaming. Flush saat halaman ditutup.
 */
export function startAutoSave(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let dirtySince = 0;
  let failed = false;

  const flush = () => {
    clearTimeout(timer);
    if (!dirtySince) return;
    dirtySince = 0;
    const { conversations, activeId, settings } = useChatStore.getState();
    try {
      storage.save({ conversations, activeId, settings });
      failed = false;
    } catch {
      if (!failed) toast('error', 'Storage is full. Recent changes are not saved.');
      failed = true;
    }
  };

  const unsubscribe = useChatStore.subscribe((s) => {
    if (!s.hydrated) return;
    dirtySince ||= Date.now();
    clearTimeout(timer);
    timer = setTimeout(flush, Math.max(0, Math.min(500, dirtySince + 2000 - Date.now())));
  });
  window.addEventListener('pagehide', flush);

  return () => {
    flush();
    unsubscribe();
    window.removeEventListener('pagehide', flush);
  };
}
