# Reception website color theme

The invitation uses dusty rose, deep rose, and blush. The Dress Code section draws on the olive greens in the floral artwork. The shared CSS variables live in [css/menikah.css](css/menikah.css).

| Color | Hex | CSS variable | Use |
| --- | --- | --- | --- |
| Deep rose | `#583939` | `--color-rose-deep` | Dark end of the hero and RSVP gradients, hero map button, and countdown card backgrounds |
| Dark rose | `#794955` | `--color-rose-dark` | Light end of the RSVP panel gradient |
| Dusty rose | `#996E6D` | `--color-rose` | Light end of the hero gradient, section headings, and buttons |
| Warm rose | `#BF7877` | `--color-rose-hover` | Button hover |
| Muted rose | `#C28285` | `--color-rose-footer` | Footer background |
| Blush | `#EDD2D1` | `--color-blush` | Agenda dividers, countdown borders and ornaments, and RSVP panel border and submit button |
| Soft blush | `#F4E2E2` | `--color-blush-light` | Our Families and RSVP section backgrounds, the RSVP welcome message, the upcoming timeline milestone, and countdown unit labels |
| Deep leaf green | `#394531` | `--color-leaf-deep` | Dress Code text and buttons |
| Olive green | `#5B6945` | `--color-leaf` | Dress Code section heading and image placeholder details |
| Muted olive | `#A5A989` | `--color-leaf-border` | Dress Code panel and pop-up borders |
| Light sage | `#E7EADC` | `--color-leaf-light` | Dress Code section background, pop-up heads, and image placeholders |
| Pale sage | `#F4F5EC` | `--color-leaf-pale` | Dress Code panel and pop-up backgrounds |
| Soft white | `#F5F5F5` | `--color-soft-white` | Hero text, countdown heading and numbers, and RSVP labels and field backgrounds |
| White | `#FFFFFF` | `--color-white` | Navigation, primary button labels, footer text, and RSVP heading and focus outlines |
| Ink | `#000000` | `--color-ink` | Body text on light sections |
| Browser rose | `#BC8887` | — | Browser toolbar color set in the `theme-color` meta tag in [index.html](index.html) |

Use the existing variables when styling new sections or components. When the palette changes, update the CSS variables and this table together. Update the browser toolbar color in the HTML if that color changes.
