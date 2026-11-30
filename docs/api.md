# ForgeCast API

## Engine (default `http://localhost:8000`)

### REST

| Method | Path                | Description |
| ------ | ------------------- | ----------- |
| GET    | `/api/scenes`       | Scene store as `{ id: scene }`. |
| POST   | `/api/scenes`       | Create/overwrite a scene (body: scene JSON). |
| GET    | `/api/scenes/:id`   | One scene. |
| PUT    | `/api/scenes/:id`   | Create/update; body `id` is ignored, path wins. |
| DELETE | `/api/scenes/:id`   | Remove a scene. |
| GET    | `/api/state`        | Playout state + connected overlay count + loaded rundown. |
| POST   | `/api/cue`          | `{ sceneId }` — arm a scene. |
| POST   | `/api/take`         | `{ sceneId, data? }` — put it on air now. |
| POST   | `/api/out`          | Play out-transition animations. |
| POST   | `/api/clear`        | Remove the graphic immediately. |
| POST   | `/api/patch`        | `{ sceneId?, patches }` — live-edit the scene on air (progress `value`, text `content`/`text`). No re-take. |
| GET    | `/api/rundown`      | Rundown currently loaded in the engine. |
| POST   | `/api/rundown`      | `{ items: [{ sceneId, data }] }` — load a rundown. |
| POST   | `/api/next`         | Take the next rundown item. |
| GET    | `/api/health`       | `{ ok, scenes, wsClients }`. |

Validation errors return `400 { errors: [...] }` from the scene store.

### WebSocket (`/ws`)

Server → clients:

| Message  | Payload | Notes |
| -------- | ------- | ----- |
| `state`  | `{ status, cued, onAir, onAirScene? }` | On connect and on every transition; `onAirScene` is the live-patched scene for late joiners. |
| `take`   | `{ scene, data }` | Overlay renders the scene with resolved data. |
| `patch`  | `{ sceneId, patches }` | Overlay applies progress/text changes in place. |
| `out`    | — | Overlay plays out-animations, then removes the graphic. |
| `clear`  | — | Overlay removes the graphic instantly. |
| `peers`  | `{ count }` | Connection bookkeeping. |

Clients may send `{ type: "hello", client: "overlay" }`; other messages are
ignored.

### curl quickstart

```bash
curl -s http://localhost:8000/api/scenes | jq keys
curl -s -X POST http://localhost:8000/api/take \
  -H 'Content-Type: application/json' \
  -d '{"sceneId":"lower-third-basic","data":{"name":"Ada Lovelace","title":"Analyst Engines"}}'
curl -s -X POST http://localhost:8000/api/patch \
  -H 'Content-Type: application/json' \
  -d '{"patches":[{"index":0,"content":"Breaking: Ada Lovelace named CEO"}]}'
curl -s -X POST http://localhost:8000/api/out
```

## Newsroom Connector (`:8010`)

| Method | Path                      | Description |
| ------ | ------------------------- | ----------- |
| GET    | `/rundowns`               | List rundowns. |
| POST   | `/rundowns`               | `{ name }` — create. |
| GET    | `/rundowns/:id`           | One rundown. |
| POST   | `/rundowns/:id/items`     | `{ sceneId, data }` — append an item. |
| POST   | `/rundowns/:id/publish`   | Push items to the engine rundown. |
| GET    | `/health`                 | Liveness. |

## MAM (`:8020`)

| Method | Path             | Description |
| ------ | ---------------- | ----------- |
| GET    | `/media`         | List assets. |
| PUT    | `/media/:name`   | Upload raw bytes (any image/video type). |
| GET    | `/media/:name`   | Serve an asset. |
| DELETE | `/media/:name`   | Delete an asset. |

Uploaded assets are reachable at `http://localhost:8020/media/<name>` — paste
that URL into an image layer in the Studio.

## Automation (`:8030`)

| Method | Path          | Description |
| ------ | ------------- | ----------- |
| GET    | `/schedule`   | Current schedule with last-fired timestamps. |
| POST   | `/schedule`   | Add `{ sceneId, data?, everySec? , at? }` (`at` = `"HH:MM"`). |
| POST   | `/run/:id`    | Fire an entry immediately. |
