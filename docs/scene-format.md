# ForgeCast Scene Format (v0.1)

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

- `content` and image `src` strings may reference fields with `{{key}}`.
- Unknown or empty fields render as empty strings — never raw placeholders.

## Layers

Geometry is expressed in pixels on a fixed **1920×1080** stage; the renderer
scales the stage to fit any window.

| Type    | Purpose      | Style keys |
| ------- | ------------ | ---------- |
| `rect`  | box / bar    | `bg` (CSS color), `radius`, `opacity` |
| `text`  | text block   | `size`, `weight`, `color`, `font`, `align` (`left/center/right`), `lineHeight` |
| `image` | fitted image | `fit` (`cover/contain/fill`); image URL in layer `src` |

Common layer keys:

| Key        | Description |
| ---------- | ----------- |
| `geometry` | `{ x, y, w, h }` |
| `z`        | draw order (higher on top) |
| `anim.in` / `anim.out` | `{ type: none\|fade\|slide\|pop, dir: left\|right\|up\|down, ms }` |
| `content`  | text content, supports `{{field}}` |
| `src`      | image URL, supports `{{field}}` |

## Ticker config

```json
{ "height": 84, "bg": "#b91c1c", "textColor": "#ffffff",
  "label": "LIVE", "labelColor": "#ffffff", "size": 40, "speed": 55,
  "text": "{{headline}}" }
```

`speed` is seconds per full marquee loop. When `text` is omitted, the value
of the scene's first field is used.

## Example

```json
{
  "id": "lower-third-basic",
  "name": "Lower Third — Basic",
  "kind": "lower-third",
  "duration": 0,
  "fields": [
    { "key": "name", "label": "Name", "type": "text", "default": "Alex Rivera" },
    { "key": "title", "label": "Title", "type": "text", "default": "Correspondent" }
  ],
  "layers": [
    { "type": "rect", "z": 1, "geometry": { "x": 80, "y": 880, "w": 14, "h": 120 },
      "style": { "bg": "#e11d48", "radius": 6 },
      "anim": { "in": { "type": "slide", "dir": "right", "ms": 400 },
                "out": { "type": "fade", "ms": 300 } } },
    { "type": "text", "z": 3, "geometry": { "x": 124, "y": 884, "w": 470, "h": 58 },
      "style": { "size": 42, "color": "#ffffff", "weight": 700, "align": "left" },
      "content": "{{name}}",
      "anim": { "in": { "type": "slide", "dir": "right", "ms": 550 },
                "out": { "type": "fade", "ms": 300 } } }
  ]
}
```

More examples live in `packages/scene-format/examples/`.
