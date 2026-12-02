import type { ComponentPropsWithRef, ReactNode } from 'react';

export interface PropertyRowProps extends ComponentPropsWithRef<'div'> {
  readonly label: ReactNode;
  readonly children: ReactNode;
  readonly controlId?: string | undefined;
  readonly description?: ReactNode | undefined;
  readonly descriptionId?: string | undefined;
  readonly status?: ReactNode | undefined;
}

export type SettingsRowProps = PropertyRowProps;
