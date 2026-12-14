import {
  NavItem,
  NavList,
  NavTile,
  NavTileGroup,
  PageHeader,
  SectionLayout,
  SectionNavTrigger,
} from '@docouno/unica';
import { useState } from 'react';

export default function SectionNavigation() {
  const [page, setPage] = useState('Profile');
  const [scope, setScope] = useState(false);
  const [submits, setSubmits] = useState(0);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSubmits((value) => value + 1);
      }}
    >
      <button type="button">Outside</button>
      <SectionLayout
        style={{ inlineSize: 672 }}
        navigation={(close) => (
          <NavList
            aria-label="Account"
            value={page}
            onActivate={(value) => {
              close();
              setPage(value);
            }}
          >
            <NavItem value="Profile" label="Profile" count={0} />
            <NavItem value="Delivery" label="Delivery" />
            <NavItem value="Guide" label="Guide" href="#guide" />
            <NavItem
              value="Blocked"
              label="Blocked"
              href="#blocked"
              onClick={(event) => event.preventDefault()}
            />
          </NavList>
        )}
      >
        <PageHeader
          title={
            scope ? (
              'Settings'
            ) : (
              <SectionNavTrigger label="Account pages" closeLabel="Dismiss">
                {page}
              </SectionNavTrigger>
            )
          }
        />
        {scope && (
          <SectionNavTrigger compactOnly label="Scope">
            {page}
          </SectionNavTrigger>
        )}
        <input aria-label="Draft" />
      </SectionLayout>
      <button type="button" onClick={() => setScope(!scope)}>
        Change scope
      </button>
      <output>{submits}</output>
      {(['leading', 'detail'] as const).map((compact) => (
        <NavTileGroup key={compact} label={compact} compact={compact} style={{ inlineSize: 320 }}>
          <NavTile
            title="Sales"
            href="#sales"
            leading={<span>S</span>}
            detail={0}
            aria-current="page"
          />
          <NavTile title="Orders" href="#orders" leading={<span>O</span>} detail="5 orders" />
          <NavTile title="Clients" href="#clients" leading={<span>C</span>} />
        </NavTileGroup>
      ))}
    </form>
  );
}
