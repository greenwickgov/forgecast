'use strict';

/**
 * ForgeCast Newsroom Connector
 *
 * Holds rundowns (ordered lists of scene items with field data) and
 * publishes them to the engine's playout:
 *
 *   POST /rundowns                     create a rundown { name }
 *   GET  /rundowns                     list rundowns
 *   GET  /rundowns/:id                 get one
 *   POST /rundowns/:id/items           append { sceneId, data }
 *   POST /rundowns/:id/publish         push items to the engine rundown
 *
 * After publishing, the operator hits NEXT in ForgeCast Control (or the
 * engine's /api/next endpoint) to walk through the rundown on air.
 *
 * Persists to data/rundowns.json. No external dependencies; the engine
 * URL can be overridden with ENGINE_URL.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 8010);
const ENGINE_URL = process.env.ENGINE_URL || 'http://localhost:8000';
// Runtime data lives in apps/newsroom/data (gitignored), not inside src/.
const DATA_FILE = path.join(__dirname, '..', 'data', 'rundowns.json');

let rundowns = [];

function load() {
  try {
    rundowns = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    rundowns = [];
  }
}

function save() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(rundowns, null, 2));
}

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

function readBody(req, limit = 4 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('payload too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJson(req) {
  const raw = await readBody(req);
  return raw.length ? JSON.parse(raw.toString('utf8')) : {};
}

async function publishToEngine(items) {
  const res = await fetch(`${ENGINE_URL}/api/rundown`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  if (!res.ok) throw new Error(`engine responded ${res.status}`);
  return res.json();
}

const server = http.createServer(async (req, res) => {
  let pathname = '/';
  try {
    pathname = new URL(req.url, 'http://localhost').pathname;
  } catch { /* keep default */ }

  try {
    if (pathname === '/health') return json(res, 200, { ok: true, rundowns: rundowns.length });

    if (pathname === '/rundowns') {
      if (req.method === 'GET') return json(res, 200, rundowns);
      if (req.method === 'POST') {
        const body = await readJson(req);
        const rundown = {
          id: 'rd' + Date.now().toString(36),
          name: body.name || 'New rundown',
          created: new Date().toISOString(),
          items: [],
        };
        rundowns.push(rundown);
        save();
        return json(res, 201, rundown);
      }
    }

    const m = pathname.match(/^\/rundowns\/([^/]+)(\/items|\/publish)?$/);
    if (m) {
      const rundown = rundowns.find((r) => r.id === decodeURIComponent(m[1]));
      if (!rundown) return json(res, 404, { error: 'rundown not found' });

      if (!m[2] && req.method === 'GET') return json(res, 200, rundown);

      if (m[2] === '/items' && req.method === 'POST') {
        const body = await readJson(req);
        if (!body.sceneId) return json(res, 400, { error: 'sceneId required' });
        rundown.items.push({ sceneId: body.sceneId, data: body.data || {} });
        save();
        return json(res, 201, rundown);
      }

      if (m[2] === '/publish' && req.method === 'POST') {
        if (!rundown.items.length) return json(res, 400, { error: 'rundown has no items' });
        await publishToEngine(rundown.items);
        return json(res, 200, { published: rundown.items.length, engine: ENGINE_URL });
      }
    }

    return json(res, 404, { error: 'not found' });
  } catch (err) {
    return json(res, 500, { error: String(err.message || err) });
  }
});

load();

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`[newsroom] http://localhost:${PORT}  (engine: ${ENGINE_URL})`);
  });
}

module.exports = { server };
