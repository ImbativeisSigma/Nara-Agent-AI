import { Copy, PanelRight } from 'lucide-react';
import { PrismLight as Highlighter } from 'react-syntax-highlighter';
import bash from 'react-syntax-highlighter/dist/esm/languages/prism/bash';
import css from 'react-syntax-highlighter/dist/esm/languages/prism/css';
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript';
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json';
import jsx from 'react-syntax-highlighter/dist/esm/languages/prism/jsx';
import markup from 'react-syntax-highlighter/dist/esm/languages/prism/markup';
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python';
import sql from 'react-syntax-highlighter/dist/esm/languages/prism/sql';
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx';
import typescript from 'react-syntax-highlighter/dist/esm/languages/prism/typescript';
import { copyText } from '../lib/clipboard';
import { iconButton } from '../lib/utils';
import { useUiStore } from '../store/useUiStore';

// Hanya bahasa umum yang didaftarkan supaya bundle tetap kecil
const languages = { bash, css, javascript, json, jsx, markup, python, sql, tsx, typescript };
Object.entries(languages).forEach(([name, grammar]) => Highlighter.registerLanguage(name, grammar));

const ALIAS: Record<string, string> = { js: 'javascript', ts: 'typescript', sh: 'bash', html: 'markup', py: 'python' };

type Props = { language: string; code: string; inPanel?: boolean };

export default function CodeBlock({ language, code, inPanel }: Props) {
  return (
    <div className="overflow-hidden rounded-card border bg-surface">
      <div className="flex items-center justify-between border-b bg-muted py-1 pr-1 pl-3 text-xs text-subtle">
        <span>{language || 'text'}</span>
        <span className="flex">
          {!inPanel && (
            <button
              className={iconButton}
              aria-label="Open in panel"
              title="Open in panel"
              onClick={() => useUiStore.getState().set({ preview: { kind: 'code', language, code } })}
            >
              <PanelRight size={14} />
            </button>
          )}
          <button className={`${iconButton} gap-1`} onClick={() => void copyText(code)}>
            <Copy size={14} /> Copy code
          </button>
        </span>
      </div>
      <div className="code-body overflow-x-auto p-3 text-[13px] leading-relaxed">
        <Highlighter language={ALIAS[language] ?? language} useInlineStyles={false} PreTag="pre">
          {code}
        </Highlighter>
      </div>
    </div>
  );
}
