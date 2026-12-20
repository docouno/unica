# Meter

Read one amount against a known limit. Keep the same limit and unit for a whole list. Use Progress for a running operation and AllocationBar for the breakdown of a total.

## Reading a row

The track measures 64 × 4px at its preferred width. The fill uses the category color and the actual fraction, even for a very small amount. Keep the exact tabular figure alongside the track with an 8px gap. In a narrow row the warning can move above the pair, then the number can wrap below the track.

- Zero shows an empty track and a number. A missing usable range shows a dash alone and is announced as unavailable.
- At the limit the track is full. Above the limit it stays full, keeps the actual number and adds an explicit warning.
- Exclusion takes precedence over overage. Stripes show the requested weight and the amount contributes nothing to usage. When the row already states the exclusion, keep the striped reading and avoid a second visible warning.

## Interaction

The indicator is passive and updates immediately. Its name comes from the thing being measured. Give assistive technology the amount, unit, limit and applicable warning even when a row supplies the visible status. The adjacent switch or row action owns input.

## Preview scope

The examples use English numeric formatting and stable categories. The host can supply localized display and accessible values. The public interface, localized copy and assistive technology tests belong to library delivery.
