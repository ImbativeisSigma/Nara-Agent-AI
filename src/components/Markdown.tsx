import { isValidElement, memo, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cx } from '../lib/utils';
import CodeBlock from './CodeBlock';

const components: Components = {
  // Blok kode: <pre><code class="language-x">. Inline code tetap <code> biasa.
  pre({ children }) {
    if (!isValidElement<{ className?: string; children?: ReactNode }>(children)) return <pre>{children}</pre>;
    const language = /language-(\S+)/.exec(children.props.className ?? '')?.[1] ?? '';
    return <CodeBlock language={language} code={String(children.props.children ?? '').replace(/\n$/, '')} />;
  },
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noreferrer noopener">
      {children}
    </a>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table>{children}</table>
    </div>
  ),
};

/** memo: hanya pesan yang sedang di-stream yang di-parse ulang */
export default memo(function Markdown({ text, streaming }: { text: string; streaming?: boolean }) {
  return (
    <div className={cx('prose-chat break-words', streaming && 'streaming')}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  );
});
