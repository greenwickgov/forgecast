# ForgeCast

**An open-source broadcast graphics suite.**

ForgeCast covers the core loop of professional broadcast graphics with
original, MIT-licensed code: **design** templates in a web studio, **control**
them from a rundown app, and **play them out** as a keyed overlay over your
program video — on air in minutes, with nothing proprietary in the chain.

It is an independent project inspired by the product category of commercial
broadcast graphics stacks (real-time render engines, template designers,
playout control clients, newsroom connectors, media managers). ForgeCast is
not affiliated with, endorsed by, or derived from any commercial vendor, and
contains no third-party proprietary code.

```
┌──────────┐   ┌──────────┐   ┌─────────────────────────────────────┐
│  Studio  │   │ Control  │   │          Engine (port 8000)         │
│ design   │──▶│ rundown  │──▶│ REST/WS ▸ playout state ▸ overlay   │
│ scenes   │   │ & playout│   │                    ▸ on-air page    │
└──────────┘   └──────────┘   └─────────────────────────────────────┘
                      ▲ browser source (keyed over video)
               Newsroom ▸ MAM ▸ Automation companion services
```

## Modules

| Module | Path | What it does |
| ------ | ---- | ------------ |
| **Engine** | `apps/engine` | Playout server: scene store, playout state machine, REST + WebSocket control API, and the on-air overlay page you add as a browser source. |
| **Studio** | `apps/studio` | Canva-style scene designer: drag, resize and rotate layers on a 1920×1080 canvas, snap guides, undo/redo, broadcast templates (news straps, breaking banners, tickers, live clocks, live poll bars) plus a full election-night suite (US map cartogram, state results, EV counter, winner projections, parliament seat arcs, turnout gauges, 3D intros, race-call straps), auto-shrink text, image uploads with a persistent uploads panel (button, drag-and-drop, thumbnails, progress bars), vector shapes, 3D layer tilt and extruded text, text presets, stage alignment tools, quick color swatches, and a live animation preview through the same renderer used on air. |
| **Control** | `apps/control` | Operator app: rundown list, per-item field editing, CUE / TAKE / OUT / CLEAR / NEXT transport, on-air status badge, live on-air preview panel, and live progress-bar sliders that nudge graphics on air without re-taking. |
| **Scene format** | `packages/scene-format` | The JSON contract shared by every app: schema, validator, template resolver, example scenes. |
| **Newsroom** | `apps/newsroom` | Rundown store that publishes rundowns to the engine — the hand-off point for newsroom-style workflows. |
| **MAM** | `apps/mam` | Minimal media asset library: upload images/clips, browse, serve by URL for use in scenes. |
| **Automation** | `apps/automation` | Scheduled/interval-driven takes (top-of-hour bugs, looping promos). |

## Quickstart

Requires Node.js 18+.

```bash
git clone https://github.com/greenwickgov/forgecast
cd forgecast
npm install
npm start
```

Then:

| URL | Purpose |
| --- | ------- |
| `http://localhost:8000/` | Engine dashboard (status, links) |
| `http://localhost:8000/studio` | Design scenes |
| `http://localhost:8000/control` | Build a rundown, drive playout |
| `http://localhost:8000/overlay` | **On-air output** — add as browser source |

Go on air in 60 seconds:

1. In OBS (or vMix/any compositor with browser sources), add a **Browser
   Source** pointing at `http://<engine-host>:8000/overlay`, sized to your
   canvas. The page background is transparent — graphics key straight over
   your video. Late-joining sources automatically restore whatever is on air.
2. Open `/studio`, pick a broadcast template (news headline strap, breaking
   banner, guest title…), drag/resize/edit anything — it works like a
   news-graphics Canva. Hit **Save**.
3. Open `/control`, add the scene to the rundown, edit the fields (headline,
   ticker, brand…), hit **TAKE**. Watch the staggered build play in — in OBS,
   in the Control preview panel, and in the Studio preview. Scenes with
   progress bars (try **Poll Results Panel**) grow **Live graphics** sliders
   once on air — drag them and the bars move without a re-take.

