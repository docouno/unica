import type { ReactElement } from 'react';
import { DialogContent, DialogRoot } from '../../internal/dialog/Dialog.js';
import { MODAL_PLACEMENT } from './consts.js';
import type { ModalContentProps, ModalProps } from './types.js';
import './modal.css';

/** Owns the visibility of a modal dialog. */
export function Modal(props: ModalProps): ReactElement {
  return <DialogRoot {...props} kind="modal" />;
}

/** Hosts the modal task in the browser's top layer. */
export function ModalContent({
  role = 'dialog',
  placement = 'center',
  ...props
}: ModalContentProps): ReactElement {
  const resolvedPlacement = Object.hasOwn(MODAL_PLACEMENT, placement) ? placement : 'center';
  return <DialogContent {...props} placement={resolvedPlacement} role={role} side="center" />;
}
