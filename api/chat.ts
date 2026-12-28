
declare const process: { env: Record<string, string | undefined> };

export async function POST(request: Request): Promise<Response> {
  const { MIAW_API_KEY, APP_PASSWORD } = process.env;
  if (!MIAW_API_KEY || !APP_PASSWORD) return new Response('Env belum diisi', { status: 500 });
  if (request.headers.get('x-app-password') !== encodeURIComponent(APP_PASSWORD)) {
    return new Response('Password salah', { status: 401 });
  }

  const { messages, temperature, system, model } = await request.json();
  return new Response('ada gambar: ' + JSON.stringify(messages).includes('image_url'));
  const upstream = await fetch('https://miawrouter.my.id/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${MIAW_API_KEY}` },
    signal: request.signal,
    body: JSON.stringify({
      model: !model || model.startsWith('Agent ') ? 'subq-savant-1.4-jailbreak' : model,
      temperature,
      stream: true,
      messages: system ? [{ role: 'system', content: system }, ...messages] : messages,
    }),
  });
  if (!upstream.ok || !upstream.body) {
    return new Response(`Miawrouter error ${upstream.status}`, { status: upstream.status || 502 });
  }
  const headers = { 'Content-Type': 'text/plain; charset=utf-8' };
  if (upstream.headers.get('content-type')?.includes('application/json')) {
    const data = await upstream.json();
    return new Response(data.choices?.[0]?.message?.content ?? '', { headers });
  }

  let buffer = '';
  const encoder = new TextEncoder();
  const toText = new TransformStream<string, Uint8Array>({
    transform(chunk, controller) {
      buffer += chunk;
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const data = line.startsWith('data:') ? line.slice(5).trim() : '';
        if (!data || data === '[DONE]') continue;
        const text = JSON.parse(data).choices?.[0]?.delta?.content;
        if (text) controller.enqueue(encoder.encode(text));
      }
    },
  });
  const decoder = new TextDecoderStream() as unknown as TransformStream<Uint8Array, string>;
  return new Response(upstream.body.pipeThrough(decoder).pipeThrough(toText), { headers });
}