The engine seeds thirty-one broadcast templates on first run — a news pack
(an ABC News Australia-style headline strap with white strap, brand chip,
live clock and scrolling ticker, plus a live poll panel with animated
progress bars) and a full **election-night pack**: a CNN-style war-room map
board with the 50-state cartogram and the 270-to-win counter, state results
detail, a winner projection card, a head-to-head split, a 3D title intro,
parliament seat-count arcs, a leaders studio wall, turnout gauges, and a
dedicated election-overlay set for playing over live video — exit poll
panel, swing meter, district result bug, ballot measure YES/NO bars,
too-close-to-call strap, precincts reporting donut, analyst strap, EV road
strip, seat count strip, a 3D winner reveal and a 3D battleground map
screen. Demo defaults use
fictional candidates and clearly synthetic numbers; the ABC homage is for
demo purposes — broadcaster marks belong to their owners, so swap the brand
field for your own before going to air.

Docker instead of npm:

```bash
docker compose up
# engine :8000 · newsroom :8010 · mam :8020 · automation :8030
```

## Scene format in one minute

A scene is JSON: editable **fields** an operator fills, plus a **layer
stack** on a fixed 1920×1080 stage, with fade/slide/pop animations in and
out (with per-layer entrance delays), rotation, and seven layer types:
`rect`, `ellipse`, `text`, `image`, `clock` (live station time), `ticker`
(seamless marquee) and `progress` (label + animated fill bar that the
Control room can drive live on air).

```json
{
  "id": "lower-third-basic",
  "name": "Lower Third — Basic",
  "kind": "lower-third",
  "fields": [{ "key": "name", "label": "Name", "default": "Alex Rivera" }],
  "layers": [
    { "type": "rect",  "z": 2, "geometry": { "x": 94, "y": 880, "w": 520, "h": 120 },
      "style": { "bg": "#0f172acc", "radius": 6 },
      "anim": { "in": { "type": "slide", "dir": "right", "ms": 450 } } },
    { "type": "text",  "z": 3, "geometry": { "x": 124, "y": 884, "w": 470, "h": 58 },
      "style": { "size": 42, "color": "#ffffff", "weight": 700 },
      "content": "{{name}}",
      "anim": { "in": { "type": "slide", "dir": "right", "ms": 550 } } }
  ]
}
```

Ticker scenes, full-frames and walls use the same document with `kind: "ticker"` +
a `ticker` block (marquee bar) or more layers. Full spec:
[docs/scene-format.md](docs/scene-format.md).

## Driving it from code

Everything the UIs do is plain REST/WS ([docs/api.md](docs/api.md)):

```bash
curl -s -X POST http://localhost:8000/api/take \
  -H 'Content-Type: application/json' \
  -d '{"sceneId":"lower-third-basic","data":{"name":"Ada Lovelace","title":"Engine Analyst"}}'
curl -s -X POST http://localhost:8000/api/out
```

The WebSocket protocol pushes `{ type: "take", scene, data }`, live
`patch` (progress/text fixes on air), `out` and `clear` to every connected
overlay, so any client — newsroom system, scheduler, chat bot — can drive
the same output.

## Repository layout

```
packages/scene-format      scene schema, validator, examples
apps/engine                playout server, REST/WS API, overlay host
apps/studio                scene designer (no-build web app)
apps/control               rundown & playout operator UI
apps/newsroom              rundown store + engine publisher
apps/mam                   media asset library
apps/automation            scheduled takes
docs/                      architecture, scene format, API, roadmap
```

## Status & roadmap

v0.2 ships the full graphics loop plus the Canva-style Studio editor and
broadcast-style templates. See [docs/roadmap.md](docs/roadmap.md) for what's
next: SQLite persistence, multi-channel output, data-driven takes, a
MOS-compatible gateway, WebRTC/WHIP output and more.

## Contributing

PRs are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). Good first issues
are tagged `good first issue`; scene-format changes should always update the
schema, validator and docs together.

## License

[MIT](LICENSE) — free for broadcast, streaming, education, anything.
