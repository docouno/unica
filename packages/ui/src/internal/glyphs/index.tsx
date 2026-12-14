import type { ReactElement } from 'react';

interface GlyphProps {
  readonly className?: string | undefined;
  readonly 'data-unica-icon-size'?: string | undefined;
}

interface CaretGlyphProps extends GlyphProps {
  // The owning control resolves logical start and end against its reading direction.
  readonly direction: 'up' | 'down' | 'left' | 'right';
  readonly weight?: 'regular' | 'bold';
}

const caretRotation: Record<CaretGlyphProps['direction'], number> = {
  up: 180,
  down: 0,
  left: 90,
  right: -90,
};

export function Glyph({
  className,
  'data-unica-icon-size': iconSize,
  path,
  transform,
}: GlyphProps & { readonly path: string; readonly transform?: string }): ReactElement {
  return (
    <svg
      aria-hidden="true"
      className={className}
      data-unica-icon-size={iconSize}
      fill="currentColor"
      focusable="false"
      height="1em"
      viewBox="0 0 256 256"
      width="1em"
    >
      <path d={path} transform={transform} />
    </svg>
  );
}

// Phosphor Icons geometry, pinned to the approved weights. See THIRD-PARTY-NOTICES.txt.

export function CheckGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z"
    />
  );
}

export function MinusGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M228,128a12,12,0,0,1-12,12H40a12,12,0,0,1,0-24H216A12,12,0,0,1,228,128Z"
    />
  );
}

export function DecreaseGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M224,128a8,8,0,0,1-8,8H40a8,8,0,0,1,0-16H216A8,8,0,0,1,224,128Z"
    />
  );
}

export function IncreaseGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z"
    />
  );
}

export function CaretGlyph({
  className,
  direction,
  weight = 'regular',
}: CaretGlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path={
        weight === 'bold'
          ? 'M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z'
          : 'M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z'
      }
      transform={`rotate(${caretRotation[direction]} 128 128)`}
    />
  );
}

export function CaretUpDownGlyph(): ReactElement {
  return (
    <Glyph path="M184.49,167.51a12,12,0,0,1,0,17l-48,48a12,12,0,0,1-17,0l-48-48a12,12,0,0,1,17-17L128,207l39.51-39.52A12,12,0,0,1,184.49,167.51Zm-96-79L128,49l39.51,39.52a12,12,0,0,0,17-17l-48-48a12,12,0,0,0-17,0l-48,48a12,12,0,0,0,17,17Z" />
  );
}

export function CloseGlyph(props: GlyphProps): ReactElement {
  return (
    <Glyph
      {...props}
      path="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"
    />
  );
}

export function FieldInfoGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm16-40a8,8,0,0,1-8,8,16,16,0,0,1-16-16V128a8,8,0,0,1,0-16,16,16,0,0,1,16,16v40A8,8,0,0,1,144,176ZM112,84a12,12,0,1,1,12,12A12,12,0,0,1,112,84Z"
    />
  );
}

export function FieldSuccessGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M173.66,98.34a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35A8,8,0,0,1,173.66,98.34ZM232,128A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z"
    />
  );
}

export function FieldWarningGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M236.8,188.09,149.35,36.22h0a24.76,24.76,0,0,0-42.7,0L19.2,188.09a23.51,23.51,0,0,0,0,23.72A24.35,24.35,0,0,0,40.55,224h174.9a24.35,24.35,0,0,0,21.33-12.19A23.51,23.51,0,0,0,236.8,188.09ZM222.93,203.8a8.5,8.5,0,0,1-7.48,4.2H40.55a8.5,8.5,0,0,1-7.48-4.2,7.59,7.59,0,0,1,0-7.72L120.52,44.21a8.75,8.75,0,0,1,15,0l87.45,151.87A7.59,7.59,0,0,1,222.93,203.8ZM120,144V104a8,8,0,0,1,16,0v40a8,8,0,0,1-16,0Zm20,36a12,12,0,1,1-12-12A12,12,0,0,1,140,180Z"
    />
  );
}

export function FieldDangerGlyph({
  className,
  weight = 'regular',
}: GlyphProps & { readonly weight?: 'regular' | 'bold' }): ReactElement {
  return (
    <Glyph
      className={className}
      path={
        weight === 'bold'
          ? 'M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm0,192a84,84,0,1,1,84-84A84.09,84.09,0,0,1,128,212Zm-12-80V80a12,12,0,0,1,24,0v52a12,12,0,0,1-24,0Zm28,40a16,16,0,1,1-16-16A16,16,0,0,1,144,172Z'
          : 'M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm-8-80V80a8,8,0,0,1,16,0v56a8,8,0,0,1-16,0Zm20,36a12,12,0,1,1-12-12A12,12,0,0,1,140,172Z'
      }
    />
  );
}

