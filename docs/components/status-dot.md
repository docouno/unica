# StatusDot

A StatusDot is a passive mark that sits in the flow of text or metadata. It follows the shared neutral, accent, info, success, warning and danger palette. Use a visible label when color carries different outcomes, such as Delivered and Failed.

## API

`status` accepts `neutral`, `accent`, `info`, `success`, `warning` and `danger`. `active` defaults to true. A nonblank `label` names the span as an image. An unnamed marker is hidden from assistive technology. The ref resolves to the span.

```tsx
import { StatusDot } from '@docouno/unica';

<StatusDot status="success" label="Connected" />
```

The default neutral mark is filled. A filled mark indicates active and an outline of the same size indicates inactive. The minimum diameter is 8 CSS pixels and it scales with the surrounding font. Round the shared diameter to a whole CSS pixel when supported so both axes stay equal at fractional text sizes. Inline placement centers it near the text's x-height. Its radius follows the theme: round in Soft and Frost and square in Pixel. The shape stays filled or outlined when forced colors replace the ink with the system foreground.

When a visible word supplies the meaning, keep the dot decorative so assistive technology reads the text once. When the dot carries meaning on its own, give it a localized name. The named dot is exposed as an image. Give sighted readers context for the shape or show a label where color would otherwise be the only indication. Neither form creates a tab stop or announces changes independently.

Playground and States show the tone and fill combinations. Cases compare visible labels with standalone accessible names and exercise inherited surfaces. Compositions show row metadata and an inline status beside a link.
