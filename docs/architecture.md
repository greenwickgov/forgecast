# ForgeCast Architecture

## Design principles

1. **One interchange format.** Scenes are plain JSON documents. Every app
   reads and writes the same format, so components can be swapped, scripted
   or replaced independently.
2. **Zero-build web apps.** The browser apps are vanilla ES modules served
   as-is. No bundlers, no transpilation — the code you read is the code that
   runs.
3. **Browser-source rendering.** The on-air output is an HTML page meant to
   be added as a browser source in OBS, vMix, or any compositor that renders
   web content with alpha. The engine never touches video frames; compositing
   stays in your production tool.
4. **REST + WebSocket.** Control commands go over REST (auditable, curl-able),
   render commands fan out over WebSocket (instant, push-based).

## Component map

```
                        ┌──────────────────────────────────────────────┐
                        │                ForgeCast Engine              │
  Studio  ── REST ────▶ │  scene store ▸ playout state ▸ WS broadcast  │
 (designer)             │        ▲                │                    │
                        │        │                ▼                    │
  Control ── REST ────▶ │  rundown      /overlay  (browser source,     │
  (operator)            │  handoff       keyed over program video)     │
                        └──────────────────────────────────────────────┘
                             ▲                ▲                ▲
        Newsroom Connector ──┘   MAM ─────────┘   Automation ──┘
        (publish rundowns)      (media URLs)     (scheduled takes)
```

## Data flow: design → playout → screen

1. **Design.** The Studio edits a scene in memory and previews it locally by
   mounting the shared renderer. Saving PUTs the scene JSON to
   `PUT /api/scenes/:id`; the engine validates it (`packages/scene-format`)
   and persists it to `apps/engine/data/scenes.json`.
2. **Build the rundown.** The Control app lists saved scenes; the operator
   adds items and fills each item's field values. Rundowns live in
   localStorage on the operator's machine; the Newsroom Connector can push a
   full rundown to the engine instead (`POST /api/rundown`).
3. **Go on air.** `POST /api/take { sceneId, data }` updates the playout
   state machine and broadcasts `{ type: "take", scene, data }` to every
   connected overlay. Each overlay rebuilds its DOM on the 1920×1080 virtual
   stage and plays the layers' in-animations. `OUT` triggers out-animations;
   `CLEAR` removes instantly; scenes with `duration > 0` auto-out.
4. **Recovery.** Overlays reconnect automatically and receive current state
   on connect; a hard take always replaces whatever was on screen, so a
   mid-show reconnect cannot leave a stale graphic.

## Ports

| Service  | Default port | Environment |
| -------- | ------------ | ----------- |
| Engine   | 8000         | `PORT` |
| Newsroom | 8010         | `PORT`, `ENGINE_URL` |
| MAM      | 8020         | `PORT` |
| Automation | 8030       | `PORT`, `ENGINE_URL` |

## The renderer

`apps/engine/public/overlay/renderer.js` is loaded by both the overlay page
and the Studio preview, so what the designer sees is byte-identical to what
goes on air. It:

- injects its own stylesheet (stage, layers, keyframes) — no external CSS;
- scales a fixed 1920×1080 stage to any window with a CSS transform;
- supports rect / text / image layers, `{{field}}` substitution, and
  fade / slide / pop animations with direction and duration;
- implements ticker scenes as a bottom marquee bar with a label badge.

## Extending

- New layer types: extend `buildLayer` in the renderer, the validator in
  `packages/scene-format`, and the Studio inspector in the same change.
- Alternative outputs (e.g. streaming the stage): keep the WebSocket protocol
  intact and add a new consumer — the engine does not need to know.
- Persistent databases: `loadScenes`/`saveScenes` in the engine are the only
  storage seam; swap in SQLite or Postgres behind the same API.

## CI workflow

The GitHub Actions workflow lives at `docs/ci-workflow.yml`. Copy it to
`.github/workflows/ci.yml` to enable tests (Node 18/20/22) and an engine
smoke check on every push and pull request.
