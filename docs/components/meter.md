# Meter

Read one amount against a known limit. Keep the same limit and unit for a whole list. Use Progress for a running operation and AllocationBar for the breakdown of a total.

## Usage

Load the two stylesheets once, in this order. In a React Server Components app, import the component in a client module.

```tsx
import '@docouno/unica/styles.css';
import '@docouno/unica/viz.css';
import { Meter } from '@docouno/unica/viz';

export function Storage() {
  return <Meter label="Image storage" value={120} max={100} unit="GB" series={2} />;
}
```

`MeterProps` requires `label`, `value` and `max`. The `ref` points to a span. `series` chooses a stable category from 1 to 6 and defaults to 1. `excluded` marks a request outside the total. `statusInRow` hides the visible warning when the row already supplies it. Neither option changes the requested amount.

An inactive row may reduce the fill through `--meter-fill-opacity` (default 1). The number stays readable. Forced colors restore full opacity.

A valid reading exposes `role="meter"` with minimum zero, a positive finite maximum and a current value capped at that maximum. The text retains the actual amount. A null, negative or nonfinite value, or a nonpositive or nonfinite maximum, renders an unavailable image with a descriptive accessible name.

Set `unit` for the amount and limit. `locale` overrides the provider locale (fallback `en-US`). Translate the default English `of`, `excluded`, `overLimit` and `unavailable` strings through `messages`. Supply `caption` for a custom figure including its unit. Supply `valueText` for the complete spoken reading, including the actual amount, limit and any warning. The indicator has no tab stop or form value.

## Reading a row

The track measures 64 × 4px at its preferred width. The fill uses the category color and the actual fraction, even for a very small amount. Keep the exact tabular figure alongside the track with an 8px gap. In a narrow row the warning can move above the pair, then the number can wrap below the track.

- Zero shows an empty track and a number. A missing usable range shows a dash alone and is announced as unavailable.
- At the limit the track is full. Above the limit it stays full, keeps the actual number and adds an explicit warning.
- Exclusion takes precedence over overage. Stripes show the requested weight and the amount contributes nothing to usage. When the row already states the exclusion, keep the striped reading and avoid a second visible warning.

## Interaction

The indicator is passive and updates immediately. Its name comes from the thing being measured. Give assistive technology the amount, unit, limit and applicable warning even when a row supplies the visible status. The adjacent switch or row action owns input.
