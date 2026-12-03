import type { JSX } from 'react';
import {
  FieldDangerGlyph,
  FieldInfoGlyph,
  LockGlyph,
  SearchGlyph,
} from '../../internal/glyphs/index.js';
import { keepEditorFocus } from './PickerRows.js';
import type { EditablePickerMessages } from './types.js';

interface Notice {
  readonly kind: 'minimum' | 'loading' | 'error' | 'empty' | 'matches' | 'unavailable';
  readonly title: string;
  readonly detail?: string;
}

interface FeedbackOptions {
  readonly belowMinimum: boolean;
  readonly minimum: number;
  readonly loading: boolean;
  readonly error: string | undefined;
  readonly empty: boolean;
  readonly searched: boolean;
  readonly enabledCount: number;
  readonly canRetry: boolean;
  readonly copy: EditablePickerMessages;
}

export function pickerNotice({
  belowMinimum,
  minimum,
  loading,
  error,
  empty,
  searched,
  enabledCount,
  canRetry,
  copy,
}: FeedbackOptions): Notice | undefined {
  if (belowMinimum) {
    return { kind: 'minimum', title: copy.typeToSearch, detail: copy.minimumQuery(minimum) };
  }
  if (loading) {
    return { kind: 'loading', title: copy.loading, detail: copy.loadingHint };
  }
  if (error) {
    return {
      kind: 'error',
      title: copy.searchError,
      detail: canRetry ? error : `${error} ${copy.searchErrorHint}`,
    };
  }
  if (empty) {
    return searched
      ? { kind: 'matches', title: copy.noMatches, detail: copy.noMatchesHint }
      : { kind: 'empty', title: copy.empty };
  }
  if (enabledCount === 0) {
    return { kind: 'unavailable', title: copy.unavailable };
  }
}

const noticeGlyphs = {
  minimum: SearchGlyph,
  loading: FieldInfoGlyph,
  error: FieldDangerGlyph,
  empty: SearchGlyph,
  matches: SearchGlyph,
  unavailable: LockGlyph,
};

interface ActionProps {
  readonly label: string;
  readonly popup?: boolean;
  readonly onClick: () => void;
}

export function PickerAction({ label, popup, onClick }: ActionProps): JSX.Element {
  return (
    <button
      type="button"
      className="unica-editable-picker-recovery-action"
      tabIndex={popup ? -1 : undefined}
      onMouseDown={keepEditorFocus}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

interface NoticeProps {
  readonly notice: Notice;
  readonly retryLabel: string;
  readonly onRetry: (() => void) | undefined;
}

export function PickerNotice({ notice, retryLabel, onRetry }: NoticeProps): JSX.Element {
  const Glyph = noticeGlyphs[notice.kind];
  return (
    <div className="unica-editable-picker-notice" data-unica-editable-picker-notice={notice.kind}>
      <Glyph />
      <div className="unica-editable-picker-notice-copy">
        <div>
          <strong>
            <bdi>{notice.title}</bdi>
          </strong>
          {notice.detail && (
            <div>
              <bdi>{notice.detail}</bdi>
            </div>
          )}
        </div>
        {onRetry && <PickerAction label={retryLabel} popup onClick={onRetry} />}
      </div>
    </div>
  );
}
