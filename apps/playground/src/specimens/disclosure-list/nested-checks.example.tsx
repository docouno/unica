import {
  Badge,
  IconButton,
  Link,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Text,
} from '@docouno/unica';
import { DotsThreeIcon, FileTextIcon, FolderIcon, PushPinIcon } from '@phosphor-icons/react';
import { useId, useState } from 'react';
import { CodeBlock } from '../../prototypes/code-block/code-block.proto.js';
import {
  CollapsibleRow,
  DisclosureList,
  RecordFrameItem,
} from '../../prototypes/disclosure-list/disclosure-list.proto.js';
import { StatusDot } from '../../prototypes/status-dot/status-dot.proto.js';

export function NestedChecks({ subject = {} } = {}) {
  const sources = useId();
  const [bundleOpen, setBundleOpen] = useState(true);
  const [pinned, setPinned] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showSources, setShowSources] = useState(true);
  return (
    <DisclosureList {...subject} aria-label="Preflight checks" branches alignActions>
      <CollapsibleRow
        label="Release bundle"
        open={bundleOpen}
        onOpenChange={setBundleOpen}
        media={<StatusDot status="success" />}
        signal={
          <Badge size="s" status="success">
            Verified
          </Badge>
        }
        meta="24 s"
        supporting={
          <Link
            tone="inherit"
            href={`#${sources}`}
            onClick={() => {
              setBundleOpen(true);
              setShowSources(true);
            }}
          >
            Build sources
          </Link>
        }
        actions={
          <Menu size="s">
            <MenuTrigger asChild>
              <IconButton
                size="s"
                variant="ghost"
                icon={DotsThreeIcon}
                aria-label="Bundle actions"
              />
            </MenuTrigger>
            <MenuContent>
              <MenuItem
                onClick={() => {
                  setBundleOpen(true);
                  setExpanded(!expanded || !bundleOpen);
                }}
              >
                {bundleOpen && expanded ? 'Hide command' : 'Show command'}
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setBundleOpen(true);
                  setShowSources(!showSources || !bundleOpen);
                }}
              >
                {bundleOpen && showSources ? 'Hide sources' : 'Show sources'}
              </MenuItem>
            </MenuContent>
          </Menu>
        }
      >
        <DisclosureList aria-label="Bundle checks">
          <CollapsibleRow
            label="Included sources"
            open={showSources}
            onOpenChange={setShowSources}
            signal={<Badge size="s">2 files</Badge>}
            meta="6 s"
          >
            <DisclosureList aria-label="Sources" id={sources} tabIndex={-1}>
              <RecordFrameItem
                media={<FileTextIcon aria-hidden="true" />}
                label="Release notes"
                meta="2 s"
              />
              <RecordFrameItem
                media={<FolderIcon aria-hidden="true" />}
                label="Translation files"
                meta="4 s"
              />
            </DisclosureList>
          </CollapsibleRow>
          <CollapsibleRow label="Signature" meta="18 s" open={expanded} onOpenChange={setExpanded}>
            <CodeBlock language="Shell" source="gpg --verify release.sig release.tar" />
          </CollapsibleRow>
        </DisclosureList>
      </CollapsibleRow>
      <CollapsibleRow
        label="Delivery targets"
        signal={<Badge size="s">2 regions</Badge>}
        meta="12 s"
        actions={
          <IconButton
            size="s"
            variant="ghost"
            icon={PushPinIcon}
            aria-label="Pin delivery targets"
            pressed={pinned}
            onPressedChange={setPinned}
          />
        }
      >
        <Text size="body-s">London and Toronto</Text>
      </CollapsibleRow>
    </DisclosureList>
  );
}
