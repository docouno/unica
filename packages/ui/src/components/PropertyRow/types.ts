import type { ComponentPropsWithRef, ReactNode } from 'react';

export interface PropertyRowControl {
  readonly id: string;
  readonly labelId: string;
  readonly descriptionId: string | undefined;
}

export interface PropertyRowProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  readonly label: ReactNode;
  readonly layout?: 'default' | 'compact' | undefined;
  readonly children: ReactNode | ((control: PropertyRowControl) => ReactNode);
  readonly controlId?: string | undefined;
  readonly description?: ReactNode | undefined;
  readonly descriptionId?: string | undefined;
  readonly status?: ReactNode | undefined;
}

export type SettingsRowProps = Omit<PropertyRowProps, 'layout' | 'children'> & {
  readonly children: ReactNode;
};
