import type { ComponentPropsWithRef, ReactNode } from 'react';
import './section-layout.css';

interface SectionLayoutProps extends ComponentPropsWithRef<'div'> {
  readonly navigation?: ReactNode;
}

export function SectionLayout({
  navigation,
  children,
  className = '',
  ...props
}: SectionLayoutProps) {
  return (
    <div {...props} className={`section-layout-proto ${className}`.trim()}>
      <div className="section-layout-proto-grid">
        {navigation && <div className="section-layout-proto-nav">{navigation}</div>}
        <div className="section-layout-proto-content">{children}</div>
      </div>
    </div>
  );
}
