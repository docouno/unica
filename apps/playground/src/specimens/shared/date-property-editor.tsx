import { Flex, Text } from '@docouno/unica';
import type { ReactElement, ReactNode } from 'react';

export function DatePropertyEditor({
  id,
  label,
  children,
}: {
  readonly id: string;
  readonly label: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <Flex align="center" wrap="wrap" gap={8}>
      <label htmlFor={id}>
        <Text as="span" size="body-s" weight="semibold">
          {label}
        </Text>
      </label>
      <div style={{ flex: '1 1 17rem', minInlineSize: 0 }}>{children}</div>
    </Flex>
  );
}
