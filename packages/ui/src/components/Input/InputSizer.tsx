import { useRef, useState } from 'react';
import type { ReactElement, RefObject } from 'react';
import { createFrameJob } from '../../core/frame-scheduler.js';
import { useIsoLayoutEffect } from '../../core/useIsoLayoutEffect.js';

let passwordGraphemes: Intl.Segmenter | undefined;

function passwordMask(value: string): string {
  let count = value.length;
  if (/\P{ASCII}/u.test(value)) {
    passwordGraphemes ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    const segments = passwordGraphemes.segment(value)[Symbol.iterator]();
    count = 0;
    while (!segments.next().done) {
      count++;
    }
  }
  return '•'.repeat(count);
}

// Before hydration there is no editor to read. Apply the single-line input sanitization rules.
function initialSizeText(
  value: string,
  type: string,
  multiple: boolean | undefined,
  placeholder: string,
): string {
  let text = value.replace(/[\r\n]/g, '');
  if (type === 'email' || type === 'url') {
    const list = type === 'email' && multiple;
    text = text.replace(/[\t\f ]+/g, (spaces: string, start: number) => {
      const end = start + spaces.length;
      const atComma = list && (text[start - 1] === ',' || text[end] === ',');
      return start === 0 || end === text.length || atComma ? '' : spaces;
    });
  }
  if (!text) {
    return placeholder.replace(/[\r\n]/g, '');
  }
  return type === 'password' ? passwordMask(text) : text;
}

function observeEditorWidth(editor: HTMLInputElement, text: HTMLSpanElement) {
  const view = editor.ownerDocument.defaultView;
  const track = text.parentElement;
  if (!track || !view?.ResizeObserver) {
    return;
  }
  const job = createFrameJob(editor.ownerDocument, {
    prepare() {
      editor.style.minInlineSize = '0';
    },
    measure() {
      // Only the editor exposes its painted password mask, email domain and unfinished input.
      const width = editor.matches(':placeholder-shown') ? 0 : editor.scrollWidth;
      return () => {
        editor.style.removeProperty('min-inline-size');
        track.style.inlineSize = width ? width + 'px' : '';
      };
    },
  });
  // The text sample follows inherited typography independently of the measured track width.
  const resize = new view.ResizeObserver(job.schedule);
  resize.observe(text);
  editor.addEventListener('input', job.schedule);
  editor.ownerDocument.fonts?.addEventListener('loadingdone', job.schedule);
  return {
    schedule: job.schedule,
    dispose() {
      job.dispose();
      resize.disconnect();
      editor.removeEventListener('input', job.schedule);
      editor.ownerDocument.fonts?.removeEventListener('loadingdone', job.schedule);
    },
  };
}

function SizingText({
  label,
  measured,
  initialText,
}: {
  readonly label: RefObject<HTMLSpanElement | null>;
  readonly measured: boolean;
  readonly initialText: () => string;
}): ReactElement {
  // React supplies the initial markup. The live editor supplies every later snapshot.
  const [initial] = useState(initialText);
  return (
    <span ref={measured ? undefined : label} aria-hidden="true" className="unica-input-sizer">
      {measured ? <span ref={label}>{initial}</span> : initial}
    </span>
  );
}

interface InputSizeOptions {
  readonly input: RefObject<HTMLInputElement | null>;
  readonly width: 'auto' | 'full';
  readonly type: string;
  readonly multiple: boolean | undefined;
  readonly value: string;
  readonly placeholder: string;
}

export function useInputSizer({
  input,
  width,
  type,
  multiple,
  value,
  placeholder,
}: InputSizeOptions): {
  readonly sizer: ReactElement | null;
  readonly syncSizer: (node: HTMLInputElement) => void;
} {
  const label = useRef<HTMLSpanElement>(null);
  const syncRef = useRef<((node: HTMLInputElement) => void) | null>(null);
  const measured = type === 'email' || type === 'password';
  useIsoLayoutEffect(() => {
    const editor = input.current;
    const text = label.current;
    if (!editor || !text) {
      return;
    }
    if (editor.ownerDocument.defaultView?.CSS?.supports('field-sizing', 'content')) {
      text.textContent = '';
      return;
    }
    const fit = measured ? observeEditorWidth(editor, text) : undefined;
    syncRef.current = (node) => {
      const current = node.value;
      const sample = !current
        ? node.placeholder.replace(/[\r\n]/g, '')
        : node.type === 'password'
          ? '•'
          : current;
      if (text.textContent !== sample) {
        text.textContent = sample;
      }
      fit?.schedule();
    };
    syncRef.current(editor);
    return () => {
      syncRef.current = null;
      fit?.dispose();
    };
  }, [input, measured, type, width]);
  useIsoLayoutEffect(() => {
    if (input.current) {
      syncRef.current?.(input.current);
    }
  }, [input, multiple, placeholder]);

  return {
    syncSizer: (node) => syncRef.current?.(node),
    sizer:
      width === 'auto' ? (
        <SizingText
          key={type}
          label={label}
          measured={measured}
          initialText={() => initialSizeText(value, type, multiple, placeholder)}
        />
      ) : null,
  };
}
