import { useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { Button, IconButton, UnicaProvider, defineGlyph, getUnicaRootProps } from '@docouno/unica';
import type { UnicaProviderProps } from '@docouno/unica';
import '@docouno/unica/styles.css';

type Settings = Pick<UnicaProviderProps, 'theme' | 'scrollbars'>;

const settingsByPhase = {
  initial: {
    theme: { preset: 'frost-dark', defaults: { Button: { size: 's' }, IconButton: { size: 'l' } } },
    scrollbars: 'auto-hide',
  },
  updated: {
    theme: { preset: 'soft-light', defaults: { Button: { size: 'l' }, IconButton: { size: 's' } } },
    scrollbars: 'always',
  },
  cleared: {},
} satisfies Record<string, Settings>;

const localSettings = {
  theme: { preset: 'pixel-dark', defaults: { Button: { size: 'l' }, IconButton: { size: 's' } } },
  scrollbars: 'always',
} satisfies Settings;

const editGlyph = defineGlyph((props) => (
  <svg {...props} viewBox="0 0 16 16">
    <path d="M2 12 11 3l2 2-9 9H2Z" fill="currentColor" />
  </svg>
));

export default function RootSettingsDocument(): JSX.Element {
  const [phase, setPhase] = useState<keyof typeof settingsByPhase>('initial');
  const phaseOutput = useRef<HTMLOutputElement>(null);
  const parallelHost = useRef<HTMLDivElement>(null);
  const parallelRoot = useRef<Root | null>(null);
  const settings = settingsByPhase[phase];

  useEffect(() => {
    phaseOutput.current?.setAttribute('data-hydrated', '');
  }, []);

  function startParallelRoot(): void {
    if (parallelRoot.current || !parallelHost.current) {
      return;
    }
    parallelRoot.current = createRoot(parallelHost.current);
    parallelRoot.current.render(
      <UnicaProvider scrollbars="auto-hide">Parallel root</UnicaProvider>,
    );
  }

  function stopParallelRoot(): void {
    parallelRoot.current?.unmount();
    parallelRoot.current = null;
  }

  return (
    <html {...getUnicaRootProps(settings)} className="unica-scrollbar" lang="en">
      <head>
        <title>Root settings</title>
      </head>
      <body>
        <UnicaProvider {...settings}>
          <main>
            <Button iconLeft={editGlyph}>Edit record</Button>
            <IconButton aria-label="Edit title" icon={editGlyph} />
            <section {...getUnicaRootProps(localSettings)} data-testid="local-settings">
              <UnicaProvider {...localSettings} overrides={{ Button: { size: 'm' } }}>
                <Button>Local action</Button>
                <IconButton aria-label="Local editor" icon={editGlyph} />
              </UnicaProvider>
            </section>
            <button type="button" onClick={() => setPhase('updated')}>
              Change settings
            </button>
            <button type="button" onClick={() => setPhase('cleared')}>
              Remove settings
            </button>
            <button type="button" onClick={startParallelRoot}>
              Start parallel root
            </button>
            <button type="button" onClick={stopParallelRoot}>
              Stop parallel root
            </button>
            <output ref={phaseOutput} data-testid="settings-phase">
              {phase}
            </output>
            <div ref={parallelHost} />
          </main>
        </UnicaProvider>
      </body>
    </html>
  );
}
