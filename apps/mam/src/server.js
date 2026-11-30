'use strict';

/**
 * ForgeCast MAM (Media Asset Manager)
 *
 * A tiny media library the Studio can reference by URL:
 *
 *   GET    /media          list assets  [{ name, url, size, mtime }]
 *   PUT    /media/:name    upload (raw bytes body, e.g. from a browser
 *                          file input) — stored under data/media/
 *   GET    /media/:name    serve an asset
 *   DELETE /media/:name    delete an asset
 *   GET    /               simple browser/upload page
 *
 * No external dependencies. Filenames are sanitized to their basename.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 8020);
const MEDIA_DIR = path.join(__dirname, '..', 'data', 'media');
// The web UI lives at apps/mam/public (a sibling of src/), so that it can be
// committed without mixing static assets into server code.
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.json': 'application/json',
};

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

function safeName(raw) {
  const name = path.basename(decodeURIComponent(raw || ''));
  if (!name || name === '.' || name === '..') throw new Error('invalid file name');
  return name.replace(/[^\w.\-() ]+/g, '_');
}

function listAssets() {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  return fs.readdirSync(MEDIA_DIR).map((name) => {
    const st = fs.statSync(path.join(MEDIA_DIR, name));
    return { name, url: `/media/${encodeURIComponent(name)}`, size: st.size, mtime: st.mtime };
  });
}

const server = http.createServer(async (req, res) => {
  let pathname = '/';
  try {
    pathname = new URL(req.url, 'http://localhost').pathname;
  } catch { /* keep default */ }

  try {
    if (pathname === '/' || pathname === '/index.html') {
      const file = path.join(PUBLIC_DIR, 'index.html');
      if (!fs.existsSync(file)) {
        return json(res, 404, { error: 'MAM UI not found (apps/mam/public/index.html missing)' });
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      const rs = fs.createReadStream(file);
      rs.on('error', () => res.destroy());
      rs.pipe(res);
      return;
    }

    if (pathname === '/media') {
      return json(res, 200, listAssets());
    }

    const m = pathname.match(/^\/media\/(.+)$/);
    if (m) {
      const name = safeName(m[1]);
      const file = path.join(MEDIA_DIR, name);

      if (req.method === 'PUT') {
        fs.mkdirSync(MEDIA_DIR, { recursive: true });
        const ws = fs.createWriteStream(file);
        req.pipe(ws);
        await new Promise((resolve, reject) => {
          ws.on('finish', resolve);
          ws.on('error', reject);
          req.on('error', reject);
        });
        return json(res, 201, { name, url: `/media/${encodeURIComponent(name)}` });
      }

      if (req.method === 'GET') {
        if (!fs.existsSync(file)) return json(res, 404, { error: 'not found' });
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(name).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'max-age=60',
        });
        const rs = fs.createReadStream(file);
        rs.on('error', () => res.destroy());
        rs.pipe(res);
        return;
      }

      if (req.method === 'DELETE') {
        if (fs.existsSync(file)) fs.unlinkSync(file);
        return json(res, 200, { ok: true });
      }
    }

    return json(res, 404, { error: 'not found' });
  } catch (err) {
    return json(res, 400, { error: String(err.message || err) });
  }
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`[mam]      http://localhost:${PORT}`);
  });
}

module.exports = { server };
