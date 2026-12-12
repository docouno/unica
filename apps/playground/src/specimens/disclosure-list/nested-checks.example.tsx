import {
  Badge,
  List,
  ListItem,
  ListItemContent,
  ListItemMedia,
  ListItemTitle,
  Text,
} from '@docouno/unica';
import { FileTextIcon, FolderIcon } from '@phosphor-icons/react';
import {
  CollapsibleRow,
  DisclosureList,
} from '../../prototypes/disclosure-list/disclosure-list.proto.js';

export function NestedChecks({ subject = {} } = {}) {
  return (
    <DisclosureList {...subject} aria-label="Preflight checks">
      <CollapsibleRow
        label="Release bundle"
        defaultOpen
        meta={
          <Badge size="s" status="success">
            Verified
          </Badge>
        }
      >
        <DisclosureList aria-label="Bundle checks">
          <CollapsibleRow label="Included sources" defaultOpen meta="2 entries">
            <List size="s" markers={false} aria-label="Sources">
              <ListItem>
                <ListItemContent>
                  <ListItemMedia>
                    <FileTextIcon aria-hidden="true" />
                  </ListItemMedia>
                  <ListItemTitle>Release notes</ListItemTitle>
                </ListItemContent>
              </ListItem>
              <ListItem>
                <ListItemContent>
                  <ListItemMedia>
                    <FolderIcon aria-hidden="true" />
                  </ListItemMedia>
                  <ListItemTitle>Translation files</ListItemTitle>
                </ListItemContent>
              </ListItem>
            </List>
          </CollapsibleRow>
          <CollapsibleRow label="Signature" meta="Valid">
            <Text size="body-xs">
              <bdi>The build service signed this bundle.</bdi>
            </Text>
          </CollapsibleRow>
        </DisclosureList>
      </CollapsibleRow>
      <CollapsibleRow label="Delivery targets" meta="2 regions">
        <Text size="body-s">London and Toronto</Text>
      </CollapsibleRow>
    </DisclosureList>
  );
}
