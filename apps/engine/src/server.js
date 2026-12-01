'use strict';

/**
 * ForgeCast Engine server.
 *
 * One process, three jobs:
 *   1. Scene store        — CRUD for scene JSON documents (data/scenes.json)
 *   2. Playout API        — cue / take / out / clear / rundown over REST
 *   3. Overlay host       — serves the on-air page and pushes render
 *                           commands to connected browser sources over WS
 *
 * It also serves the Studio (designer) and Control (rundown) web apps,
 * so the whole MVP runs from this single process:
 *
 *   npm start   →   http://localhost:8000
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const { PlayoutState } = require('./state');
const {
  validateScene,
  renderTemplate,
  normalizeScene,
  applyPatches,
  templates,
} = require('@forgecast/scene-format');

const PORT = Number(process.env.PORT || 8000);
const ENGINE_ROOT = path.join(__dirname, '..');           // apps/engine
const APPS_ROOT = path.join(ENGINE_ROOT, '..');           // apps/
const REPO_ROOT = path.join(APPS_ROOT, '..');             // repo root

// ---------------------------------------------------------------------------
// Scene store (JSON file persistence)
// ---------------------------------------------------------------------------

const DATA_DIR = path.join(ENGINE_ROOT, 'data');
const SCENES_FILE = path.join(DATA_DIR, 'scenes.json');

let scenes = {};

function saveScenes() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SCENES_FILE, JSON.stringify(scenes, null, 2));
}

function loadScenes() {
  try {
    scenes = JSON.parse(fs.readFileSync(SCENES_FILE, 'utf8'));
    return;
  } catch {
    scenes = {};
  }
  // First run: seed the store with the bundled example scenes.
  const examplesDir = path.join(REPO_ROOT, 'packages', 'scene-format', 'examples');
  try {
    for (const f of fs.readdirSync(examplesDir)) {
      if (!f.endsWith('.json')) continue;
      const scene = normalizeScene(JSON.parse(fs.readFileSync(path.join(examplesDir, f), 'utf8')));
      scenes[scene.id] = scene;
    }
    saveScenes();
  } catch (err) {
    console.warn('[engine] could not seed example scenes:', err.message);
  }
}

/**
 * Seed any bundled template scene that is missing from the store (runs on
 * every boot, so engine upgrades add new templates — like the election
 * pack — without touching scenes the user has already edited).
 */
function seedTemplates() {
  if (!templates || !Array.isArray(templates.TEMPLATES)) return 0;
  let added = 0;
  for (const t of templates.TEMPLATES) {
    if (!t || !t.id || typeof t.make !== 'function') continue;
    if (!scenes[t.id]) {
      try {
        scenes[t.id] = normalizeScene(t.make(t.id));
        added += 1;
      } catch (err) {
        console.warn(`[engine] could not seed template ${t.id}:`, err.message);
      }
    }
  }
  if (added) saveScenes();
  return added;
}

// ---------------------------------------------------------------------------
// Playout
// ---------------------------------------------------------------------------

const playout = new PlayoutState();
let clearTimer = null;
let rundown = { items: [], index: 0 }; // last rundown loaded via /api/rundown
// Live-patched copy of the scene currently on air (progress values, text
// fixes pushed via /api/patch). Reset on every take/clear/out.
let onAirRuntime = null;

function scheduleAutoOut(scene) {
  if (clearTimer) clearTimeout(clearTimer);
  clearTimer = null;
  const seconds = Number(scene && scene.duration) || 0;
  if (seconds > 0) clearTimer = setTimeout(doClear, seconds * 1000);
}

function doTake(sceneId, data) {
  const scene = scenes[sceneId];
  if (!scene) return false;
  const resolved = { ...scene };
  // Pre-resolve text so docs stay honest about what was sent on air.
  playout.take(sceneId, data || {});
  scheduleAutoOut(scene);
  onAirRuntime = JSON.parse(JSON.stringify(scene));
  broadcast({ type: 'take', scene: resolved, data: data || {} });
  return true;
}

/** Broadcast playout state plus the live-patched scene for late joiners. */
function broadcastState() {
  broadcast({ type: 'state', state: playout.toJSON(), onAirScene: onAirRuntime });
}

/**
 * Live playout patch: nudge progress bar values (or fix text) on the scene
 * that is on air, without re-taking it. Body: { sceneId?, patches: [...] }.
 */
function doPatch(sceneId, patches) {
  if (!onAirRuntime) return { ok: false, status: 409, error: 'nothing on air' };
  if (sceneId && sceneId !== onAirRuntime.id) {
    return { ok: false, status: 409, error: `scene ${sceneId} is not on air` };
  }
  const result = applyPatches(onAirRuntime, patches);
  if (!result.applied) return { ok: false, status: 400, error: 'no applicable patches' };
  onAirRuntime = result.scene;
  broadcast({ type: 'patch', sceneId: onAirRuntime.id, patches: Array.isArray(patches) ? patches : [] });
  broadcastState();
  return { ok: true, applied: result.applied, sceneId: onAirRuntime.id };
}

