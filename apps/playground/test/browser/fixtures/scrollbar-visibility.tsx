import { getUnicaRootProps, UnicaProvider } from '@docouno/unica';
import type { JSX } from 'react';

function ScrollOwner({ name, mode }: { name: string; mode?: 'always' | 'auto-hide' }): JSX.Element {
  return (
    <section
      aria-label={name}
      className="unica-scrollbar"
      data-unica-scrollbar={mode}
      style={{ height: 60, overflow: 'auto' }}
      tabIndex={0}
    >
      <div style={{ height: 240 }}>{name}</div>
    </section>
  );
}

export default function ScrollbarVisibilityFixture(): JSX.Element {
  return (
    <>
      <ScrollOwner name="Sibling" />
      <UnicaProvider scrollbars="auto-hide">
        <div {...getUnicaRootProps({ scrollbars: 'auto-hide' })}>
          <ScrollOwner name="Logs" />
          <ScrollOwner name="Visible owner" mode="always" />
          <div {...getUnicaRootProps({ scrollbars: 'always' })}>
            <ScrollOwner name="Visible subtree" />
            <ScrollOwner name="Hidden owner" mode="auto-hide" />
            <div {...getUnicaRootProps({ scrollbars: 'auto-hide' })}>
              <ScrollOwner name="Nested logs" />
            </div>
          </div>
        </div>
      </UnicaProvider>
    </>
  );
}
