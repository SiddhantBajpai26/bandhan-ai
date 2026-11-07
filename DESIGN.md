# Design — Bandhan AI

**Frozen.** The current source is the design reference. Use existing tokens and components; never hardcode colours, fonts or spacing. Details: `CLAUDE_CODE_HANDOFF.md` §4.

## Brand
- Name: **Bandhan AI** (never WedFlow in UI).
- Logo: `src/assets/bandhan-logo.png`, icon `bandhan-icon.png`, rendered by `BrandLogo.tsx`. Don't redraw.

## Colours (use tokens from `source/src/styles.css`)
| Role | Hex | Token |
|---|---|---|
| Maroon (primary) | `#6A0D36` | `--primary`, `--ring` |
| Gold | `#D4A24A` | `--gold` |
| Cream (background) | `#FFF6EC` | `--background` |
| Rose | `#B23A48` | `--rose` |
| Also | | `--card`, `--secondary`, `--muted`, `--accent`, `--border`, `--destructive` |

Status colours must stay distinct and always carry a text label: **Conflict** red · **At Risk** amber · **On Track** green · **Blocked** muted · **Delayed** orange (`StatusBadge.tsx`).

## Type
**Inter** everywhere (body and headings; `--font-serif` also resolves to Inter). Ignore the old Playfair/Hindi font declarations. Fonts load via `<link>` in `__root.tsx`, not CSS `@import`.

## Shape and spacing
- Radius base `--radius: 0.875rem` (sm/md/lg/xl derived). Keep existing shadows and spacing.
- Components: only `src/components/ui` primitives (Button, Input, Dialog, Select, Slider, DatePicker, InputOTP, Card, ...). New screens copy the patterns of the nearest existing screen.
- Plain hand pointer on clickables; no animated cursor.

## Media
- Homepage videos in order: `indian_couple_celebration` → `indian_western_wedding` → `haldi_celebration`. Login only: `indian_wedding_dance`. Files in `source/public/videos/`.
- Don't replace or regenerate approved photos. Keep the dark hero video scrim; no frosted panel.

## Accessibility
Semantic labels, keyboard flow, readable contrast, reduced-motion respected, no overflow at 1280 / ~1075 / tablet / 390 / 360 widths.
