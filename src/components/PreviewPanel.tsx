import { Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatSize, iconButton } from '../lib/utils';
import { useUiStore, type Preview } from '../store/useUiStore';
import CodeBlock from './CodeBlock';
import Markdown from './Markdown';

export default function PreviewPanel() {
  const preview = useUiStore((s) => s.preview);
  if (!preview) return null;
  return (
    <aside
      aria-label="Preview"
      className="fixed inset-0 z-30 flex flex-col border-l bg-bg md:static md:w-[360px] md:shrink-0 lg:w-[440px]"
    >
      <div className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
        <h2 className="min-w-0 flex-1 truncate font-semibold">
          {preview.kind === 'file' ? preview.name : `Code · ${preview.language || 'text'}`}
        </h2>
        {preview.kind === 'file' && preview.url && (
          <a className={iconButton} href={preview.url} download={preview.name} aria-label="Download">
            <Download size={18} />
          </a>
        )}
        <button className={iconButton} aria-label="Close preview" onClick={() => useUiStore.getState().set({ preview: null })}>
          <X size={18} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        {preview.kind === 'code' ? (
          <CodeBlock language={preview.language} code={preview.code} inPanel />
        ) : (
          <FileContent key={preview.url} file={preview} />
        )}
      </div>
    </aside>
  );
}

function FileContent({ file }: { file: Extract<Preview, { kind: 'file' }> }) {
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState(!file.url);
  const isText = file.type.startsWith('text/');

  useEffect(() => {
    if (!isText || !file.url) return;
    let alive = true;
    fetch(file.url)
      .then((r) => r.text())
      .then((t) => alive && setText(t.slice(0, 100_000)))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [file.url, isText]);

  if (failed) return <p className="text-subtle">This file is no longer available in this browser.</p>;
  if (file.type.startsWith('image/')) return <img src={file.url} alt={file.name} className="max-w-full rounded-card" />;
  if (file.type === 'application/pdf') return <iframe src={file.url} title={file.name} className="h-full w-full rounded-card border" />;
  if (file.type.startsWith('text/markdown')) return <Markdown text={text ?? 'Loading…'} />;
  if (isText) return <pre className="text-sm break-words whitespace-pre-wrap">{text ?? 'Loading…'}</pre>;
  return (
    <p className="text-subtle">
      No preview for this file type ({formatSize(file.size)}). Use the download button to open it.
    </p>
  );
}
