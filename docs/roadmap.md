# Roadmap

ForgeCast v0.1 is a working end-to-end MVP: design a scene, save it, build a
rundown, take it on air, key it over video. The roadmap below grows it into
a full production stack, ordered by what unblocks real shows fastest.

## v0.2 — production hardening

- [ ] SQLite persistence option for scenes and rundowns (same REST API).
- [ ] User accounts + roles for Studio/Control (designer vs operator).
- [ ] Multi-view Control: two independent output channels (e.g. program +
    preview) from one engine.
- [ ] Image layer uploads directly from the Studio via the MAM API.
- [ ] Scene versioning: keep last N revisions per scene, restore from Control.

## v0.3 — richer graphics

- [ ] New layer types: `svg` (inline vector with templating), `list`
    (dynamically sized rows for standings/results), `clock` (time/countdown).
- [ ] Data-driven takes: `POST /api/take` accepts `dataFrom: { url }` so
    scenes populate from JSON endpoints (scores, polls, weather feeds).
- [ ] Per-layer sequencing (staggered in/out delays) and looping animations.
- [ ] Transition presets when a new take replaces one already on air.

## v0.4 — integration

- [ ] MOS-compatible gateway for full newsroom system integration
    (item substitution, running orders).
- [ ] WebRTC/WHIP output of the composited stage, for setups that cannot
    use a browser source.
- [ ] Plugin system: sandboxed custom layer renderers loaded at runtime.
- [ ] Remote Control links: share a read-only rundown view on phones/tablets.

## v0.5 — toward a full suite

- [ ] GPU-accelerated 3D layers (WebGL) with camera moves.
- [ ] Virtual-set style: talent cutout (chroma) behind full-frame scenes.
- [ ] Multi-channel scheduling grid in Automation with calendar UI.
- [ ] Headless render service: render a scene to a PNG/MP4 for socials.

## Non-goals (for now)

- Built-in video switching/mixing — dedicated switcher tools do this better;
  ForgeCast focuses on graphics and hands compositing to your production
  tool via browser sources or WebRTC.

Feedback shapes this list — open an issue with the label `roadmap` to argue
for (or against) any of these.
