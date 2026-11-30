# Contributing to ForgeCast

Thanks for helping build an open broadcast graphics stack. Any contribution —
bug fixes, new scene layer types, docs, translations — is welcome.

## Development setup

```bash
git clone https://github.com/greenwickgov/forgecast
cd forgecast
npm install      # installs workspace dependencies (only `ws` is required)
npm test         # unit tests (node:test)
npm start        # engine on http://localhost:8000
```

Open `/studio` to design a scene, `/control` to drive playout and
`/overlay` in a second window to watch the output.

## Repository layout

```
packages/scene-format   shared scene JSON schema, validator, examples
apps/engine             playout server: REST + WebSocket, on-air overlay host
apps/studio             scene designer (no-build web app)
apps/control            rundown & playout operator UI
apps/newsroom           rundown store that publishes to the engine
apps/mam                media asset library
apps/automation         time/interval driven take triggers
```

## Ground rules

- Node.js 18+ and plain CommonJS on the server; no-build vanilla JS in the
  browser apps. Keep it that way so the suite stays easy to audit and embed.
- The scene JSON format is the contract between apps. If you extend it,
  update `packages/scene-format` (schema + validator) and
  `docs/scene-format.md` in the same PR, and add tests.
- Add or extend unit tests in `apps/engine/test/` for anything the validator
  or playout state machine does.
- Keep browser-side rendering deterministic: the overlay must survive
  reconnects and hard-replaces the current graphic on every take.

## Submitting changes

1. Fork and create a feature branch.
2. Make your change with focused commits.
3. Run `npm test` and do a manual smoke pass (studio → save → control → take).
4. Open a pull request describing what changed and why.

## Reporting issues

Include your Node version, browser, minimal reproduction (a scene JSON is
often enough) and the engine console output.
