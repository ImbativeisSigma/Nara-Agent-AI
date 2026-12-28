import type { Conversation } from '../types';

export const AGENT_NAME = 'Nara';
export const MODELS = ['glm-5.3-flash', 'deepseek-v4.1-flash-1214', 'deepseek-v4.1-flash', 'deepseek-v4-1-flash-1214-uncensored', 'deepseek-v4-1-flash-1214-abliterated', 'glm-5-3-flash-uncensored', 'deepseek-v4-flash', 'gpt-6-luna', 'sensenova-6-9-flash', 'minimax-m3', 'minimax-m3-1-flash', 'muse-spark-1-3-contributor', 'gpt-6.3-astra', 'kimi-k2.8', 'mimo-v2.6-flash', 'subq-savant-1.4-jailbreak', 'beam-1m'];

export const uid = (): string =>
  // randomUUID hanya ada di secure context (https / localhost)
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export const cx = (...parts: (string | false | null | undefined)[]): string =>
  parts.filter(Boolean).join(' ');

export const iconButton =
  'inline-flex shrink-0 items-center justify-center rounded-btn p-1.5 text-subtle transition-colors hover:bg-muted hover:text-ink disabled:opacity-40';

export function makeTitle(text: string, fallback = 'New conversation'): string {
  const words = text.replace(/[#*`>_~]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return fallback.slice(0, 60);
  const title = words.slice(0, 6).join(' ').slice(0, 60);
  return words.length > 6 ? `${title}…` : title;
}

export const formatSize = (bytes: number): string =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(0)} KB`
      : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export const formatTime = (ts: number): string =>
  new Date(ts).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function groupConversations(list: Conversation[]): [string, Conversation[]][] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysAgo = (n: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() - n);
    return d.getTime();
  };
  const groups: Record<string, Conversation[]> = {
    Pinned: [],
    Today: [],
    Yesterday: [],
    'Previous 7 days': [],
    Older: [],
  };
  for (const c of [...list].sort((a, b) => b.updatedAt - a.updatedAt)) {
    const key = c.pinned
      ? 'Pinned'
      : c.updatedAt >= daysAgo(0)
        ? 'Today'
        : c.updatedAt >= daysAgo(1)
          ? 'Yesterday'
          : c.updatedAt >= daysAgo(7)
            ? 'Previous 7 days'
            : 'Older';
    groups[key].push(c);
  }
  return Object.entries(groups).filter(([, items]) => items.length > 0);
}

export function downloadConversation(c: Conversation, format: 'md' | 'txt'): void {
  const body = c.messages
    .map((m) => {
      const who = m.role === 'user' ? 'You' : AGENT_NAME;
      const head = format === 'md' ? `## ${who}` : `[${who}]`;
      const files = m.attachments?.map((a) => `- attachment: ${a.name}`).join('\n');
      return [head, `${formatTime(m.createdAt)}`, files, m.content].filter(Boolean).join('\n\n');
    })
    .join('\n\n');
  const title = format === 'md' ? `# ${c.title}` : c.title;
  const url = URL.createObjectURL(new Blob([`${title}\n\n${body}\n`], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${c.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'chat'}.${format}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
