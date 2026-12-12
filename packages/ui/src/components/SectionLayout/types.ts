import type { ComponentPropsWithRef, ReactNode, Ref } from 'react';

export interface SectionLayoutProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'dangerouslySetInnerHTML'
> {
  readonly navigation?: ReactNode | ((close: () => void) => ReactNode);
  readonly children: ReactNode;
}

export interface SectionNavTriggerProps {
  readonly label: string;
  readonly children: ReactNode;
  readonly closeLabel?: string | undefined;
  readonly compactOnly?: boolean | undefined;
  readonly ref?: Ref<HTMLButtonElement> | undefined;
}
