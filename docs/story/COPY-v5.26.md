# COPY v5.26 (card W7): task gate, waterfront-1d with a manager, renovation fixes, suburbs-2b trigger

Lands in: T4. Placeholders, filled by code: `{n}` whole count (`LAYER_GATES.rival.stars`), `{stars}` that many ★ marks, `{shop}` neighbourhood name, `{mult}` the renovation's income multiplier (2, 3 or 4), `{metal}` the `reno.metal.<level>` word.

## 1. Task gate (C221)
| key | text | placeholders | max rendered length |
| --- | --- | --- | --- |
| `task.gate.line` | Earn {n} stars in {shop} first | `{n}`, `{shop}` | 36 chars (task row, one line at 393 pt) |
| `task.gate.short` | {stars} {shop} | `{stars}`, `{shop}` | 14 chars (chip at 393 pt) |

## 2. waterfront-1d with a manager (S110)
| key | backdrop | cast | speaker | text | plays when |
| --- | --- | --- | --- | --- | --- |
| `scene.waterfront-1d.p3.managed.line1` | shop | marisol (neutral) | Captain Marisol | Skip counted this crowd twice, kid. Got two numbers. First time ever. | `waterfront-hire` seen; replaces `scene.waterfront-1d.p3.line1` |
| `scene.waterfront-1d.p3.managed.line2` | | | Captain Marisol | Keep them fed, and the pier is yours. Don’t tell Rosa that either. | `waterfront-hire` seen; replaces `scene.waterfront-1d.p3.line2` |

## 3. Renovation banners and plaque metal (S111)
| key | text |
| --- | --- |
| `reno.banner.1` | Bronze plaque in {shop}! {mult}x income |
| `reno.banner.2` | Silver plaque in {shop}! {mult}x income |
| `reno.banner.3` | Gold plaque in {shop}! {mult}x income |
| `reno.confirm.gains.2` | {metal} plaque by the door |
| `reno.metal.1` | Bronze |
| `reno.metal.2` | Silver |
| `reno.metal.3` | Gold |

## 4. Renovation reset line (S112)
| key | text |
| --- | --- |
| `reno.confirm.resets.head` | Starts over |
| `reno.confirm.resets.1` | Station levels go back to 1 |

## 5. suburbs-2b trigger (S113)
| key | value |
| --- | --- |
| `scene.suburbs-2b.trigger` | after suburbs-2 +135 s |

## 6. Where T4 puts it
| key | text | where T4 puts it |
| --- | --- | --- |
| `task.gate.line` | Earn {n} stars in {shop} first | `src/content/copy/home/chapters.ts`, next to `task.kind.win`; then `rivalGateShut` in `src/components/rewards-model.ts` reads it (drop the English fallback) |
| `task.gate.short` | {stars} {shop} | same file and function as `task.gate.line` |
| `scene.waterfront-1d.p3.managed.line1` | Skip counted this crowd twice, kid. Got two numbers. First time ever. | `src/content/cities/home/scenes/waterfront.ts`, waterfront-1d panel 3, line 1 when `waterfront-hire` is seen |
| `scene.waterfront-1d.p3.managed.line2` | Keep them fed, and the pier is yours. Don’t tell Rosa that either. | same panel, line 2 when `waterfront-hire` is seen |
| `reno.banner.1` | Bronze plaque in {shop}! {mult}x income | `src/content/copy/home/renovation.ts`, 1.4 Reward banners |
| `reno.banner.2` | Silver plaque in {shop}! {mult}x income | same |
| `reno.banner.3` | Gold plaque in {shop}! {mult}x income | same |
| `reno.confirm.gains.2` | {metal} plaque by the door | `src/content/copy/home/renovation.ts`, 1.2 Confirm screen; `{metal}` = `reno.metal.<level>` |
| `reno.metal.1` | Bronze | `src/content/copy/home/renovation.ts` (already there, keep) |
| `reno.metal.2` | Silver | same |
| `reno.metal.3` | Gold | same |
| `reno.confirm.resets.1` | Station levels go back to 1 | `src/content/copy/home/renovation.ts`, 1.2 Confirm screen, under `reno.confirm.resets.head` (already there, keep) |
| `scene.suburbs-2b.trigger` | after suburbs-2 +135 s | no code change: `src/content/cities/home/scenes/suburbs.ts:123` already says 135 |
