import { Monitor, Moon, Sun, Trash2 } from 'lucide-react';
import { MODELS, cx } from '../lib/utils';
import { useChatStore } from '../store/useChatStore';
import { toast } from '../store/useToastStore';
import { useUiStore } from '../store/useUiStore';
import Modal from './Modal';

const THEMES = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
] as const;

export default function SettingsModal() {
  const open = useUiStore((s) => s.settingsOpen);
  const settings = useChatStore((s) => s.settings);
  const count = useChatStore((s) => s.conversations.length);
  if (!open) return null;
  const update = useChatStore.getState().updateSettings;
  const field = 'mt-1 w-full rounded-btn border bg-bg px-2.5 py-1.5';

  return (
    <Modal title="Settings" onClose={() => useUiStore.getState().set({ settingsOpen: false })}>
      <div className="space-y-5 text-sm">
        <fieldset>
          <legend className="mb-1 font-medium">Theme</legend>
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                aria-pressed={settings.theme === value}
                onClick={() => update({ theme: value })}
                className={cx(
                  'flex items-center justify-center gap-1.5 rounded-btn border py-2',
                  settings.theme === value ? 'border-accent bg-muted font-semibold' : 'hover:bg-muted',
                )}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="block font-medium">
          Model
          <select className={field} value={settings.model} onChange={(e) => update({ model: e.target.value })}>
            {MODELS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label className="block font-medium">
          Temperature: {settings.temperature.toFixed(1)}
          <input
            type="range"
            min={0}
            max={1}
            step={0.1}
            value={settings.temperature}
            onChange={(e) => update({ temperature: Number(e.target.value) })}
            className="mt-1 w-full accent-accent"
          />
        </label>
        <label className="block font-medium">
          System prompt
          <textarea
            rows={4}
            value={settings.systemPrompt}
            onChange={(e) => update({ systemPrompt: e.target.value })}
            className={cx(field, 'resize-y font-normal')}
          />
        </label>
        <button
          disabled={count === 0}
          onClick={() =>
            useUiStore.getState().set({
              confirm: {
                title: 'Clear all conversations?',
                body: `${count} conversation(s) will be permanently deleted.`,
                action: 'Clear all',
                onConfirm: () => {
                  useChatStore.getState().clearAll();
                  toast('success', 'All conversations cleared');
                },
              },
            })
          }
          className="flex items-center gap-2 rounded-btn border border-danger px-3 py-1.5 text-danger disabled:opacity-40"
        >
          <Trash2 size={15} /> Clear all conversations
        </button>
      </div>
    </Modal>
  );
}
