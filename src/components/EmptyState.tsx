import { CalendarDays, Code, Lightbulb, PenLine } from 'lucide-react';
import { AGENT_NAME } from '../lib/utils';
import { useChatStore } from '../store/useChatStore';
import { useUiStore } from '../store/useUiStore';

const PROMPTS = [
  { icon: Code, title: 'Write code', prompt: 'Write a debounce function in TypeScript' },
  { icon: CalendarDays, title: 'Plan my week', prompt: 'Make a simple plan for my week' },
  { icon: PenLine, title: 'Draft a message', prompt: 'Draft a polite follow-up email to a client' },
  { icon: Lightbulb, title: 'Brainstorm', prompt: 'Brainstorm ideas for a weekend side project' },
];

export default function EmptyState() {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return (
    <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col justify-center px-4 py-10">
      <h2 className="text-3xl font-semibold tracking-tight">{greeting} 👋</h2>
      <p className="mt-2 text-subtle">I'm {AGENT_NAME}. What can I help you with?</p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {PROMPTS.map(({ icon: Icon, title, prompt }) => (
          <button
            key={title}
            onClick={() => {
              const { draftFiles, set } = useUiStore.getState();
              useChatStore.getState().send(prompt, draftFiles);
              set({ draftFiles: [], draftText: '' });
            }}
            className="rounded-card border bg-surface p-4 text-left shadow-soft transition-colors hover:border-accent"
          >
            <Icon size={18} className="text-accent" />
            <span className="mt-2 block font-medium">{title}</span>
            <span className="block text-sm text-subtle">{prompt}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
