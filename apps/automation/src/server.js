'use strict';

/**
 * ForgeCast Automation
 *
 * Triggers scene takes on the engine from a schedule:
 *
 *   everySec: N      — take every N seconds ( looping channels, promos )
 *   at: "HH:MM"      — take once per day at that local time ( scheduled bugs )
 *
 * Schedule entries live in data/schedule.json:
 *
 *   [
 *     { "id": "bug", "label": "top-of-hour bug", "at": "13:00",
 *       "sceneId": "lower-third-basic", "data": { "name": "LIVE", "title": "Breaking" } },
 *     { "id": "promo", "everySec": 300, "sceneId": "breaking-ticker" }
 *   ]
 *
 *   GET  /schedule   current schedule (+ last fired info)
 *   POST /schedule   add an entry
 *   POST /run/:id    fire an entry immediately
 *
 * ENGINE_URL overrides the engine endpoint. No external dependencies.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 8030);
const ENGINE_URL = process.env.ENGINE_URL || 'http://localhost:8000';
const DATA_FILE = path.join(__dirname, 'data', 'schedule.json');

let schedule = [];

function load() {
  try {
    schedule = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    schedule = [];
  }
}

function save() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(schedule, null, 2));
}

async function fire(entry) {
  const res = await fetch(`${ENGINE_URL}/api/take`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sceneId: entry.sceneId, data: entry.data || {} }),
  });
  if (!res.ok) throw new Error(`engine responded ${res.status}`);
  entry.lastFired = new Date().toISOString();
  save();
  return true;
}

function hhmmNow() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function tick() {
  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  for (const e of schedule) {
    try {
      if (e.everySec) {
        const last = e.lastFired ? Date.parse(e.lastFired) : 0;
        if (now - last >= Number(e.everySec) * 1000) fire(e);
      } else if (e.at) {
        const firedDay = e.lastFired ? String(e.lastFired).slice(0, 10) : '';
        if (firedDay !== today && hhmmNow() === e.at) fire(e);
      }
    } catch (err) {
      console.warn(`[automation] failed to run "${e.id}":`, err.message);
    }
  }
}

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try { resolve(Buffer.concat(chunks).length ? JSON.parse(Buffer.concat(chunks).toString()) : {}); }
      catch (err) { reject(err); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  let pathname = '/';
  try {
    pathname = new URL(req.url, 'http://localhost').pathname;
  } catch { /* keep default */ }

  try {
    if (pathname === '/health') return json(res, 200, { ok: true, entries: schedule.length, engine: ENGINE_URL });
    if (pathname === '/schedule' && req.method === 'GET') return json(res, 200, schedule);
    if (pathname === '/schedule' && req.method === 'POST') {
      const body = await readJson(req);
      if (!body.sceneId || (!body.everySec && !body.at)) {
        return json(res, 400, { error: 'entry needs sceneId and either everySec or at' });
      }
      const entry = {
        id: body.id || 'sch' + Date.now().toString(36),
        label: body.label || '',
        sceneId: body.sceneId,
        data: body.data || {},
        everySec: body.everySec || undefined,
        at: body.at || undefined,
      };
      schedule.push(entry);
      save();
      return json(res, 201, entry);
    }
    const m = pathname.match(/^\/run\/([^/]+)$/);
    if (m && req.method === 'POST') {
      const entry = schedule.find((e) => e.id === decodeURIComponent(m[1]));
      if (!entry) return json(res, 404, { error: 'entry not found' });
      await fire(entry);
      return json(res, 200, { fired: entry.id });
    }
    return json(res, 404, { error: 'not found' });
  } catch (err) {
    return json(res, 500, { error: String(err.message || err) });
  }
});

load();
setInterval(tick, 5000);

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`[automation] http://localhost:${PORT}  (${schedule.length} scheduled entries, engine: ${ENGINE_URL})`);
  });
}

module.exports = { server };
