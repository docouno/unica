import { createRef } from 'react';
import { DocumentTabs } from '../src/index.js';
import type { DocumentTabItem, DocumentTabsMessages, DocumentTabsProps } from '../src/index.js';
import type * as Server from '../src/server.js';

export function serverTypes(
  props: DocumentTabsProps,
  item: DocumentTabItem,
  messages: DocumentTabsMessages,
): [Server.DocumentTabsProps, Server.DocumentTabItem, Server.DocumentTabsMessages] {
  return [props, item, messages];
}

export const addressable = (
  <DocumentTabs
    ref={createRef<HTMLElement>()}
    defaultValue={null}
    items={[
      {
        value: 'r',
        label: 'Reader',
        href: '/read',
        target: '_parent',
        pinned: true,
        dirty: undefined,
      },
    ]}
    messages={{ close: (label) => `Remove ${label}` }}
    onAdd={() => Promise.resolve('draft')}
    onCloseRequest={() => true}
  />
);
export const declined = (
  <DocumentTabs items={[]} value="missing" onValueChange={() => {}} onAdd={() => null} />
);
// @ts-expect-error Creation reports the key actually created.
export const missingCreation = <DocumentTabs items={[]} onAdd={() => {}} />;
// @ts-expect-error Closure reports an explicit decision.
export const missingDecision = <DocumentTabs items={[]} onCloseRequest={() => Promise.resolve()} />;
// @ts-expect-error Document navigation owns its landmark.
export const panelWidget = <DocumentTabs items={[]} role="tablist" />;
