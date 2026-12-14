import { Fragment, useId } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import { cx, dataFlag } from '../../core/cx.js';
import { useUnicaMessages } from '../../core/messages.js';
import { CopyButton } from '../CopyButton/index.js';
import type { CodeBlockProps } from './types.js';
import './code-block.css';
/** A selectable source listing with an independently scrollable, named viewport. */
export function CodeBlock({
  source,
  language: rawLanguage,
  scrollLabel,
  maxBlockSize,
  copy = true,
  copyLabel,
  copyMessages,
  lineNumbers = false,
  renderLine,
  className,
  ...props
}: CodeBlockProps): ReactElement {
  const messages = useUnicaMessages('codeBlock');
  const languageId = useId();
  const language = rawLanguage?.trim();
  const lines = lineNumbers || renderLine ? source.split(/\r\n|\r|\n/u) : null;
  const gutterStyle =
    lines && lineNumbers
      ? ({ '--_code-number-width': `${String(lines.length).length}ch` } as CSSProperties)
      : undefined;

  return (
    <div {...props} className={cx('unica-code-block', className)}>
      {(language || copy) && (
        <div className="unica-code-block-header">
          {language && (
            <span className="unica-code-block-language" id={languageId}>
              <bdi>{language}</bdi>
            </span>
          )}
          {copy && (
            <CopyButton
              compact
              className="unica-code-block-copy"
              text={source}
              label={copyLabel?.trim() ? copyLabel : (messages?.copy ?? 'Copy code')}
              messages={copyMessages}
            />
          )}
        </div>
      )}
      <pre
        className="unica-code-block-viewport unica-scrollbar"
        dir="ltr"
        role="region"
        tabIndex={0}
        aria-labelledby={language && !scrollLabel?.trim() ? languageId : undefined}
        aria-label={
          scrollLabel?.trim() || (language ? undefined : (messages?.listing ?? 'Code listing'))
        }
        style={{ maxBlockSize }}
      >
        <code data-unica-code-block-line-numbers={dataFlag(lineNumbers)} style={gutterStyle}>
          {lines
            ? lines.map((line, index) => (
                <Fragment key={index}>
                  {index > 0 ? '\n' : null}
                  {lineNumbers && (
                    <span
                      className="unica-code-block-number"
                      aria-hidden="true"
                      data-unica-code-block-number={index + 1}
                    />
                  )}
                  {renderLine ? renderLine(line, index) : line}
                </Fragment>
              ))
            : source.replace(/\r\n?/gu, '\n')}
          <span className="unica-code-block-line-end" aria-hidden="true" />
        </code>
      </pre>
    </div>
  );
}
