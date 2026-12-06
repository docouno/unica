import { useId, useState } from 'react';
import type { ComponentPropsWithRef } from 'react';
import {
  Badge,
  Icon,
  List,
  ListItem,
  ListItemActions,
  ListItemContent,
  ListItemDescription,
  ListItemMedia,
  ListItemMeta,
  ListItemTitle,
  Stack,
  Text,
} from '@docouno/unica';
import type { ListSize } from '@docouno/unica';
import { FileTextIcon } from '@phosphor-icons/react';
import '@docouno/unica/styles.css';

export function RouterPreview({
  onNavigate,
  onClick,
  ...props
}: ComponentPropsWithRef<'a'> & { readonly onNavigate: () => void }) {
  return (
    <a
      {...props}
      onClick={(event) => {
        onClick?.(event);
        const { target } = event.currentTarget;
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          (target && target.toLowerCase() !== '_self') ||
          event.currentTarget.hasAttribute('download')
        ) {
          return;
        }
        event.preventDefault();
        onNavigate();
      }}
    />
  );
}

interface DocumentListOptions {
  readonly as?: 'ul' | 'ol';
  readonly size?: ListSize | 'inherit';
  readonly markers?: boolean;
  readonly dividers?: boolean;
  readonly reserveLeading?: boolean;
  readonly interaction?: 'static' | 'command' | 'link' | 'router';
  readonly disclosure?: 'auto' | 'true' | 'false';
  readonly disabled?: boolean;
  readonly current?: '' | 'page' | 'location';
  readonly media?: boolean;
  readonly description?: boolean;
  readonly meta?: boolean;
  readonly actions?: boolean;
  readonly surface?: 'base' | 'overlay';
  readonly subject?: Readonly<Record<string, string>>;
  readonly onOpen?: (name: string) => void;
}

export function DocumentList({
  as = 'ul',
  size = 'm',
  markers = false,
  dividers = false,
  reserveLeading = false,
  interaction = 'command',
  disclosure = 'auto',
  disabled = false,
  current = '',
  media = false,
  description = false,
  meta = false,
  actions = false,
  subject,
  onOpen = console.log,
  surface = 'base',
}: DocumentListOptions = {}) {
  const section = useId();
  const [document, setDocument] = useState('');
  function openDocument(title: string) {
    setDocument(title);
    onOpen(title);
  }
  const element = as === 'ol' ? ({ as: 'ol' } as const) : ({ as: 'ul' } as const);
  const disclosureFlag = disclosure === 'true' ? true : disclosure === 'false' ? false : undefined;
  return (
    <Stack
      gap={0}
      data-surface={surface === 'overlay' ? 'overlay' : undefined}
      className={surface === 'overlay' ? 'unica-overlay-surface' : undefined}
      style={{
        inlineSize: 'min(100%, 420px)',
        boxSizing: 'border-box',
        padding: surface === 'overlay' ? 'var(--surface-s-padding)' : undefined,
      }}
    >
      <List
        {...subject}
        {...element}
        aria-label="Project documents"
        size={size === 'inherit' ? undefined : size}
        markers={markers}
        dividers={dividers}
        reserveLeading={reserveLeading}
      >
        {[
          { title: 'Launch plan', summary: 'Publish after the final review.', updated: '2h ago' },
          {
            title: 'Review notes',
            summary: 'Confirm the handoff before publication.',
            updated: 'Yesterday',
          },
        ].map(({ title, summary, updated }, index) => {
          const href = `#${section}-${index}`;
          const currentPage = current && index === 0 ? current : undefined;
          const label = (
            <>
              {media && index === 0 && (
                <ListItemMedia>
                  <Icon usage="slot" icon={FileTextIcon} />
                </ListItemMedia>
              )}
              <ListItemTitle>{title}</ListItemTitle>
              {description && <ListItemDescription>{summary}</ListItemDescription>}
              {meta && <ListItemMeta>{updated}</ListItemMeta>}
            </>
          );
          return (
            <ListItem key={title}>
              {interaction === 'command' ? (
                <ListItemContent
                  as="button"
                  disclosure={disclosureFlag}
                  disabled={disabled}
                  onClick={() => openDocument(title)}
                >
                  {label}
                </ListItemContent>
              ) : interaction === 'link' ? (
                <ListItemContent
                  as="a"
                  href={href}
                  aria-current={currentPage}
                  disclosure={disclosureFlag}
                  disabled={disabled}
                >
                  {label}
                </ListItemContent>
              ) : interaction === 'router' ? (
                <ListItemContent
                  asChild
                  aria-current={currentPage}
                  disclosure={disclosureFlag}
                  disabled={disabled}
                >
                  <RouterPreview href={href} onNavigate={() => openDocument(title)}>
                    {label}
                  </RouterPreview>
                </ListItemContent>
              ) : (
                <ListItemContent>{label}</ListItemContent>
              )}
              {actions && (
                <ListItemActions>
                  <Badge size="s">Draft</Badge>
                </ListItemActions>
              )}
            </ListItem>
          );
        })}
      </List>
      {(interaction === 'link' || interaction === 'router') && (
        <Stack gap={4} style={{ marginBlockStart: 'var(--space-8)' }}>
          <Text id={section + '-0'} size="caption-l">
            Launch plan: publish after the final review.
          </Text>
          <Text id={section + '-1'} size="caption-l">
            Review notes: confirm the handoff before publication.
          </Text>
        </Stack>
      )}
      <Text
        role="status"
        size="body-s"
        style={{ marginBlockStart: document ? 'var(--space-8)' : 0 }}
      >
        <bdi>
          {document === 'Launch plan'
            ? 'Launch plan: publish after the final review.'
            : document === 'Review notes'
              ? 'Review notes: confirm the handoff before publication.'
              : ''}
        </bdi>
      </Text>
    </Stack>
  );
}
