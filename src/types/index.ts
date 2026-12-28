export type Attachment = {
  /** Kunci blob di IndexedDB */
  id: string;
  name: string;
  type: string;
  /** Object URL (blob:), dibuat ulang setiap halaman dimuat */
  url: string;
  size: number;
};

export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  attachments?: Attachment[];
  createdAt: number;
  /** Terisi jika "API" gagal */
  error?: string;
  /** Dihentikan user atau terputus karena halaman ditutup */
  stopped?: boolean;
};

export type Conversation = {
  id: string;
  title: string;
  messages: Message[];
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
};

export type Theme = 'light' | 'dark' | 'system';

export type Settings = {
  theme: Theme;
  model: string;
  temperature: number;
  systemPrompt: string;
};
