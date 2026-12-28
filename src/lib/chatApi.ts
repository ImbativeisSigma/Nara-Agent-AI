
import type { Message } from '../types';

export type ChatOptions = {
  model: string;
  temperature: number;
  systemPrompt: string;
  signal?: AbortSignal;
};

export async function sendMessage(messages: Message[], options: ChatOptions): Promise<ReadableStream<Uint8Array>> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-app-password': encodeURIComponent(localStorage.getItem('app-password') ?? ''),
    },
    signal: options.signal,
    body: JSON.stringify({
      model: options.model,
      temperature: options.temperature,
      system: options.systemPrompt,
      messages: messages.filter((m) => !m.error && m.content).map((m) => ({ role: m.role, content: m.content })),
    }),
  });
  if (res.status === 401) {
    const password = window.prompt('Masukkan password aplikasi');
    if (password) localStorage.setItem('app-password', password);
    throw new Error('Password diperlukan. Isi lalu tekan Retry.');
  }
  if (!res.ok || !res.body) throw new Error(`Request gagal (${res.status})`);
  return res.body;
}
