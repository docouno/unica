import { Fragment, useId } from 'react';
import type { ComponentPropsWithoutRef, CSSProperties, ReactElement, ReactNode } from 'react';
import { CopyButton } from '../copy-button/copy-button.proto.js';
import './code-block.css';

export interface CodeBlockProps extends ComponentPropsWithoutRef<'div'> {
  readonly source: string;
  readonly language?: string;
  readonly scrollLabel?: string;
  readonly maxBlockSize?: CSSProperties['maxBlockSize'];
  readonly copy?: boolean;
  readonly copyLabel?: string;
  readonly copyMessages?: ComponentPropsWithoutRef<typeof CopyButton>['messages'];
  readonly lineNumbers?: boolean;
  readonly renderLine?: ((line: string, index: number) => ReactNode) | undefined;
}

export function CodeBlock({
  source,
  language,
  scrollLabel,
  maxBlockSize,
  copy = true,
  copyLabel = 'Copy code',
  copyMessages,
  lineNumbers = false,
  renderLine,
  className,
  ...props
}: CodeBlockProps): ReactElement {
  const languageId = useId();
  const lines = lineNumbers || renderLine ? source.split(/\r\n|\r|\n/u) : null;
  const gutterStyle =
    lines && lineNumbers
      ? ({ '--code-number-width': `${String(lines.length).length}ch` } as CSSProperties)
      : undefined;

  return (
    <div {...props} className={['code-block-preview', className].filter(Boolean).join(' ')}>
      {(language || copy) && (
        <div className="code-block-preview-header">
          {language && (
            <span className="code-block-preview-language" id={languageId}>
              <bdi>{language}</bdi>
            </span>
          )}
          {copy && (
            <CopyButton
              compact
              className="code-block-preview-copy"
              text={source}
              label={copyLabel}
              messages={copyMessages}
            />
          )}
        </div>
      )}
      <pre
        className="code-block-preview-viewport unica-scrollbar"
        dir="ltr"
        role="region"
        tabIndex={0}
        aria-labelledby={language && !scrollLabel ? languageId : undefined}
        aria-label={scrollLabel ?? (language ? undefined : 'Code listing')}
        style={{ maxBlockSize }}
      >
        <code data-line-numbers={lineNumbers || undefined} style={gutterStyle}>
          {lines
            ? lines.map((line, index) => (
                <Fragment key={index}>
                  {index > 0 ? '\n' : null}
                  {lineNumbers && (
                    <span
                      className="code-block-preview-number"
                      aria-hidden="true"
                      data-number={index + 1}
                    />
                  )}
                  {renderLine ? renderLine(line, index) : line}
                </Fragment>
              ))
            : source}
          <span className="code-block-preview-line-end" aria-hidden="true" />
        </code>
      </pre>
    </div>
  );
}
