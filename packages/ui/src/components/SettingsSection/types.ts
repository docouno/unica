import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { HeadingTag } from '../Title/index.js';
import type { SETTINGS_GROUP_LAYOUT } from './consts.js';

export interface SettingsSectionProps extends Omit<
  ComponentPropsWithRef<'section'>,
  'title' | 'aria-label' | 'aria-labelledby' | 'dangerouslySetInnerHTML'
> {
  readonly title: ReactNode;
  readonly level?: HeadingTag | undefined;
  readonly description?: ReactNode | undefined;
  readonly action?: ReactNode | undefined;
  readonly 'aria-label'?: never;
  readonly 'aria-labelledby'?: never;
}

export type SettingsGroupLayout =
  (typeof SETTINGS_GROUP_LAYOUT)[keyof typeof SETTINGS_GROUP_LAYOUT];

export interface SettingsGroupProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'dangerouslySetInnerHTML'
> {
  readonly layout?: SettingsGroupLayout | undefined;
  readonly children: ReactNode;
}