function doClear() {
  if (clearTimer) clearTimeout(clearTimer);
  clearTimer = null;
  playout.clear();
  onAirRuntime = null;
  broadcast({ type: 'clear' });
}

function doOut() {
  if (clearTimer) clearTimeout(clearTimer);
  clearTimer = null;
  playout.clear();
  onAirRuntime = null;
  broadcast({ type: 'out' }); // overlay plays its out-transition
}

// ---------------------------------------------------------------------------
// WebSocket (overlay + dashboard clients)
// ---------------------------------------------------------------------------

const wss = new WebSocketServer({ noServer: true });
const clients = new Set();

function broadcast(msg) {
  const payload = JSON.stringify(msg);
  for (const ws of clients) {
    if (ws.readyState === ws.OPEN) ws.send(payload);
  }
}

// ---------------------------------------------------------------------------
// Static files (dashboard, overlay, studio, control)
// ---------------------------------------------------------------------------

const STATIC = {
  '/': path.join(ENGINE_ROOT, 'public', 'index.html'),
  '/index.html': path.join(ENGINE_ROOT, 'public', 'index.html'),
  '/overlay': path.join(ENGINE_ROOT, 'public', 'overlay', 'index.html'),
  '/overlay/': path.join(ENGINE_ROOT, 'public', 'overlay', 'index.html'),
  '/overlay/index.html': path.join(ENGINE_ROOT, 'public', 'overlay', 'index.html'),
  '/overlay/renderer.js': path.join(ENGINE_ROOT, 'public', 'overlay', 'renderer.js'),
  '/studio': path.join(APPS_ROOT, 'studio', 'index.html'),
  '/studio/': path.join(APPS_ROOT, 'studio', 'index.html'),
  '/studio/index.html': path.join(APPS_ROOT, 'studio', 'index.html'),
  '/studio/app.js': path.join(APPS_ROOT, 'studio', 'app.js'),
  '/studio/style.css': path.join(APPS_ROOT, 'studio', 'style.css'),
  '/studio/templates.js': path.join(REPO_ROOT, 'packages', 'scene-format', 'templates.js'),
  '/studio/templates-news.js': path.join(REPO_ROOT, 'packages', 'scene-format', 'templates-news.js'),
  '/studio/templates-boards-a.js': path.join(REPO_ROOT, 'packages', 'scene-format', 'templates-boards-a.js'),
  '/studio/templates-boards-b.js': path.join(REPO_ROOT, 'packages', 'scene-format', 'templates-boards-b.js'),
  '/studio/templates-overlays-a.js': path.join(REPO_ROOT, 'packages', 'scene-format', 'templates-overlays-a.js'),
  '/studio/templates-overlays-b.js': path.join(REPO_ROOT, 'packages', 'scene-format', 'templates-overlays-b.js'),
  '/studio/templates-general.js': path.join(REPO_ROOT, 'packages', 'scene-format', 'templates-general.js'),
  '/control': path.join(APPS_ROOT, 'control', 'index.html'),
  '/control/': path.join(APPS_ROOT, 'control', 'index.html'),
  '/control/index.html': path.join(APPS_ROOT, 'control', 'index.html'),
  '/control/app.js': path.join(APPS_ROOT, 'control', 'app.js'),
  '/control/style.css': path.join(APPS_ROOT, 'control', 'style.css'),
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

// ---------------------------------------------------------------------------
// HTTP server
// ---------------------------------------------------------------------------

function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}

