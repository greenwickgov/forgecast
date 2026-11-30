# ForgeCast Scene Format (v0.2)

A **scene** is a JSON document describing one broadcast graphic. It is the
contract between the designer, the playout engine, the control app and any
external integrations. The canonical validator is `packages/scene-format`.

## Top-level keys

| Key        | Type     | Required | Description |
| ---------- | -------- | -------- | ----------- |
| `id`       | string   | yes      | Stable identifier, used in URLs and API calls. |
| `name`     | string   | yes      | Human-readable name shown in the UI. |
| `kind`     | string   | no       | `lower-third` (default), `full-frame`, `ticker`, `wall`. |
| `duration` | number   | no       | Seconds before auto-out. `0` = operator takes it out. |
| `fields`   | array    | no       | Editable fields the operator fills per take. |
| `layers`   | array    | yes*     | Layer stack, drawn bottom-up by `z`. *Required unless `kind: "ticker"`. |
| `ticker`   | object   | yes*     | Ticker configuration. *Required only for ticker scenes. |

## Fields

Each field: `{ key, label?, type?, default?, options? }` with
`type` ∈ `text | textarea | number | color | select`.

- `content`, ticker `text` and image `src` strings may reference fields with
  `{{key}}`.
- Unknown or empty fields render as empty strings — never raw placeholders.
- The Studio auto-adds a field whenever you type a new `{{token}}`.

## Layers

Geometry is expressed in pixels on a fixed **1920×1080** stage; the renderer
scales the stage to fit any window.

| Type      | Purpose        | Style keys |
| --------- | -------------- | ---------- |
| `rect`    | box / bar      | `bg` (CSS color), `radius`, `shadow`, `opacity` |
| `ellipse` | circle / oval  | `bg` (CSS color), `shadow`, `opacity` |
| `text`    | text block     | `size`, `weight`, `color`, `bg` (text-box fill), `font`, `align` (`left/center/right`), `valign` (`top/center/bottom`), `lineHeight`, `letterSpacing`, `padX`/`padY`, `radius`, `uppercase`, `italic`, `shadow`, `nowrap` (single line), `fitText` (default: auto-shrink to fit) |
| `image`   | fitted image   | `fit` (`cover/contain/fill`), `radius`, `shadow`; image URL in layer `src` |
| `clock`   | live clock     | `format` (`24h`/`12h`), `seconds`, `tz` (minutes east of UTC, blank = viewer local time) + any text style keys for the chip |
| `ticker`  | marquee band   | `bg`, `textColor`, `size`, `weight`, `speed` (px/s), `gap`, `label`, `labelBg`, `labelColor`, `radius`; text in layer `text` |
| `progress`| label + fill bar | `label` (left chip, `{{field}}` allowed), `labelColor`, `trackBg`, `fillBg`, `color`, `size`, `weight`, `radius`, `barH` (px), `gap`, `showPercent` |

Common layer keys:

| Key        | Description |
| ---------- | ----------- |
| `geometry` | `{ x, y, w, h }` |
| `z`        | draw order (higher on top) |
| `rotation` | degrees clockwise around the layer center (0–180) |
| `hidden`   | `true` hides the layer on air and in previews |
| `anim.in` / `anim.out` | `{ type: none\|fade\|slide\|pop, dir: left\|right\|up\|down, ms }` — `anim.in` also accepts `delay` (ms) for staggered broadcast builds |
| `content`  | text content, supports `{{field}}` |
| `text`     | ticker marquee text, supports `{{field}}` |
| `src`      | image URL, supports `{{field}}` |
| `value`    | progress fill percentage 0–100; number or `{{field}}`. The fill animates on take and can be changed live via the patch API |

Text layers auto-shrink their font until the content fits the box
(`style.fitText: false` to disable) — strap headlines never overflow.

## Live patches (progress bars, text fixes)

While a scene is on air you can nudge values without re-taking:

```bash
curl -s -X POST http://localhost:8000/api/patch \
  -H 'Content-Type: application/json' \
  -d '{ "patches": [
    { "index": 6, "value": 71 },
    { "index": 4, "content": "Corrected headline" }
  ] }'
```

`index` is the position in the scene's `layers` array. Progress bars animate
to the new value; text and ticker layers swap their text in place. The
Control room renders a slider for every progress bar in the selected item
once it is on air. Patches survive an overlay reconnect (the engine keeps
the patched scene and re-sends it to late joiners).

## Ticker config (legacy `kind: "ticker"` scenes)

```json
{ "height": 72, "bg": "#f4f6f9", "textColor": "#0b2340",
  "label": "LIVE", "labelBg": "#d21f2b", "labelColor": "#ffffff",
  "size": 34, "speed": 90, "text": "{{headline}}" }
```

`speed` is seconds per full marquee loop. When `text` is omitted, the value
of the scene's first field is used. For new scenes prefer a `ticker` **layer**,
which can sit anywhere on the stage (news straps combine one with a clock).

## Example

```json
{
  "id": "news-strap",
  "name": "News Headline Strap",
  "kind": "lower-third",
  "duration": 0,
  "fields": [
    { "key": "headline", "label": "Headline", "type": "text",
      "default": "Line between Chatswood and Sydenham now open to passengers" },
    { "key": "brand", "label": "Brand", "type": "text", "default": "ABC NEWS" }
  ],
  "layers": [
    { "type": "rect", "z": 2, "geometry": { "x": 60, "y": 866, "w": 1178, "h": 84 },
      "style": { "bg": "rgba(255,255,255,0.97)", "radius": 8, "shadow": true },
      "anim": { "in": { "type": "slide", "dir": "right", "ms": 420, "delay": 60 },
                "out": { "type": "fade", "ms": 250 } } },
    { "type": "text", "z": 3, "geometry": { "x": 104, "y": 866, "w": 1100, "h": 84 },
      "style": { "size": 40, "weight": 800, "color": "#0b2340", "padX": 20,
                 "valign": "center", "nowrap": true },
      "content": "{{headline}}",
      "anim": { "in": { "type": "slide", "dir": "right", "ms": 480, "delay": 180 },
                "out": { "type": "fade", "ms": 250 } } },
    { "type": "clock", "z": 4, "geometry": { "x": 1254, "y": 958, "w": 200, "h": 56 },
      "style": { "bg": "#1152a3", "color": "#ffffff", "size": 30,
                 "weight": 700, "align": "center", "radius": 8, "format": "24h" } }
  ]
}
```

More examples live in `packages/scene-format/examples/` — they double as the
templates the engine seeds into a fresh install.
