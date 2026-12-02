import type { ReactElement, Ref } from 'react';
import { Button } from '../Button/Button.js';
import { IconButton } from '../Button/IconButton.js';
import { Tooltip } from '../Tooltip/Tooltip.js';
import { defineGlyph } from '../../core/glyph.js';
import { Glyph } from '../../internal/glyphs/index.js';
import type { AppShellPanel } from './types.js';

// Pinned Phosphor SidebarSimple geometry, matching the package's built-in chrome.
const sidebar = /* @__PURE__ */ defineGlyph(
  (props) => (
    <Glyph
      {...props}
      path="M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40ZM40,56H80V200H40ZM216,200H96V56H216V200Z"
    />
  ),
  'native',
);

interface PanelButtonProps {
  readonly side: AppShellPanel;
  readonly label: string;
  readonly controls: string;
  readonly expanded: boolean;
  readonly onClick: () => void;
  readonly buttonRef: Ref<HTMLButtonElement>;
  readonly compact?: boolean | undefined;
}

export function PanelButton({
  side,
  label,
  controls,
  expanded,
  onClick,
  buttonRef,
  compact,
}: PanelButtonProps): ReactElement {
  const shared = {
    ref: buttonRef,
    onClick,
    'aria-expanded': expanded,
    'aria-controls': controls,
    'data-unica-app-shell-control': side,
    size: 's',
    tone: 'neutral',
    type: 'button',
  } as const;
  return compact ? (
    <Button
      {...shared}
      className="unica-app-shell-compact-toggle"
      aria-haspopup="dialog"
      variant="secondary"
      iconLeft={sidebar}
    >
      {label}
    </Button>
  ) : (
    <Tooltip label={label}>
      <IconButton
        {...shared}
        className="unica-app-shell-dock-toggle"
        aria-label={label}
        variant="ghost"
        icon={sidebar}
      />
    </Tooltip>
  );
}
