import type { ReactNode, ReactElement } from 'react';
import type { HighlightTextProps } from './types.js';
import './highlight-text.css';

function literalQuery(terms: readonly string[]): RegExp {
  const escaped = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'));
  return new RegExp(escaped.join('|'), 'giu');
}

/** Mark non-overlapping literal matches without interpreting user input as markup. */
export function HighlightText({ text, query, ...props }: HighlightTextProps): ReactElement {
  const terms = (typeof query === 'string' ? [query] : query).filter(Boolean);
  if (!terms.length) {
    return <span {...props}>{text}</span>;
  }

  const parts: ReactNode[] = [];
  let end = 0;
  for (const match of text.matchAll(literalQuery(terms))) {
    const start = match.index;
    parts.push(
      text.slice(end, start),
      <mark className="unica-highlight-text-match" key={start}>
        {match[0]}
      </mark>,
    );
    end = start + match[0].length;
  }
  parts.push(text.slice(end));

  return <span {...props}>{parts}</span>;
}
