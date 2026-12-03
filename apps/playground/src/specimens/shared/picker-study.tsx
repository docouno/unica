import type { ReactElement, ReactNode } from 'react';
import { Text } from '@docouno/unica';
import './picker-study.css';

export function PickerStudy({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className="picker-study">
      <Text size="caption-l" color="secondary">
        {title}
      </Text>
      {children}
    </div>
  );
}