export function AlertInfoGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm-4,48a12,12,0,1,1-12,12A12,12,0,0,1,124,72Zm12,112a16,16,0,0,1-16-16V128a8,8,0,0,1,0-16,16,16,0,0,1,16,16v40a8,8,0,0,1,0,16Z"
    />
  );
}

export function AlertSuccessGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,85.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z"
    />
  );
}

export function AlertWarningGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M236.8,188.09,149.35,36.22h0a24.76,24.76,0,0,0-42.7,0L19.2,188.09a23.51,23.51,0,0,0,0,23.72A24.35,24.35,0,0,0,40.55,224h174.9a24.35,24.35,0,0,0,21.33-12.19A23.51,23.51,0,0,0,236.8,188.09ZM120,104a8,8,0,0,1,16,0v40a8,8,0,0,1-16,0Zm8,88a12,12,0,1,1,12-12A12,12,0,0,1,128,192Z"
    />
  );
}

export function AlertDangerGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm37.66,130.34a8,8,0,0,1-11.32,11.32L128,139.31l-26.34,26.35a8,8,0,0,1-11.32-11.32L116.69,128,90.34,101.66a8,8,0,0,1,11.32-11.32L128,116.69l26.34-26.35a8,8,0,0,1,11.32,11.32L139.31,128Z"
    />
  );
}

export function CalendarGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Z"
    />
  );
}

export function FileGlyph(props: GlyphProps): ReactElement {
  return (
    <Glyph
      {...props}
      path="M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,51.31,188.69,80H160ZM200,216H56V40h88V88a8,8,0,0,0,8,8h48V216Z"
    />
  );
}

export function UploadGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M224,144v64a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V144a8,8,0,0,1,16,0v56H208V144a8,8,0,0,1,16,0ZM93.66,77.66,120,51.31V144a8,8,0,0,0,16,0V51.31l26.34,26.35a8,8,0,0,0,11.32-11.32l-40-40a8,8,0,0,0-11.32,0l-40,40A8,8,0,0,0,93.66,77.66Z"
    />
  );
}

export function ExternalLinkGlyph(): ReactElement {
  return (
    <Glyph path="M200,64V168a8,8,0,0,1-16,0V83.31L69.66,197.66a8,8,0,0,1-11.32-11.32L172.69,72H88a8,8,0,0,1,0-16H192A8,8,0,0,1,200,64Z" />
  );
}

export function LockGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M208,80H176V56a48,48,0,0,0-96,0V80H48A16,16,0,0,0,32,96V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80ZM96,56a32,32,0,0,1,64,0V80H96ZM208,208H48V96H208V208Z"
    />
  );
}

export function SearchGlyph(props: GlyphProps): ReactElement {
  return (
    <Glyph
      {...props}
      path="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z"
    />
  );
}

export function UserGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M230.92,212c-15.23-26.33-38.7-45.21-66.09-54.16a72,72,0,1,0-73.66,0C63.78,166.78,40.31,185.66,25.08,212a8,8,0,1,0,13.85,8c18.84-32.56,52.14-52,89.07-52s70.23,19.44,89.07,52a8,8,0,1,0,13.85-8ZM72,96a56,56,0,1,1,56,56A56.06,56.06,0,0,1,72,96Z"
    />
  );
}

export function NotificationGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z"
    />
  );
}

export function ErrorCircleGlyph({ className }: GlyphProps): ReactElement {
  return (
    <Glyph
      className={className}
      path="M165.66,101.66,139.31,128l26.35,26.34a8,8,0,0,1-11.32,11.32L128,139.31l-26.34,26.35a8,8,0,0,1-11.32-11.32L116.69,128,90.34,101.66a8,8,0,0,1,11.32-11.32L128,116.69l26.34-26.35a8,8,0,0,1,11.32,11.32ZM232,128A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z"
    />
  );
}

export function EditGlyph(): ReactElement {
  return (
    <Glyph path="M209 18a16 16 0 0 0-23 0L32 172l-8 60 60-8L238 70a16 16 0 0 0 0-23Zm-12 12 29 29-20 20-29-29ZM165 62l29 29L77 208l-34 5 5-34Z" />
  );
}
