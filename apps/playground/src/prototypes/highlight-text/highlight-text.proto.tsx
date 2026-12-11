import type { ComponentPropsWithoutRef, ReactElement, ReactNode } from 'react';
import { literalQuery } from './literal-query.js';
import './highlight-text.css';

interface HighlightTextProps extends Omit<
  ComponentPropsWithoutRef<'span'>,
  'children' | 'dangerouslySetInnerHTML' | 'tabIndex'
> {
  readonly text: string;
  readonly query: string;
}

export function HighlightText({ text, query, ...props }: HighlightTextProps): ReactElement {
  if (query === '') {
    return <span {...props}>{text}</span>;
  }

  const parts: ReactNode[] = [];
  let end = 0;
  for (const match of text.matchAll(literalQuery(query))) {
    const start = match.index;
    parts.push(
      text.slice(end, start),
      <mark className="highlight-text-preview-match" key={start}>
        {match[0]}
      </mark>,
    );
    end = start + match[0].length;
  }
  parts.push(text.slice(end));

  return <span {...props}>{parts}</span>;
}