function readBody(req, limit = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('payload too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJson(req) {
  const raw = await readBody(req);
  if (!raw.length) return {};
  return JSON.parse(raw.toString('utf8'));
}

async function handleApi(req, res, pathname) {
  const method = req.method;

  // ---- scenes ----
  if (pathname === '/api/scenes' && method === 'GET') {
    return json(res, 200, scenes);
  }
  if (pathname === '/api/scenes' && method === 'POST') {
    const scene = await readJson(req);
    const v = validateScene(scene);
    if (!v.ok) return json(res, 400, { errors: v.errors });
    scenes[scene.id] = normalizeScene(scene);
    saveScenes();
    return json(res, 201, scenes[scene.id]);
  }

  const sceneMatch = pathname.match(/^\/api\/scenes\/([^/]+)$/);
  if (sceneMatch) {
    const id = decodeURIComponent(sceneMatch[1]);
    if (method === 'GET') {
      return scenes[id] ? json(res, 200, scenes[id]) : json(res, 404, { error: 'scene not found' });
    }
    if (method === 'PUT') {
      const scene = await readJson(req);
      scene.id = id;
      const v = validateScene(scene);
      if (!v.ok) return json(res, 400, { errors: v.errors });
      scenes[id] = normalizeScene(scene);
      saveScenes();
      return json(res, 200, scenes[id]);
    }
    if (method === 'DELETE') {
      if (!scenes[id]) return json(res, 404, { error: 'scene not found' });
      delete scenes[id];
      saveScenes();
      return json(res, 200, { ok: true });
    }
  }

  // ---- playout ----
  if (pathname === '/api/state' && method === 'GET') {
    return json(res, 200, { ...playout.toJSON(), wsClients: clients.size, rundown });
  }
  if (pathname === '/api/cue' && method === 'POST') {
    const { sceneId } = await readJson(req);
    if (!scenes[sceneId]) return json(res, 404, { error: 'unknown scene' });
    return json(res, 200, playout.cue(sceneId));
  }
  if (pathname === '/api/take' && method === 'POST') {
    const body = await readJson(req);
    const ok = doTake(body.sceneId, body.data);
    return ok ? json(res, 200, playout.toJSON()) : json(res, 404, { error: 'unknown scene' });
  }
  if (pathname === '/api/out' && method === 'POST') {
    doOut();
    return json(res, 200, playout.toJSON());
  }
  if (pathname === '/api/clear' && method === 'POST') {
    doClear();
    return json(res, 200, playout.toJSON());
  }
  if (pathname === '/api/patch' && method === 'POST') {
    const body = await readJson(req);
    const r = doPatch(body.sceneId, body.patches);
    return r.ok ? json(res, 200, r) : json(res, r.status, { error: r.error });
  }

  // ---- rundown (newsroom / control hand-off) ----
  if (pathname === '/api/rundown' && method === 'GET') {
    return json(res, 200, rundown);
  }
  if (pathname === '/api/rundown' && method === 'POST') {
    const body = await readJson(req);
    rundown = { items: Array.isArray(body.items) ? body.items : [], index: 0 };
    return json(res, 200, rundown);
  }
  if (pathname === '/api/next' && method === 'POST') {
    const item = rundown.items[rundown.index];
    if (!item) return json(res, 400, { error: 'rundown exhausted' });
    rundown.index += 1;
    const ok = doTake(item.sceneId, item.data);
    return ok ? json(res, 200, playout.toJSON()) : json(res, 404, { error: `unknown scene: ${item.sceneId}` });
  }

  // ---- misc ----
  if (pathname === '/api/health') {
    return json(res, 200, { ok: true, scenes: Object.keys(scenes).length, wsClients: clients.size });
  }

  return json(res, 404, { error: 'not found' });
}

const server = http.createServer(async (req, res) => {
  let pathname = '/';
  try {
    pathname = new URL(req.url, `http://${req.headers.host || 'localhost'}`).pathname;
  } catch {
    /* fall through with default */
  }

  try {
    if (pathname.startsWith('/api/')) return await handleApi(req, res, pathname);

    const file = STATIC[pathname];
    if (file && fs.existsSync(file)) {
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found. Try /studio, /control or /overlay');
  } catch (err) {
    json(res, 500, { error: String(err.message || err) });
  }
});

server.on('upgrade', (req, socket, head) => {
  let pathname = '/';
  try {
    pathname = new URL(req.url, 'http://localhost').pathname;
  } catch {
    /* ignore */
  }
  if (pathname !== '/ws') {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    clients.add(ws);
    ws.on('close', () => clients.delete(ws));
    ws.on('message', (raw) => {
      // Clients only send hello/heartbeat; anything else is ignored.
      try {
        const msg = JSON.parse(String(raw));
        if (msg.type === 'hello') broadcast({ type: 'peers', count: clients.size });
      } catch {
        /* ignore malformed */
      }
    });
    ws.send(JSON.stringify({ type: 'state', state: playout.toJSON(), onAirScene: onAirRuntime }));
  });
});

// Start ---------------------------------------------------------------------

loadScenes();
seedTemplates();
playout.on('change', () => broadcastState());

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`[engine]  http://localhost:${PORT}          dashboard`);
    console.log(`[engine]  http://localhost:${PORT}/studio    designer`);
    console.log(`[engine]  http://localhost:${PORT}/control   rundown playout`);
    console.log(`[engine]  http://localhost:${PORT}/overlay   on-air output (browser source)`);
    console.log(`[engine]  ${Object.keys(scenes).length} scene(s) loaded`);
  });
}

// Exported for tests and for embedding (renderTemplate re-exported so apps
// can share one import).
module.exports = { server, playout, doTake, doClear, doOut, doPatch, renderTemplate };
