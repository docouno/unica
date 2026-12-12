import { Breadcrumb, BreadcrumbLink, BreadcrumbPage } from '@docouno/unica';
import type { JSX } from 'react';

export default function BreadcrumbCollapseSsr(): JSX.Element {
  return (
    <div style={{ inlineSize: 205 }}>
      <Breadcrumb aria-label="Engineering path" overflow="collapse">
        <BreadcrumbLink href="#engineering">Engineering</BreadcrumbLink>
        <BreadcrumbLink href="#runbooks" id="compact-runbooks">
          Runbooks
        </BreadcrumbLink>
        <BreadcrumbPage>Restore from snapshot backup</BreadcrumbPage>
      </Breadcrumb>
    </div>
  );
}
