# Imbativeiss — Personal Agent Chat UI

React + Vite + TypeScript + Tailwind v4, dengan mock backend streaming.

## Cara menjalankan

Butuh Node.js 20 atau lebih baru.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + build produksi ke dist/
```

Coba di chat: "buatkan kode" (code block), "buat rencana" (tabel), `/error` (error state).

## Mengganti mock dengan API real

Cukup ubah `sendMessage` di `src/lib/chatApi.ts`. Kontraknya: kembalikan
`ReadableStream<Uint8Array>` berisi **teks polos** balasan, dan lempar `Error` jika gagal.

**API key tidak boleh ada di frontend.** Buat endpoint backend sendiri (mis. `/api/chat`)
yang memegang key, memanggil OpenAI / Anthropic / agent Anda, lalu meneruskan teksnya.

```ts
export async function sendMessage(messages: Message[], options: ChatOptions) {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: options.signal,
    body: JSON.stringify({
      model: options.model,          // petakan ke ID model provider di backend
      temperature: options.temperature,
      system: options.systemPrompt,
      messages: messages
        .filter((m) => !m.error && m.content)
        .map((m) => ({ role: m.role, content: m.content })),
    }),
  });
  if (!res.ok || !res.body) throw new Error(`Request failed (${res.status})`);
  return res.body;
}
```

- Jika backend mengirim SSE (format asli OpenAI/Anthropic), ubah dulu menjadi teks polos
  di backend, atau parse di sini dengan `TransformStream`.
- Attachment: `attachment.url` adalah `blob:` URL lokal. Ambil isinya dengan
  `await (await fetch(a.url)).blob()` lalu kirim lewat `FormData` atau base64.
- Saat development, arahkan `/api` ke backend lewat `server.proxy` di `vite.config.ts`.

## Penyimpanan

- Teks chat dan settings: `localStorage` (debounce 500 ms).
- Isi file: `IndexedDB` (localStorage terlalu kecil untuk file 10 MB).
- Data tersimpan per browser. Membuka app di dua tab sekaligus belum disinkronkan
  (tab yang menyimpan terakhir menang).

## Struktur

```
src/
  components/  Sidebar, ChatArea, MessageBubble, Composer, FilePreview, PreviewPanel,
               Markdown, CodeBlock, EmptyState, SettingsModal, Modal, Toast
  lib/         chatApi, storage, files, utils, clipboard
  store/       useChatStore, useUiStore, useToastStore
  types/       index
```

Warna diatur di `src/index.css` (variabel) dan dipetakan di `tailwind.config.js`.
Nama agent ada di `src/lib/utils.ts` (`AGENT_NAME`).
