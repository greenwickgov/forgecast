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
| `map`     | US-states election cartogram | `demColor`, `repColor`, `indColor`, `libColor`, `grnColor`, `tossColor`, `tileGap`, `radius`, `legend`, `legendSize` (state data in layer `data`, highlight in `focus`) |
| `seats`   | parliament hemicycle | `rows`, `legend`, `legendSize`, `legendColor`, `showMajority`, `centerLabel`, `centerSize`, `centerColor` (party data in layer `data`) |
| `evbar`   | electoral-votes / seats scale | `trackBg`, `barH`, `radius`, `labelSize`, `textColor`, `markerColor`, `showEnds`, `showMarker`; threshold in layer `target`, full scale in `total`, marker label in `targetLabel` |
| `results` | race result rows | `size`, `nameW`, `gap`, `trackBg`, `nameColor`, `pctW`, `pctColor`, `votesW`, `votesColor`, `votesSuffix`, `showPct`, `showVotes`, `winColor` (rows in layer `data`) |
| `donut`   | percentage gauge | `color`, `trackColor`, `thickness`, `centerSize`, `centerColor`, `subSize`, `label`, `labelSize`, `sub` — value in layer `value`, live-patchable like `progress` |
| `shape`   | vector shape | `bg` (fill / stroke), `strokeWidth`; kind in layer `shape`: `triangle`, `diamond`, `star`, `line`, `arrow`, `ring`, `check` |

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
| `src`      | image URL, supports `{{field}}` (an empty src renders an IMAGE placeholder, never a broken icon) |
| `value`    | progress / donut fill percentage 0–100; number or `{{field}}`. The fill animates on take and can be changed live via the patch API |
| `data`     | map / seats / evbar / results compact data string, supports `{{field}}` — see below |
| `focus`    | map layers: state abbreviation(s) to ring-highlight, supports `{{field}}` |
| `target` / `total` / `targetLabel` | evbar layers: win threshold (270), full scale (538) and the marker chip text |
| `shape`    | shape layers: which kind to draw |

### 3D tilt and extruded text (any layer)

Any layer can be tilted in perspective for the studio-video-wall look:
`style.rx` / `style.ry` are degrees of rotateX / rotateY applied inside a
`perspective(1200px)` transform, stacked on top of the regular 2D `rotation`.
Text layers can additionally set `style.extrude: true` (with optional
`style.extrudeDepth` and `style.extrudeColor`) to render a broadcast-style
3D extruded title.

## Election widget data formats

The election layers take compact operator-friendly strings (every one of
them may contain `{{field}}` placeholders so the Control room drives them):

| Layer  | `data` format | Example |
| ------ | ------------- | ------- |
| `map`    | `AB:party` per state, `;`-separated. UPPERCASE party = called (solid), lowercase = leading (dimmed), `T` = toss-up. `AB` is any of the 50 states + DC | `AZ:T;CA:D;TX:R;ga:r` |
| `seats`  | `NAME:seats:#color` per party, `;`-separated, drawn left→right in order | `LIB:160:#d21f2b;CON:119:#1b3a70` |
| `evbar`  | same format as `seats`; segments are drawn to scale against `total` with a marker at `target` | `DEM:268:#2e5fce;REP:213:#d0342c` |
| `results`| one row per line: `Name\|Party\|pct\|votes\|#color\|won` — `won` = `1` adds a green ✓ | `MORGAN\|DEM\|51.2\|268\|#2e5fce\|1` |

The Studio palette adds matching buttons (Map, Seats, EV Bar, Results,
Donut, Shape+) and the template gallery ships a full election-night suite:
US map board, state results detail, EV counter, winner projection,
head-to-head, 3D intro, parliament seat count, leaders wall, turnout gauge,
plus a dedicated **Election Overlays** category for playout over live video:
election strap, race-call banner, results ticker, exit poll panel, swing
meter, district result bug, ballot measure result, too-close-to-call strap,
precincts reporting bug, analyst strap, EV road strip, seat count strip,
a 3D winner reveal and a 3D battleground map screen.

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

More examples live in `packages/scene-format/examples/`; the full starter
pack (news + election) lives in `packages/scene-format/templates.js` and is
seeded into the store at boot — the engine adds any template that is missing
from the store on every start, so upgrades deliver new scenes without
touching the ones you have edited.
