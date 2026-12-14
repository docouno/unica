import { NavItem, NavList, PageHeader, SectionLayout, SectionNavTrigger } from '@docouno/unica';

export default function SectionScroll() {
  return (
    <div id="canvas" style={{ height: 340, overflow: 'auto' }}>
      <SectionLayout
        style={{ inlineSize: 671 }}
        navigation={
          <NavList aria-label="Pages" value="12">
            {Array.from({ length: 12 }, (_, index) => (
              <NavItem key={index} value={String(index + 1)} label={`Page ${index + 1}`} />
            ))}
          </NavList>
        }
      >
        <PageHeader title={<SectionNavTrigger label="Pages">Page 12</SectionNavTrigger>} />
        <div style={{ height: 1000 }}>Content</div>
      </SectionLayout>
    </div>
  );
}
