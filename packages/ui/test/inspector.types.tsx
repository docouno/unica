import { InlineField, FacetItem, SplitPane, Tag } from '../src/index.js';
import type { SplitPaneProps, PropertyRowControl, InlineFieldProps } from '../src/server.js';
const field = (control: PropertyRowControl): InlineFieldProps => ({
  label: 'Owner',
  id: control.id,
});
<InlineField {...field({ id: 'owner', labelId: 'title', descriptionId: undefined })} />;
// @ts-expect-error A facet has an owner-supplied state.
<FacetItem>Topic</FacetItem>;
// @ts-expect-error A bare label needs a destination or a removal action.
<Tag>Draft</Tag>;
// @ts-expect-error A destination does not supply an accessible removal label.
<Tag href="/draft" onRemove={() => {}}>
  Draft
</Tag>;
// @ts-expect-error The router child owns the destination.
<Tag asChild href="/draft" textValue="Draft">
  <a href="/draft">Draft</a>
</Tag>;
const split: SplitPaneProps = {
  first: 'A',
  second: 'B',
  firstLabel: 'First',
  secondLabel: 'Second',
  firstMin: 30,
  secondMin: 30,
  defaultSize: 80,
};
<SplitPane {...split} onResize={(value) => value} />;
// @ts-expect-error An owner must return the accepted size or decline.
<SplitPane {...split} onResize={() => {}} />;
