
import type { Message } from '../types';

export type ChatOptions = {
  model: string;
  temperature: number;
  systemPrompt: string;
  signal?: AbortSignal;
};

/** Perkecil gambar (maks 1280px) supaya muat di batas request Vercel */
async function toDataUrl(url: string): Promise<string> {
  const img = await createImageBitmap(await (await fetch(url)).blob());
  const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8);
}

export async function sendMessage(messages: Message[], options: ChatOptions): Promise<ReadableStream<Uint8Array>> {
  const history = messages.filter((m) => !m.error && (m.content || m.attachments));
  const lastUser = [...history].reverse().find((m) => m.role === 'user');

  const payload = await Promise.all(
    history.map(async (m) => {
      // Gambar hanya dikirim untuk pesan user terakhir
      const images = m === lastUser ? (m.attachments ?? []).filter((a) => a.type.startsWith('image/') && a.url) : [];
      if (!images.length) return { role: m.role, content: m.content || '(lampiran)' };
      return {
        role: m.role,
        content: [
          { type: 'text', text: m.content || 'Jelaskan gambar ini.' },
          ...(await Promise.all(images.map(async (a) => ({ type: 'image_url', image_url: { url: await toDataUrl(a.url) } })))),
        ],
      };
    }),
  );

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
      messages: payload,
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
