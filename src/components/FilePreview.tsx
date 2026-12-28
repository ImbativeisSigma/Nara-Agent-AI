import { FileText, X } from 'lucide-react';
import { formatSize } from '../lib/utils';
import { useUiStore } from '../store/useUiStore';
import type { Attachment } from '../types';

/** Thumbnail untuk gambar, chip nama untuk dokumen. Klik = buka di panel kanan. */
export default function FilePreview({ file, onRemove }: { file: Attachment; onRemove?: () => void }) {
  const open = () =>
    useUiStore.getState().set({
      preview: { kind: 'file', name: file.name, type: file.type, url: file.url, size: file.size },
    });
  const isImage = file.type.startsWith('image/') && file.url;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={open}
        title={`${file.name} (${formatSize(file.size)})`}
        className="flex items-center gap-2 overflow-hidden rounded-btn border bg-surface text-left text-sm hover:bg-muted"
      >
        {isImage ? (
          <img src={file.url} alt={file.name} className="size-16 object-cover" />
        ) : (
          <span className="flex items-center gap-2 px-3 py-2">
            <FileText size={18} className="text-accent" />
            <span>
              <span className="block max-w-40 truncate">{file.name}</span>
              <span className="block text-xs text-subtle">{formatSize(file.size)}</span>
            </span>
          </span>
        )}
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${file.name}`}
          className="absolute -top-2 -right-2 rounded-full border bg-surface p-0.5 text-subtle hover:text-danger"
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}
