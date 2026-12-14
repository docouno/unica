import { THEME_PRESETS } from '@docouno/unica';
import type { JSX } from 'react';

const series = ['Blue', 'Orange', 'Green', 'Purple', 'Rose', 'Gold'];
const elevations = [
  ['s', 'Low'],
  ['m', 'Medium'],
  ['l', 'High'],
] as const;

function TokenSample(): JSX.Element {
  return (
    <div
      style={{
        color: 'var(--fg-primary)',
        background: 'var(--bg-canvas)',
        fontFamily: 'var(--font-family-base)',
        padding: 20,
      }}
    >
      <div role="list" aria-label="Categorical colors" style={{ display: 'flex', gap: 12 }}>
        {series.map((name, index) => (
          <div
            role="listitem"
            key={name}
            style={{ display: 'grid', gap: 6, justifyItems: 'start', fontSize: 12 }}
          >
            <span
              aria-hidden="true"
              data-series={index + 1}
              style={{
                inlineSize: 30,
                blockSize: 20,
                backgroundColor: `var(--series-${index + 1})`,
                borderRadius: 'var(--radius-xs)',
              }}
            />
            {name}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 20, marginBlockStart: 16 }}>
        {elevations.map(([level, label]) => (
          <div
            key={level}
            data-elevation={level}
            style={{
              backgroundColor: 'var(--bg-surface-raised)',
              borderRadius: 'var(--radius-xs)',
              boxShadow: `var(--shadow-${level})`,
              fontSize: 13,
              inlineSize: 76,
              padding: '7px 8px',
            }}
          >
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ThemeTokensFixture(): JSX.Element {
  return (
    <>
      <div id="inherited-tokens" hidden>
        <TokenSample />
      </div>
      <div
        id="preset-tokens"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}
      >
        {THEME_PRESETS.map(({ id }) => (
          <section
            key={id}
            data-theme={id}
            aria-label={id}
            style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--fg-primary)' }}
          >
            <h2
              style={{
                fontFamily: 'var(--font-family-base)',
                fontSize: 14,
                margin: '14px 20px 0',
              }}
            >
              {id}
            </h2>
            <TokenSample />
          </section>
        ))}
      </div>
    </>
  );
}
