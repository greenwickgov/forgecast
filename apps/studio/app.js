'use strict';

/* ForgeCast Studio — Canva-style news graphics editor.
 *
 * Every layer on the 1920x1080 canvas can be dragged, resized (8 handles),
 * rotated and styled; text binds to {{fields}} that the Control room fills
 * on air. Templates seed broadcast-style layouts (straps, banners, tickers).
 * Scenes save to the engine's store over REST.
 */

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const STAGE_W = 1920;
const STAGE_H = 1080;

const state = {
  scenes: {},
  scene: null,
  selected: -1,
  zoomOption: 'fit',
  zoom: 0.35,
  dirty: false,
  undo: [],
  redo: [],
  layerEls: [],
};

// ---------------------------------------------------------------- utilities

const clone = (o) => JSON.parse(JSON.stringify(o));
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v, d = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

async function api(path, opts) {
  const res = await fetch(path, opts);
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.json();
}

const TOKEN_RE = /\{\{\s*([\w.-]+)\s*\}\}/g;

const pct = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
};

function sampleData(scene) {
  const d = {};
  (scene.fields || []).forEach((f) => {
    const def = f.default !== undefined && f.default !== '' ? f.default : `[${String(f.label || f.key).toUpperCase()}]`;
    d[f.key] = def;
  });
  return d;
}

/** Fields auto-appear when a {{token}} is used anywhere in the scene. */
function collectTokens(scene) {
  const keys = new Set();
  (scene.layers || []).forEach((l) => {
    [l.content, l.text, l.src, l.value, l.style && l.style.label].forEach((v) => {
      if (typeof v === 'string') {
        [...v.matchAll(TOKEN_RE)].forEach((m) => keys.add(m[1]));
      }
    });
  });
  return keys;
}

function syncFields() {
  if (!state.scene) return;
  collectTokens(state.scene).forEach((k) => {
    if (!state.scene.fields.some((f) => f.key === k)) {
      state.scene.fields.push({
        key: k,
        label: k.charAt(0).toUpperCase() + k.slice(1),
        type: 'text',
        default: '',
      });
    }
  });
}

function markDirty() {
  state.dirty = true;
  document.title = '● ForgeCast Studio';
}

function clearDirty() {
  state.dirty = false;
  document.title = 'ForgeCast Studio';
}

// ------------------------------------------------------------- undo / redo

function serializeScene() {
  const s = state.scene;
  return JSON.stringify({
    name: s.name,
    kind: s.kind,
    duration: s.duration,
    fields: s.fields,
    layers: s.layers,
  });
}

function pushUndo(key) {
  if (!state.scene) return;
  const snap = serializeScene();
  const top = state.undo[state.undo.length - 1];
  if (top && key && top.key === key && Date.now() - top.t < 900) {
    top.t = Date.now();
    return;
  }
  state.undo.push({ snap, key: key || null, t: Date.now() });
  if (state.undo.length > 80) state.undo.shift();
  state.redo.length = 0;
  updateUndoButtons();
}

function undo() {
  if (!state.undo.length) return;
  state.redo.push(serializeScene());
  restore(state.undo.pop().snap);
}

function redo() {
  if (!state.redo.length) return;
  const snap = state.redo.pop();
  state.undo.push({ snap: serializeScene(), key: null, t: Date.now() });
  updateUndoButtons();
  restore(snap);
}

function restore(snap) {
  const o = JSON.parse(snap);
  state.scene.name = o.name;
  state.scene.kind = o.kind;
  state.scene.duration = o.duration;
  state.scene.fields = o.fields;
  state.scene.layers = o.layers;
  state.selected = clamp(state.selected, -1, state.scene.layers.length - 1);
  markDirty();
  renderAll();
}

function updateUndoButtons() {
  $('#undo-btn').disabled = !state.undo.length;
  $('#redo-btn').disabled = !state.redo.length;
}

// ----------------------------------------------------------- canvas render

let renderQueued = false;
function scheduleRender() {
  if (!renderQueued) {
    renderQueued = true;
    requestAnimationFrame(() => {
      renderQueued = false;
      rebuildRender();
    });
  }
}

function rebuildRender() {
  if (!state.scene || !window.ForgeCast) return;
  const root = ForgeCast.buildScene(state.scene, sampleData(state.scene));
  $('#render').replaceChildren(root);
  state.layerEls = [...root.children]; // 1:1 with scene.layers
}

function positionFrame(f, l) {
  const g = l.geometry;
  f.style.left = g.x + 'px';
  f.style.top = g.y + 'px';
  f.style.width = g.w + 'px';
  f.style.height = g.h + 'px';
  f.style.transform = l.rotation ? `rotate(${l.rotation}deg)` : '';
}

function renderFrames() {
  const hostEl = $('#frames');
  hostEl.innerHTML = '';
  if (!state.scene) return;
  state.scene.layers.forEach((l, i) => {
    if (l.hidden) return;
    const f = document.createElement('div');
    f.className = 'ed-frame' + (i === state.selected ? ' sel' : '');
    f.dataset.index = i;
    positionFrame(f, l);
    if (i === state.selected) {
      ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'rot'].forEach((h) => {
        const d = document.createElement('div');
        d.className = 'h ' + h;
        d.dataset.handle = h;
        f.appendChild(d);
      });
    }
    hostEl.appendChild(f);
  });
}

function liveUpdate(i) {
  const l = state.scene.layers[i];
  const el = state.layerEls[i];
  const f = $(`#frames .ed-frame[data-index="${i}"]`);
  const g = l.geometry;
  const tf = l.rotation ? `rotate(${l.rotation}deg)` : '';
  if (el) {
    el.style.left = g.x + 'px';
    el.style.top = g.y + 'px';
    el.style.width = g.w + 'px';
    el.style.height = g.h + 'px';
    el.style.transform = tf;
    el.style.zIndex = String(l.z || i + 1);
  }
  if (f) positionFrame(f, l);
  updateSelStatus();
}

function updateSelStatus() {
  const el = $('#status-sel');
  if (state.selected < 0 || !state.scene) {
    el.textContent = 'No selection';
    return;
  }
  const l = state.scene.layers[state.selected];
  const g = l.geometry;
  el.textContent =
    `${l.type} · x ${Math.round(g.x)}, y ${Math.round(g.y)} · ${Math.round(g.w)}×${Math.round(g.h)}` +
    (l.rotation ? ` · ${Math.round(l.rotation)}°` : '');
}

// ------------------------------------------------------------------- zoom

function applyZoom(dispatch = true) {
  const vp = $('#viewport');
  let z;
  if (state.zoomOption === 'fit') {
    z = clamp(
      Math.min((vp.clientWidth - 56) / STAGE_W, (vp.clientHeight - 56) / STAGE_H),
      0.05,
      1,
    );
  } else {
    z = Number(state.zoomOption) || 0.5;
  }
  state.zoom = z;
  $('#canvas').style.transform = `scale(${z})`;
  const box = $('#canvas-box');
  box.style.width = STAGE_W * z + 'px';
  box.style.height = STAGE_H * z + 'px';
  $('#frames').style.setProperty('--inv', String(clamp(1 / z, 0.5, 6)));
  // the overlay stage inside the preview host re-fits on window resize
  if (dispatch) window.dispatchEvent(new Event('resize'));
}

// ---------------------------------------------------------------- gestures

function stagePoint(e) {
  const r = $('#canvas').getBoundingClientRect();
  return { x: (e.clientX - r.left) / state.zoom, y: (e.clientY - r.top) / state.zoom };
}

function gesture(onMove, onUp) {
  const move = (ev) => onMove(ev);
  const up = (ev) => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    if (onUp) onUp(ev);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
}

const HANDLE_DIRS = { nw: [-1, -1], n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0] };

function beginMove(e, index) {
  const layer = state.scene.layers[index];
  const start = stagePoint(e);
  const orig = { x: layer.geometry.x, y: layer.geometry.y };
  pushUndo();
  gesture(
    (ev) => {
      const p = stagePoint(ev);
      let nx = Math.round(orig.x + (p.x - start.x));
      let ny = Math.round(orig.y + (p.y - start.y));
      const snapped = snapMove(index, nx, ny);
      layer.geometry.x = snapped.x;
      layer.geometry.y = snapped.y;
      showGuides(snapped.vx, snapped.vy);
      liveUpdate(index);
    },
    () => {
      showGuides(null, null);
      renderFrames();
      renderInspector();
      scheduleRender();
      markDirty();
    },
  );
}

/** Snap the moving box to stage edges/center and other layers (8px). */
function snapMove(index, nx, ny) {
  const layer = state.scene.layers[index];
  const g = layer.geometry;
  const T = 8;
  const tx = [0, STAGE_W / 2, STAGE_W];
  const ty = [0, STAGE_H / 2, STAGE_H];
  state.scene.layers.forEach((o, oi) => {
    if (oi === index) return;
    const og = o.geometry;
    tx.push(og.x, og.x + og.w / 2, og.x + og.w);
    ty.push(og.y, og.y + og.h / 2, og.y + og.h);
  });
  const myX = [nx, nx + g.w / 2, nx + g.w];
  const myY = [ny, ny + g.h / 2, ny + g.h];
  let bx = null;
  let by = null;
  tx.forEach((t) => myX.forEach((m) => {
    const d = Math.abs(t - m);
    if (d <= T && (!bx || d < bx.d)) bx = { d, off: t - m, target: t };
  }));
  ty.forEach((t) => myY.forEach((m) => {
    const d = Math.abs(t - m);
    if (d <= T && (!by || d < by.d)) by = { d, off: t - m, target: t };
  }));
  return {
    x: Math.round(nx + (bx ? bx.off : 0)),
    y: Math.round(ny + (by ? by.off : 0)),
    vx: bx ? bx.target : null,
    vy: by ? by.target : null,
  };
}

function showGuides(vx, vy) {
  const hostEl = $('#guides');
  hostEl.innerHTML = '';
  if (vx !== null && vx !== undefined) {
    const d = document.createElement('div');
    d.className = 'ed-guide v';
    d.style.left = vx + 'px';
    hostEl.appendChild(d);
  }
  if (vy !== null && vy !== undefined) {
    const d = document.createElement('div');
    d.className = 'ed-guide h';
    d.style.top = vy + 'px';
    hostEl.appendChild(d);
  }
}

function beginResize(e, index, handle) {
  const layer = state.scene.layers[index];
  const g = layer.geometry;
  const [dx0, dy0] = HANDLE_DIRS[handle];
  const rad = ((layer.rotation || 0) * Math.PI) / 180;
  const ux = { x: Math.cos(rad), y: Math.sin(rad) };   // width axis
  const uy = { x: -Math.sin(rad), y: Math.cos(rad) };  // height axis
  const c0 = { x: g.x + g.w / 2, y: g.y + g.h / 2 };
  const aoff = { x: (-dx0 * g.w) / 2, y: (-dy0 * g.h) / 2 };
  const anchor = {
    x: c0.x + ux.x * aoff.x + uy.x * aoff.y,
    y: c0.y + ux.y * aoff.x + uy.y * aoff.y,
  };
  const start = stagePoint(e);
  const origW = g.w;
  const origH = g.h;
  const minW = 16;
  const minH = layer.type === 'text' ? 20 : 16;
  pushUndo();
  gesture(
    (ev) => {
      const p = stagePoint(ev);
      const dx = p.x - start.x;
      const dy = p.y - start.y;
      const lx = dx * ux.x + dy * ux.y;
      const ly = dx * uy.x + dy * uy.y;
      let w = dx0 === 0 ? origW : origW + dx0 * lx;
      let h = dy0 === 0 ? origH : origH + dy0 * ly;
      w = Math.max(minW, w);
      h = Math.max(minH, h);
      if (ev.shiftKey && dx0 !== 0 && dy0 !== 0) {
        const s = Math.max(w / origW, h / origH);
        w = origW * s;
        h = origH * s;
      }
      const nc = {
        x: anchor.x + ux.x * ((dx0 * w) / 2) + uy.x * ((dy0 * h) / 2),
        y: anchor.y + ux.y * ((dx0 * w) / 2) + uy.y * ((dy0 * h) / 2),
      };
      g.w = Math.round(w);
      g.h = Math.round(h);
      g.x = Math.round(nc.x - w / 2);
      g.y = Math.round(nc.y - h / 2);
      liveUpdate(index);
    },
    () => {
      renderFrames();
      renderInspector();
      scheduleRender();
      markDirty();
    },
  );
}

function beginRotate(e, index) {
  const layer = state.scene.layers[index];
  const g = layer.geometry;
  const c = { x: g.x + g.w / 2, y: g.y + g.h / 2 };
  const start = stagePoint(e);
  const a0 = Math.atan2(start.y - c.y, start.x - c.x);
  const r0 = layer.rotation || 0;
  pushUndo();
  gesture(
    (ev) => {
      const p = stagePoint(ev);
      let deg = r0 + ((Math.atan2(p.y - c.y, p.x - c.x) - a0) * 180) / Math.PI;
      const near = Math.round(deg / 15) * 15;
      if (Math.abs(deg - near) < 4) deg = near;
      deg = ((deg % 360) + 360) % 360;
      if (deg > 180) deg -= 360;
      layer.rotation = Math.round(deg * 10) / 10;
      liveUpdate(index);
    },
    () => {
      renderFrames();
      renderInspector();
      scheduleRender();
      markDirty();
    },
  );
}

$('#frames').addEventListener('pointerdown', (e) => {
  if (!state.scene) return;
  const handle = e.target.closest('[data-handle]');
  const frame = e.target.closest('.ed-frame');
  if (handle && frame) {
    const i = Number(frame.dataset.index);
    if (state.selected !== i) select(i);
    if (handle.dataset.handle === 'rot') beginRotate(e, i);
    else beginResize(e, i, handle.dataset.handle);
  } else if (frame) {
    const i = Number(frame.dataset.index);
    if (state.selected !== i) select(i);
    beginMove(e, i);
  } else {
    select(-1);
  }
});

// ------------------------------------------------------------------ layers

function getLayer() {
  return state.scene && state.selected >= 0 ? state.scene.layers[state.selected] : null;
}

function defaultLayer(type) {
  const z = state.scene.layers.length + 1;
  const anim = { in: { type: 'slide', dir: 'left', ms: 420 }, out: { type: 'fade', ms: 300 } };
  const base = { type, z, geometry: { x: 660, y: 450, w: 600, h: 90 } };
  switch (type) {
    case 'text':
      return { ...base, content: 'New text', style: { size: 44, weight: 700, color: '#ffffff', align: 'left', valign: 'center' }, anim };
    case 'rect':
      return { ...base, geometry: { x: 660, y: 380, w: 600, h: 320 }, style: { bg: '#1152a3', radius: 12 }, anim };
    case 'ellipse':
      return { ...base, geometry: { x: 660, y: 380, w: 320, h: 320 }, style: { bg: '#1152a3' }, anim };
    case 'image':
      return { ...base, geometry: { x: 660, y: 340, w: 600, h: 400 }, src: '', style: { fit: 'cover' }, anim };
    case 'progress':
      return {
        ...base,
        geometry: { x: 560, y: 440, w: 800, h: 120 },
        value: 62,
        style: {
          label: '', trackBg: 'rgba(255,255,255,0.22)', fillBg: '#1152a3', color: '#ffffff',
          size: 26, weight: 700, radius: 10, showPercent: true, barH: 40, gap: 10,
        },
        anim: { in: { type: 'fade', ms: 400 }, out: { type: 'fade', ms: 250 } },
      };
    case 'clock':
      return {
        ...base,
        geometry: { x: 1640, y: 60, w: 210, h: 64 },
        style: { bg: '#1152a3', color: '#ffffff', size: 34, weight: 700, radius: 8, padX: 18, padY: 10, format: '24h', align: 'center' },
        anim: { in: { type: 'pop', ms: 350 }, out: { type: 'fade', ms: 250 } },
      };
    case 'ticker':
      return {
        ...base,
        geometry: { x: 0, y: 996, w: STAGE_W, h: 84 },
        text: '{{ticker}}',
        style: {
          bg: '#f4f6f9', textColor: '#0b2340', size: 34, weight: 600, speed: 80,
          label: 'LATEST', labelBg: '#d21f2b', labelColor: '#ffffff',
        },
        anim: { in: { type: 'slide', dir: 'down', ms: 400 }, out: { type: 'fade', ms: 250 } },
      };
    default:
      return base;
  }
}

function addLayer(type, overrides = {}) {
  if (!state.scene) newFromTemplate(TEMPLATES[0]);
  pushUndo();
  const def = defaultLayer(type);
  const layer = { ...def, ...overrides };
  layer.style = { ...(def.style || {}), ...(overrides.style || {}) };
  if (overrides.geometry) layer.geometry = { ...def.geometry, ...overrides.geometry };
  state.scene.layers.push(layer);
  state.selected = state.scene.layers.length - 1;
  markDirty();
  syncFields();
  renderAll();
}

function deleteLayer(i) {
  if (!state.scene || !state.scene.layers[i]) return;
  pushUndo();
  state.scene.layers.splice(i, 1);
  state.scene.layers.forEach((l, idx) => { l.z = idx + 1; });
  state.selected = -1;
  markDirty();
  renderAll();
}

function duplicateLayer(i) {
  const l = state.scene.layers[i];
  if (!l) return;
  pushUndo();
  const copy = clone(l);
  copy.geometry.x += 40;
  copy.geometry.y += 40;
  copy.z = state.scene.layers.length + 1;
  state.scene.layers.splice(i + 1, 0, copy);
  state.scene.layers.forEach((ll, idx) => { ll.z = idx + 1; });
  state.selected = i + 1;
  markDirty();
  renderAll();
}

function reorderLayer(i, j) {
  const layers = state.scene.layers;
  if (j < 0 || j >= layers.length) return;
  pushUndo();
  [layers[i], layers[j]] = [layers[j], layers[i]];
  layers.forEach((l, idx) => { l.z = idx + 1; });
  state.selected = j;
  markDirty();
  renderAll();
}

function shortLabel(l) {
  if (l.type === 'text') return (l.content || '').slice(0, 28) || 'text';
  if (l.type === 'ticker') return (l.text || '').slice(0, 28) || 'ticker';
  if (l.type === 'image') {
    const src = l.src || '';
    if (src.startsWith('data:')) {
      const kind = (src.match(/^data:image\/([\w+]+)/) || [])[1] || 'image';
      return `uploaded ${kind}`;
    }
    return src.slice(0, 28) || 'image';
  }
  if (l.type === 'clock') return l.style && l.style.format === '12h' ? '12h clock' : '24h clock';
  if (l.type === 'rect') return (l.style && l.style.bg) || 'rect';
  if (l.type === 'ellipse') return (l.style && l.style.bg) || 'ellipse';
  if (l.type === 'progress') {
    const label = (l.style && l.style.label) || '';
    return `${Math.round(pct(l.value !== undefined ? l.value : l.style && l.style.value))}% ${label}`.trim();
  }
  return '';
}

function renderLayerList() {
  const ul = $('#layer-list');
  if (!state.scene) {
    ul.innerHTML = '';
    return;
  }
  const items = state.scene.layers.map((l, i) => ({ l, i })).reverse();
  ul.innerHTML = items
    .map(({ l, i }) => `
      <li data-layer="${i}" class="${i === state.selected ? 'sel' : ''} ${l.hidden ? 'hidden-layer' : ''}">
        <button data-eye="${i}" title="Show / hide">${l.hidden ? '◇' : '◆'}</button>
        <span class="lname">${l.type}<small>${esc(shortLabel(l))}</small></span>
        <span class="lbtns">
          <button data-up="${i}" title="Bring forward">↑</button>
          <button data-down="${i}" title="Send backward">↓</button>
          <button class="danger" data-del="${i}" title="Delete">×</button>
        </span>
      </li>`)
    .join('');
}

$('#layer-list').addEventListener('click', (e) => {
  if (!state.scene) return;
  const eye = e.target.closest('[data-eye]');
  const up = e.target.closest('[data-up]');
  const down = e.target.closest('[data-down]');
  const del = e.target.closest('[data-del]');
  const li = e.target.closest('[data-layer]');
  if (!li) return;
  const i = Number(li.dataset.layer);
  if (eye) {
    pushUndo();
    state.scene.layers[i].hidden = !state.scene.layers[i].hidden;
    markDirty();
    renderAll();
  } else if (up) {
    reorderLayer(i, i + 1); // list shows topmost first → forward = +1
  } else if (down) {
    reorderLayer(i, i - 1);
  } else if (del) {
    deleteLayer(i);
  } else {
    select(i);
  }
});

function select(i) {
  state.selected = i;
  renderFrames();
  renderInspector();
  renderLayerList();
  updateSelStatus();
}

// --------------------------------------------------------------- inspector

function setPath(obj, path, value) {
  const keys = path.split('.');
  let o = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (typeof o[keys[i]] !== 'object' || o[keys[i]] === null) o[keys[i]] = {};
    o = o[keys[i]];
  }
  o[keys[keys.length - 1]] = value;
}

function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o === undefined || o === null ? o : o[k]), obj);
}

function optList(options, current) {
  return options
    .map((o) => `<option value="${esc(o[0])}"${String(current) === String(o[0]) ? ' selected' : ''}>${esc(o[1])}</option>`)
    .join('');
}

function colorVal(v, fallback) {
  const s = String(v || fallback || '#000000');
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback || '#000000';
}

function geomRows(l) {
  const g = l.geometry;
  return `
    <div class="row c4">
      <label>X<input type="number" data-geo="x" value="${Math.round(g.x)}" /></label>
      <label>Y<input type="number" data-geo="y" value="${Math.round(g.y)}" /></label>
      <label>W<input type="number" data-geo="w" value="${Math.round(g.w)}" /></label>
      <label>H<input type="number" data-geo="h" value="${Math.round(g.h)}" /></label>
    </div>
    <div class="row c2">
      <label>Rotation °<input type="number" step="1" data-geo="rotation" value="${num(l.rotation)}" /></label>
      <label>Opacity<input type="number" min="0" max="1" step="0.05" data-prop="style.opacity" data-num value="${l.style && l.style.opacity !== undefined ? l.style.opacity : 1}" /></label>
    </div>
    ${alignRows()}`;
}

const SWATCHES = ['#1152a3', '#d21f2b', '#0d2b52', '#f4f6f9', '#fbbf24', '#10b981', '#111827', '#ffffff'];

function swatchRow(path) {
  return `<div class="swatch-row" title="Quick colors">${SWATCHES.map(
    (c) => `<button type="button" class="swatch" style="background:${c}" data-swatch="${path}" data-color="${c}"></button>`,
  ).join('')}</div>`;
}

function alignRows() {
  return `
    <div class="row c3">
      <button type="button" class="mini" data-align="left">Left</button>
      <button type="button" class="mini" data-align="center">Center</button>
      <button type="button" class="mini" data-align="right">Right</button>
    </div>
    <div class="row c3">
      <button type="button" class="mini" data-align="top">Top</button>
      <button type="button" class="mini" data-align="middle">Middle</button>
      <button type="button" class="mini" data-align="bottom">Bottom</button>
    </div>`;
}

function alignLayer(mode) {
  const l = getLayer();
  if (!l) return;
  pushUndo();
  const g = l.geometry;
  if (mode === 'left') g.x = 0;
  else if (mode === 'right') g.x = STAGE_W - g.w;
  else if (mode === 'center') g.x = Math.round((STAGE_W - g.w) / 2);
  else if (mode === 'top') g.y = 0;
  else if (mode === 'bottom') g.y = STAGE_H - g.h;
  else if (mode === 'middle') g.y = Math.round((STAGE_H - g.h) / 2);
  markDirty();
  liveUpdate(state.selected);
  renderFrames();
  renderInspector();
  updateSelStatus();
}

function textStyleRows(l) {
  const s = l.style || {};
  return `
    <div class="row c3">
      <label>Size<input type="number" data-prop="style.size" data-num value="${num(s.size, 44)}" /></label>
      <label>Weight
        <select data-prop="style.weight" data-num>
          ${optList([['400', '400'], ['500', '500'], ['600', '600'], ['700', '700'], ['800', '800'], ['900', '900']], s.weight || 700)}
        </select>
      </label>
      <label>Letter sp<input type="number" step="0.5" data-prop="style.letterSpacing" data-num value="${num(s.letterSpacing)}" /></label>
    </div>
    <div class="row c2">
      <label>Color<input type="color" data-prop="style.color" value="${colorVal(s.color, '#ffffff')}" /></label>
      <label>Box bg <span class="hint-inline">(bg behind text)</span>
        <input type="color" data-prop="style.bg" value="${colorVal(s.bg, '#1152a3')}" />
      </label>
    </div>
    <div class="row c4">
      <label>Pad X<input type="number" data-prop="style.padX" data-num value="${num(s.padX)}" /></label>
      <label>Pad Y<input type="number" data-prop="style.padY" data-num value="${num(s.padY)}" /></label>
      <label>Radius<input type="number" data-prop="style.radius" data-num value="${num(s.radius)}" /></label>
      <label>Line H<input type="number" step="0.05" data-prop="style.lineHeight" data-num value="${num(s.lineHeight, 1.2)}" /></label>
    </div>
    <div class="row c2">
      <label>Align
        <select data-prop="style.align">${optList([['left', 'Left'], ['center', 'Center'], ['right', 'Right']], s.align || 'left')}</select>
      </label>
      <label>Vertical
        <select data-prop="style.valign">${optList([['top', 'Top'], ['center', 'Center'], ['bottom', 'Bottom']], s.valign || 'center')}</select>
      </label>
    </div>
    <div class="row c2">
      <label>Font
        <select data-prop="style.font">
          ${optList([
            ['', 'Default (sans)'],
            ['Georgia, serif', 'Georgia (serif)'],
            ['"Times New Roman", serif', 'Times (serif)'],
            ['"Courier New", monospace', 'Courier (mono)'],
            ['"Trebuchet MS", sans-serif', 'Trebuchet'],
            ['Impact, sans-serif', 'Impact'],
          ], s.font || '')}
        </select>
      </label>
      <div class="check" style="margin-top:22px">
        <input type="checkbox" data-prop="style.uppercase" data-check ${s.uppercase ? 'checked' : ''} />
        <span>UPPERCASE</span>
      </div>
    </div>
    <div class="row c2">
      <div class="check"><input type="checkbox" data-prop="style.shadow" data-check ${s.shadow ? 'checked' : ''} /><span>Drop shadow</span></div>
      <div class="check"><input type="checkbox" data-prop="style.italic" data-check ${s.italic ? 'checked' : ''} /><span>Italic</span></div>
    </div>
    <div class="check" style="margin-top:8px">
      <input type="checkbox" data-prop="style.fitText" data-check ${s.fitText !== false ? 'checked' : ''} /><span>Auto-shrink text to fit its box</span>
    </div>
    <div class="check" style="margin-top:8px">
      <input type="checkbox" data-prop="style.nowrap" data-check ${s.nowrap ? 'checked' : ''} /><span>Single line (no wrap)</span>
    </div>`;
}

function animRows(l) {
  const a = l.anim || (l.anim = {});
  const aIn = a.in || (a.in = { type: 'fade', ms: 400 });
  const aOut = a.out || (a.out = { type: 'fade', ms: 300 });
  const types = [['none', 'none'], ['fade', 'fade'], ['slide', 'slide'], ['pop', 'pop']];
  const dirs = [['left', 'left'], ['right', 'right'], ['up', 'up'], ['down', 'down']];
  return `
    <div class="sect">Animation</div>
    <div class="row c3">
      <label>In
        <select data-prop="anim.in.type">${optList(types, aIn.type || 'fade')}</select>
      </label>
      <label>Dir
        <select data-prop="anim.in.dir">${optList(dirs, aIn.dir || 'left')}</select>
      </label>
      <label>Delay ms<input type="number" min="0" step="50" data-prop="anim.in.delay" data-num value="${num(aIn.delay)}" /></label>
    </div>
    <div class="row c3">
      <label>Out
        <select data-prop="anim.out.type">${optList(types, aOut.type || 'fade')}</select>
      </label>
      <label>Dir
        <select data-prop="anim.out.dir">${optList(dirs, aOut.dir || 'left')}</select>
      </label>
      <label>ms<input type="number" min="50" step="50" data-prop="anim.in.ms" data-num value="${num(aIn.ms, 400)}" /></label>
    </div>`;
}

function fieldChips() {
  const fields = (state.scene && state.scene.fields) || [];
  if (!fields.length) return '';
  return `<div class="chip-row">${fields
    .map((f) => `<button data-insert="{{${esc(f.key)}}}" title="Insert into text">{{${esc(f.key)}}}</button>`)
    .join('')}</div>`;
}

function renderInspector() {
  const hostEl = $('#inspector');
  const l = getLayer();
  if (!l) {
    hostEl.innerHTML = '<p class="hint">Select a layer on the canvas to edit it.</p>';
    return;
  }
  const s = l.style || (l.style = {});
  let specific = '';

  if (l.type === 'text') {
    specific = `
      <label>Text <span class="hint-inline">— {{field}} binds to Control</span>
        <textarea rows="2" data-prop="content">${esc(l.content || '')}</textarea>
      </label>
      ${fieldChips()}
      ${textStyleRows(l)}`;
  } else if (l.type === 'rect') {
    specific = `
      <div class="row c2">
        <label>Fill<input type="color" data-prop="style.bg" value="${colorVal(s.bg, '#1152a3')}" /></label>
        <label>Radius<input type="number" data-prop="style.radius" data-num value="${num(s.radius)}" /></label>
      </div>
      ${swatchRow('style.bg')}
      <div class="check" style="margin-top:10px">
        <input type="checkbox" data-prop="style.shadow" data-check ${s.shadow ? 'checked' : ''} /><span>Drop shadow</span>
      </div>`;
  } else if (l.type === 'ellipse') {
    specific = `
      <label>Fill<input type="color" data-prop="style.bg" value="${colorVal(s.bg, '#1152a3')}" /></label>
      ${swatchRow('style.bg')}
      <div class="check" style="margin-top:10px">
        <input type="checkbox" data-prop="style.shadow" data-check ${s.shadow ? 'checked' : ''} /><span>Drop shadow</span>
      </div>`;
  } else if (l.type === 'progress') {
    specific = `
      <div class="row c2">
        <label>Value % <span class="hint-inline">— {{field}} allowed</span>
          <input type="number" min="0" max="100" data-prop="value" data-num value="${num(l.value !== undefined ? l.value : s.value, 0)}" />
        </label>
        <label>Bar height px<input type="number" min="8" data-prop="style.barH" data-num value="${num(s.barH, 40)}" /></label>
      </div>
      <label>Label <span class="hint-inline">— left of the bar</span>
        <input data-prop="style.label" value="${esc(s.label || '')}" />
      </label>
      ${fieldChips()}
      <div class="row c2">
        <label>Track color<input type="color" data-prop="style.trackBg" value="${colorVal(s.trackBg, '#334155')}" /></label>
        <label>Fill color<input type="color" data-prop="style.fillBg" value="${colorVal(s.fillBg, '#1152a3')}" /></label>
      </div>
      ${swatchRow('style.fillBg')}
      <div class="row c3">
        <label>Text color<input type="color" data-prop="style.color" value="${colorVal(s.color, '#ffffff')}" /></label>
        <label>Size<input type="number" data-prop="style.size" data-num value="${num(s.size, 26)}" /></label>
        <label>Radius<input type="number" data-prop="style.radius" data-num value="${num(s.radius, 10)}" /></label>
      </div>
      <div class="check" style="margin-top:10px">
        <input type="checkbox" data-prop="style.showPercent" data-check ${s.showPercent !== false ? 'checked' : ''} /><span>Show % on the right</span>
      </div>
      <p class="hint-inline">On air? Drive this bar from the Control room — no re-take needed.</p>`;
  } else if (l.type === 'image') {
    specific = `
      <label>Image URL or data URI<input data-prop="src" value="${esc(l.src || '')}" /></label>
      <label>Upload from this computer
        <input type="file" accept="image/*" id="img-file" />
      </label>
      <div class="row c2">
        <label>Fit
          <select data-prop="style.fit">${optList([['cover', 'Cover'], ['contain', 'Contain'], ['fill', 'Stretch']], (s.fit || 'cover'))}</select>
        </label>
        <label>Radius<input type="number" data-prop="style.radius" data-num value="${num(s.radius)}" /></label>
      </div>`;
  } else if (l.type === 'clock') {
    specific = `
      <div class="row c2">
        <label>Format
          <select data-prop="style.format">${optList([['24h', '24 hour'], ['12h', '12 hour (AM/PM)']], s.format || '24h')}</select>
        </label>
        <div class="check" style="margin-top:22px">
          <input type="checkbox" data-prop="style.seconds" data-check ${s.seconds ? 'checked' : ''} /><span>Seconds</span>
        </div>
      </div>
      <label>Timezone <span class="hint-inline">minutes east of UTC, blank = viewer's local time</span>
        <input type="number" placeholder="local" data-prop="style.tz" data-num-optional value="${s.tz !== undefined && s.tz !== '' ? num(s.tz) : ''}" />
      </label>
      ${textStyleRows(l)}`;
  } else if (l.type === 'ticker') {
    specific = `
      <label>Ticker text <span class="hint-inline">— {{field}} allowed</span>
        <textarea rows="2" data-prop="text">${esc(l.text || '')}</textarea>
      </label>
      ${fieldChips()}
      <div class="row c2">
        <label>Label (left chip)<input data-prop="style.label" value="${esc(s.label || '')}" /></label>
        <label>Label bg<input type="color" data-prop="style.labelBg" value="${colorVal(s.labelBg, '#d21f2b')}" /></label>
      </div>
      <div class="row c3">
        <label>Bar bg<input type="color" data-prop="style.bg" value="${colorVal(s.bg, '#f4f6f9')}" /></label>
        <label>Text color<input type="color" data-prop="style.textColor" value="${colorVal(s.textColor, '#0b2340')}" /></label>
        <label>Radius<input type="number" data-prop="style.radius" data-num value="${num(s.radius)}" /></label>
      </div>
      <div class="row c3">
        <label>Size<input type="number" data-prop="style.size" data-num value="${num(s.size, 34)}" /></label>
        <label>Speed px/s<input type="number" min="20" data-prop="style.speed" data-num value="${num(s.speed, 80)}" /></label>
        <label>Gap<input type="number" data-prop="style.gap" data-num value="${num(s.gap, 80)}" /></label>
      </div>`;
  }

  hostEl.innerHTML = `
    <p class="hint-inline">Editing <strong>${l.type}</strong> layer</p>
    ${geomRows(l)}
    <div class="sect">${l.type}</div>
    ${specific}
    ${animRows(l)}
    <div class="danger-zone">
      <button id="dup-btn" class="ghost">Duplicate</button>
      <button id="del-btn" class="ghost danger">Delete layer</button>
    </div>`;
}

// --------------------------------------------------- generic input binding

function handleInputEl(t) {
  if (!state.scene) return;

  if (t.id === 'scene-name') {
    pushUndo('name');
    state.scene.name = t.value;
    markDirty();
    return;
  }

  if (t.dataset.geo && getLayer()) {
    pushUndo('geo');
    const l = getLayer();
    const v = num(t.value, t.dataset.geo === 'rotation' ? 0 : 0);
    if (t.dataset.geo === 'rotation') {
      l.rotation = v;
      if (!v) delete l.rotation;
    } else {
      l.geometry[t.dataset.geo] = Math.round(v);
    }
    markDirty();
    liveUpdate(state.selected);
    renderFrames();
    return;
  }

  if (t.dataset.prop && getLayer()) {
    const path = t.dataset.prop;
    const l = getLayer();
    pushUndo('prop:' + path);
    if (t.dataset.check !== undefined) {
      setPath(l, path, t.checked);
    } else if (t.dataset.num !== undefined) {
      const v = Number(t.value);
      setPath(l, path, Number.isFinite(v) ? v : 0);
    } else if (t.dataset.numOptional !== undefined) {
      const v = Number(t.value);
      setPath(l, path, t.value === '' ? '' : Number.isFinite(v) ? v : 0);
    } else {
      setPath(l, path, t.value);
    }
    markDirty();
    if (path === 'content' || path === 'text' || path.startsWith('style.') || path.startsWith('anim')) {
      if (path === 'content' || path === 'text') syncFields();
      scheduleRender();
    }
    renderLayerList();
    return;
  }

  if (t.dataset.f) {
    const row = t.closest('[data-field]');
    if (!row) return;
    const f = state.scene.fields[Number(row.dataset.field)];
    if (!f) return;
    pushUndo('fields');
    f[t.dataset.f] = t.value;
    markDirty();
    scheduleRender();
  }
}

document.addEventListener('input', (e) => handleInputEl(e.target));
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'img-file' && t.files && t.files[0]) {
    replaceSelectedImage(t.files[0]);
    t.value = '';
    return;
  }
  if (t.tagName === 'SELECT' || t.type === 'checkbox' || t.type === 'color') handleInputEl(t);
});

$('#inspector').addEventListener('click', (e) => {
  const chip = e.target.closest('[data-insert]');
  if (chip && state.selected >= 0) {
    const ta = $('#inspector textarea[data-prop="content"], #inspector textarea[data-prop="text"]');
    if (ta) {
      const pos = ta.selectionStart || ta.value.length;
      ta.value = ta.value.slice(0, pos) + chip.dataset.insert + ta.value.slice(pos);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.focus();
    }
    return;
  }
  const al = e.target.closest('[data-align]');
  if (al) {
    alignLayer(al.dataset.align);
    return;
  }
  const sw = e.target.closest('[data-swatch]');
  if (sw && getLayer()) {
    pushUndo('swatch');
    setPath(getLayer(), sw.dataset.swatch, sw.dataset.color);
    markDirty();
    renderInspector();
    renderLayerList();
    scheduleRender();
    return;
  }
  if (e.target.closest('#dup-btn')) duplicateLayer(state.selected);
  if (e.target.closest('#del-btn')) deleteLayer(state.selected);
});

// ------------------------------------------------------------------ fields

function renderFieldsEditor() {
  const hostEl = $('#fields-editor');
  if (!state.scene) {
    hostEl.innerHTML = '';
    return;
  }
  hostEl.innerHTML = (state.scene.fields || [])
    .map((f, i) => `
      <div class="field-row" data-field="${i}">
        <input placeholder="key" value="${esc(f.key || '')}" data-f="key" />
        <input placeholder="on-air value" value="${esc(f.default !== undefined ? f.default : '')}" data-f="default" />
        <button class="danger ghost" data-remove-field="${i}" title="Remove field">×</button>
      </div>`)
    .join('');
}

$('#fields-editor').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-remove-field]');
  if (!btn || !state.scene) return;
  pushUndo();
  state.scene.fields.splice(Number(btn.dataset.removeField), 1);
  markDirty();
  renderFieldsEditor();
  scheduleRender();
});

$('#add-field').addEventListener('click', () => {
  if (!state.scene) return;
  pushUndo();
  state.scene.fields.push({ key: 'field' + (state.scene.fields.length + 1), label: '', type: 'text', default: '' });
  markDirty();
  renderFieldsEditor();
});

// ----------------------------------------------------------------- palette

const TEXT_PRESETS = {
  heading: { content: 'Heading', style: { size: 72, weight: 800, color: '#ffffff' }, geometry: { x: 560, y: 300, w: 800, h: 110 } },
  subheading: { content: 'Subheading', style: { size: 40, weight: 600, color: '#dbeafe' }, geometry: { x: 560, y: 430, w: 800, h: 70 } },
  body: { content: 'Body text — the supporting line.', style: { size: 26, weight: 500, color: '#ffffff' }, geometry: { x: 560, y: 520, w: 800, h: 50 } },
};

$$('[data-add]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = TEXT_PRESETS[btn.dataset.preset];
    addLayer(btn.dataset.add, preset ? clone(preset) : {});
  });
});

// ------------------------------------------------------------- uploads

const UPLOAD_KEY = 'forgecast.uploads';
let uploads = [];
try { uploads = JSON.parse(localStorage.getItem(UPLOAD_KEY) || '[]'); } catch { uploads = []; }
if (!Array.isArray(uploads)) uploads = [];

function saveUploads() {
  try {
    localStorage.setItem(UPLOAD_KEY, JSON.stringify(uploads));
  } catch {
    // storage full — drop the oldest upload until it fits
    while (uploads.length > 1) {
      uploads.shift();
      try {
        localStorage.setItem(UPLOAD_KEY, JSON.stringify(uploads));
        break;
      } catch { /* keep dropping */ }
    }
    if (uploads.length <= 1) {
      try { localStorage.removeItem(UPLOAD_KEY); } catch { /* ignore */ }
    }
  }
  renderUploads();
}

function renderUploads() {
  const grid = $('#uploads-grid');
  if (!grid) return;
  $('#uploads-empty').style.display = uploads.length ? 'none' : '';
  grid.innerHTML = uploads
    .map((src, i) => `
      <div class="upload-thumb" data-upload="${i}" title="Click to add to the canvas">
        <img src="${src}" alt="upload ${i + 1}" draggable="false" />
        <button class="rm" data-upload-rm="${i}" title="Remove from uploads">×</button>
      </div>`)
    .join('');
}

function addUpload(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) return;
  if (uploads.includes(dataUrl)) return;
  uploads.push(dataUrl);
  saveUploads();
}

function dataUrlFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`could not read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function imageDims(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.width, h: img.height });
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

async function addImageToCanvas(dataUrl, dims) {
  if (!dims) dims = await imageDims(dataUrl);
  const scale = dims && dims.w ? Math.min(1, 720 / dims.w) : 1;
  addLayer('image', {
    src: dataUrl,
    geometry: dims
      ? { w: Math.round(dims.w * scale), h: Math.round(dims.h * scale) }
      : undefined,
  });
}

async function uploadFiles(files) {
  const imgs = [...(files || [])].filter((f) => f.type && f.type.startsWith('image/'));
  for (const file of imgs) {
    try {
      const url = await dataUrlFromFile(file);
      await addImageToCanvas(url, null);
      addUpload(url);
    } catch (err) {
      console.warn('upload failed:', err.message);
    }
  }
}

async function replaceSelectedImage(file) {
  const l = getLayer();
  if (!l || l.type !== 'image') return;
  try {
    const url = await dataUrlFromFile(file);
    pushUndo();
    l.src = url;
    const dims = await imageDims(url);
    if (dims) {
      const scale = Math.min(1, 720 / dims.w);
      l.geometry.w = Math.round(dims.w * scale);
      l.geometry.h = Math.round(dims.h * scale);
    }
    markDirty();
    scheduleRender();
    renderFrames();
    addUpload(url);
  } catch (err) {
    console.warn('replace failed:', err.message);
  }
}

$('#upload-btn').addEventListener('click', () => $('#upload-input').click());
$('#upload-input').addEventListener('change', (e) => {
  uploadFiles(e.target.files);
  e.target.value = ''; // allow re-picking the same file
});

$('#uploads-grid').addEventListener('click', (e) => {
  const rm = e.target.closest('[data-upload-rm]');
  if (rm) {
    uploads.splice(Number(rm.dataset.uploadRm), 1);
    saveUploads();
    return;
  }
  const thumb = e.target.closest('[data-upload]');
  if (!thumb) return;
  const src = uploads[Number(thumb.dataset.upload)];
  if (src) addImageToCanvas(src, null);
});

// image files dropped straight onto the canvas
const viewportEl = $('#viewport');
viewportEl.addEventListener('dragover', (e) => e.preventDefault());
viewportEl.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadFiles(e.dataTransfer.files || []);
});

// --------------------------------------------------------------- templates

function L(type, geometry, extra = {}, style = {}) {
  return { type, geometry, style, ...extra };
}

function newsStrap(id) {
  return {
    id,
    name: 'News Headline Strap',
    kind: 'lower-third',
    duration: 0,
    fields: [
      { key: 'headline', label: 'Headline', type: 'text', default: 'Line between Chatswood and Sydenham now open to passengers' },
      { key: 'brand', label: 'Brand', type: 'text', default: 'ABC NEWS' },
      { key: 'ticker', label: 'Ticker', type: 'textarea', default: 'Ukraine says it has destroyed a second strategic bridge in Russia\'s Kursk region • Rail line opens after year-long upgrade • Smith named captain for the summer Test series' },
    ],
    layers: [
      L('rect', { x: 60, y: 866, w: 16, h: 84 }, { z: 1, anim: { in: { type: 'slide', dir: 'right', ms: 360 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1152a3', radius: 8 }),
      L('rect', { x: 60, y: 866, w: 1178, h: 84 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 60 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(255,255,255,0.97)', radius: 8, shadow: true }),
      L('text', { x: 104, y: 866, w: 1100, h: 84 }, { z: 3, content: '{{headline}}', anim: { in: { type: 'slide', dir: 'right', ms: 480, delay: 180 }, out: { type: 'fade', ms: 250 } } }, { size: 40, weight: 800, color: '#0b2340', padX: 20, valign: 'center', nowrap: true }),
      L('text', { x: 1254, y: 866, w: 200, h: 84 }, { z: 4, content: '{{brand}}', anim: { in: { type: 'pop', ms: 320, delay: 360 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1152a3', color: '#ffffff', size: 24, weight: 800, align: 'center', valign: 'center', uppercase: true, letterSpacing: 1.5, radius: 8 }),
      L('clock', { x: 1254, y: 958, w: 200, h: 56 }, { z: 4, anim: { in: { type: 'pop', ms: 320, delay: 440 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1152a3', color: '#ffffff', size: 30, weight: 700, align: 'center', radius: 8, padX: 14, padY: 8, format: '24h' }),
      L('ticker', { x: 0, y: 1024, w: 1920, h: 56 }, { z: 5, text: '{{ticker}}', anim: { in: { type: 'slide', dir: 'up', ms: 420, delay: 500 }, out: { type: 'fade', ms: 250 } } }, { bg: '#f4f6f9', textColor: '#0b2340', size: 28, weight: 600, speed: 75, gap: 90 }),
    ],
  };
}

function breakingBanner(id) {
  return {
    id,
    name: 'Breaking News Banner',
    kind: 'lower-third',
    duration: 0,
    fields: [
      { key: 'headline', label: 'Headline', type: 'text', default: 'Emergency crews contain grassfires north of Melbourne' },
      { key: 'sub', label: 'Sub-line', type: 'text', default: 'Residents advised to monitor conditions' },
      { key: 'ticker', label: 'Ticker', type: 'textarea', default: 'Fire crews win control of grassfires north of Melbourne • Shares slide as rates rise again • Navy rescue: 12 crew winched to safety' },
    ],
    layers: [
      L('text', { x: 60, y: 830, w: 320, h: 110 }, { z: 1, content: 'BREAKING', anim: { in: { type: 'pop', ms: 340 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d21f2b', color: '#ffffff', size: 38, weight: 900, align: 'center', valign: 'center', uppercase: true, letterSpacing: 2.5, radius: 8, shadow: true }),
      L('rect', { x: 396, y: 830, w: 1120, h: 110 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 80 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,43,82,0.95)', radius: 8, shadow: true }),
      L('text', { x: 428, y: 838, w: 1060, h: 60 }, { z: 3, content: '{{headline}}', anim: { in: { type: 'slide', dir: 'right', ms: 460, delay: 200 }, out: { type: 'fade', ms: 250 } } }, { size: 38, weight: 800, color: '#ffffff', valign: 'center', nowrap: true }),
      L('text', { x: 428, y: 898, w: 1060, h: 36 }, { z: 3, content: '{{sub}}', anim: { in: { type: 'fade', ms: 400, delay: 320 }, out: { type: 'fade', ms: 250 } } }, { size: 25, weight: 500, color: '#c9d8ee', valign: 'center', nowrap: true }),
      L('clock', { x: 1532, y: 830, w: 220, h: 110 }, { z: 4, anim: { in: { type: 'pop', ms: 340, delay: 380 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d21f2b', color: '#ffffff', size: 44, weight: 800, align: 'center', radius: 8, format: '24h' }),
      L('ticker', { x: 0, y: 1024, w: 1920, h: 56 }, { z: 5, text: '{{ticker}}', anim: { in: { type: 'slide', dir: 'up', ms: 420, delay: 460 }, out: { type: 'fade', ms: 250 } } }, { bg: '#f4f6f9', textColor: '#0b2340', size: 28, weight: 600, speed: 75, gap: 90, label: 'LIVE', labelBg: '#d21f2b', labelColor: '#ffffff' }),
    ],
  };
}

function twoLineStrap(id) {
  return {
    id,
    name: 'Headline + Location Strap',
    kind: 'lower-third',
    duration: 0,
    fields: [
      { key: 'headline', label: 'Headline', type: 'text', default: 'Thousands gather for climate rally through city streets' },
      { key: 'location', label: 'Location', type: 'text', default: 'Brisbane, QLD' },
    ],
    layers: [
      L('rect', { x: 60, y: 852, w: 16, h: 96 }, { z: 1, anim: { in: { type: 'slide', dir: 'right', ms: 360 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1152a3', radius: 8 }),
      L('rect', { x: 60, y: 852, w: 1100, h: 96 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 60 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,43,82,0.93)', radius: 8, shadow: true }),
      L('text', { x: 100, y: 852, w: 1040, h: 96 }, { z: 3, content: '{{headline}}', anim: { in: { type: 'slide', dir: 'right', ms: 460, delay: 170 }, out: { type: 'fade', ms: 250 } } }, { size: 42, weight: 800, color: '#ffffff', padX: 16, valign: 'center', nowrap: true }),
      L('rect', { x: 60, y: 956, w: 1100, h: 52 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 260 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(17,82,163,0.85)', radius: 8 }),
      L('text', { x: 100, y: 956, w: 1040, h: 52 }, { z: 3, content: '{{location}}', anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 330 }, out: { type: 'fade', ms: 250 } } }, { size: 27, weight: 600, color: '#dbeafe', valign: 'center', uppercase: true, letterSpacing: 1.5, nowrap: true }),
      L('clock', { x: 1180, y: 852, w: 200, h: 96 }, { z: 4, anim: { in: { type: 'pop', ms: 320, delay: 400 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1152a3', color: '#ffffff', size: 38, weight: 800, align: 'center', radius: 8, format: '24h' }),
    ],
  };
}

function fullFrameHeadline(id) {
  return {
    id,
    name: 'Full Screen Headline',
    kind: 'full-frame',
    duration: 0,
    fields: [
      { key: 'headline', label: 'Headline', type: 'textarea', default: 'FEDERAL BUDGET: Surplus bigger than expected as spending shifts to housing' },
      { key: 'sub', label: 'Sub-line', type: 'text', default: 'Treasurer says cost-of-living relief is targeted and temporary' },
    ],
    layers: [
      L('rect', { x: 0, y: 0, w: 1920, h: 1080 }, { z: 1, anim: { in: { type: 'fade', ms: 300 }, out: { type: 'fade', ms: 250 } } }, { bg: '#0d2b52' }),
      L('rect', { x: 0, y: 0, w: 1920, h: 10 }, { z: 2, anim: { in: { type: 'slide', dir: 'left', ms: 500 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d21f2b' }),
      L('text', { x: 120, y: 110, w: 170, h: 62 }, { z: 3, content: 'LIVE', anim: { in: { type: 'pop', ms: 300, delay: 120 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d21f2b', color: '#ffffff', size: 26, weight: 800, align: 'center', valign: 'center', radius: 6, letterSpacing: 2 }),
      L('clock', { x: 1640, y: 110, w: 160, h: 62 }, { z: 3, anim: { in: { type: 'pop', ms: 300, delay: 180 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(255,255,255,0.12)', color: '#ffffff', size: 30, weight: 700, align: 'center', radius: 6, format: '24h' }),
      L('text', { x: 120, y: 380, w: 1680, h: 300 }, { z: 4, content: '{{headline}}', anim: { in: { type: 'slide', dir: 'up', ms: 520, delay: 240 }, out: { type: 'fade', ms: 250 } } }, { size: 92, weight: 900, color: '#ffffff', lineHeight: 1.08, valign: 'center' }),
      L('text', { x: 124, y: 712, w: 1680, h: 70 }, { z: 4, content: '{{sub}}', anim: { in: { type: 'slide', dir: 'up', ms: 460, delay: 400 }, out: { type: 'fade', ms: 250 } } }, { size: 34, weight: 500, color: '#9db8dc', valign: 'center' }),
    ],
  };
}

function guestTitle(id) {
  return {
    id,
    name: 'Guest Title Lower Third',
    kind: 'lower-third',
    duration: 0,
    fields: [
      { key: 'name', label: 'Name', type: 'text', default: 'Dr Anne Nguyen' },
      { key: 'title', label: 'Title', type: 'text', default: 'Chief economist, Meridian Capital' },
    ],
    layers: [
      L('rect', { x: 80, y: 900, w: 14, h: 110 }, { z: 1, anim: { in: { type: 'slide', dir: 'right', ms: 340 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1152a3', radius: 6 }),
      L('rect', { x: 80, y: 900, w: 620, h: 110 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 400, delay: 60 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,43,82,0.9)', radius: 6, shadow: true }),
      L('text', { x: 112, y: 908, w: 560, h: 62 }, { z: 3, content: '{{name}}', anim: { in: { type: 'slide', dir: 'right', ms: 440, delay: 180 }, out: { type: 'fade', ms: 250 } } }, { size: 40, weight: 800, color: '#ffffff', valign: 'center', nowrap: true }),
      L('text', { x: 112, y: 972, w: 560, h: 34 }, { z: 3, content: '{{title}}', anim: { in: { type: 'slide', dir: 'right', ms: 400, delay: 280 }, out: { type: 'fade', ms: 250 } } }, { size: 24, weight: 500, color: '#9db8dc', valign: 'center', uppercase: true, letterSpacing: 1, nowrap: true }),
      L('text', { x: 716, y: 900, w: 110, h: 110 }, { z: 4, content: 'FC', anim: { in: { type: 'pop', ms: 320, delay: 360 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1152a3', color: '#ffffff', size: 34, weight: 800, align: 'center', valign: 'center', radius: 6 }),
    ],
  };
}

function pollResults(id) {
  return {
    id,
    name: 'Poll Results Panel',
    kind: 'full-frame',
    duration: 0,
    fields: [
      { key: 'question', label: 'Question', type: 'text', default: 'Should the voting age be lowered to 16?' },
      { key: 'yesPct', label: 'Yes %', type: 'number', default: 62 },
      { key: 'noPct', label: 'No %', type: 'number', default: 38 },
      { key: 'responses', label: 'Meta line', type: 'text', default: '14,203 responses · updated live' },
    ],
    layers: [
      L('rect', { x: 0, y: 0, w: 1920, h: 1080 }, { z: 1, anim: { in: { type: 'fade', ms: 300 }, out: { type: 'fade', ms: 250 } } }, { bg: '#0d2b52' }),
      L('rect', { x: 0, y: 0, w: 1920, h: 10 }, { z: 2, anim: { in: { type: 'slide', dir: 'left', ms: 500 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d21f2b' }),
      L('text', { x: 120, y: 96, w: 160, h: 58 }, { z: 3, content: 'LIVE', anim: { in: { type: 'pop', ms: 300, delay: 100 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d21f2b', color: '#ffffff', size: 25, weight: 800, align: 'center', valign: 'center', radius: 6, letterSpacing: 2 }),
      L('clock', { x: 1640, y: 96, w: 160, h: 58 }, { z: 3, anim: { in: { type: 'pop', ms: 300, delay: 160 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(255,255,255,0.12)', color: '#ffffff', size: 29, weight: 700, align: 'center', radius: 6, format: '24h' }),
      L('text', { x: 120, y: 190, w: 1680, h: 150 }, { z: 4, content: '{{question}}', anim: { in: { type: 'slide', dir: 'up', ms: 480, delay: 220 }, out: { type: 'fade', ms: 250 } } }, { size: 64, weight: 800, color: '#ffffff', valign: 'center' }),
      L('text', { x: 124, y: 344, w: 1680, h: 44 }, { z: 4, content: '{{responses}}', anim: { in: { type: 'fade', ms: 400, delay: 360 }, out: { type: 'fade', ms: 250 } } }, { size: 26, weight: 500, color: '#9db8dc', valign: 'center' }),
      L('progress', { x: 120, y: 470, w: 1680, h: 150 }, { z: 5, value: '{{yesPct}}', anim: { in: { type: 'slide', dir: 'up', ms: 460, delay: 420 }, out: { type: 'fade', ms: 250 } } }, { label: 'YES', trackBg: 'rgba(255,255,255,0.16)', fillBg: '#1152a3', color: '#ffffff', size: 28, weight: 800, radius: 10, showPercent: true, barH: 46, gap: 12 }),
      L('progress', { x: 120, y: 650, w: 1680, h: 150 }, { z: 5, value: '{{noPct}}', anim: { in: { type: 'slide', dir: 'up', ms: 460, delay: 520 }, out: { type: 'fade', ms: 250 } } }, { label: 'NO', trackBg: 'rgba(255,255,255,0.16)', fillBg: '#d21f2b', color: '#ffffff', size: 28, weight: 800, radius: 10, showPercent: true, barH: 46, gap: 12 }),
      L('text', { x: 120, y: 860, w: 1680, h: 40 }, { z: 6, content: 'Drag the sliders in the Control room to drive these bars live.', anim: { in: { type: 'fade', ms: 400, delay: 640 }, out: { type: 'fade', ms: 250 } } }, { size: 22, weight: 500, color: '#5f7ba6', valign: 'center' }),
    ],
  };
}

function blankCanvas(id) {
  return {
    id,
    name: 'Untitled scene',
    kind: 'lower-third',
    duration: 0,
    fields: [{ key: 'headline', label: 'Headline', type: 'text', default: '' }],
    layers: [
      L('text', { x: 560, y: 470, w: 800, h: 120 }, { z: 1, content: 'Your headline here — edit me', anim: { in: { type: 'fade', ms: 400 }, out: { type: 'fade', ms: 300 } } }, { size: 72, weight: 800, color: '#ffffff', align: 'center', valign: 'center' }),
    ],
  };
}

const TEMPLATES = [
  { id: 'news-strap', name: 'News Headline Strap', desc: 'ABC-style white strap, brand chip, live clock and ticker — the classic evening-bulletin look.', make: newsStrap, thumb: ['#1152a3', '#f4f6f9', '#d21f2b'] },
  { id: 'breaking-banner', name: 'Breaking News Banner', desc: 'Red BREAKING chip, navy headline bar, sub-line, clock and LIVE ticker.', make: breakingBanner, thumb: ['#d21f2b', '#0d2b52', '#f4f6f9'] },
  { id: 'two-line', name: 'Headline + Location', desc: 'Two-line strap with headline and uppercase location strip.', make: twoLineStrap, thumb: ['#0d2b52', '#1152a3', '#dbeafe'] },
  { id: 'full-frame', name: 'Full Screen Headline', desc: 'Full-frame breaking headline with LIVE chip and clock.', make: fullFrameHeadline, thumb: ['#0d2b52', '#d21f2b', '#ffffff'] },
  { id: 'guest', name: 'Guest Title', desc: 'Name + title lower third for interviews.', make: guestTitle, thumb: ['#1152a3', '#0d2b52', '#9db8dc'] },
  { id: 'progress-poll', name: 'Poll Results Panel', desc: 'Live poll with animated YES/NO progress bars — drive the sliders from Control.', make: pollResults, thumb: ['#0d2b52', '#1152a3', '#d21f2b'] },
  { id: 'blank', name: 'Blank Canvas', desc: 'One text layer — build it your way.', make: blankCanvas, thumb: ['#101828', '#1c2a44', '#3b82f6'] },
];

function renderTemplateGrid() {
  $('#template-grid').innerHTML = TEMPLATES.map((t, i) => `
    <button class="tpl-card" data-tpl="${i}">
      <div class="tpl-thumb" style="background:${t.thumb[0]}">
        <div class="mini" style="left:8%;top:30%;width:52%;height:26%;background:${t.thumb[1]};border-radius:4px"></div>
        <div class="mini" style="left:64%;top:30%;width:26%;height:26%;background:${t.thumb[2]};border-radius:4px"></div>
        <div class="mini" style="left:0;bottom:0;width:100%;height:18%;background:${t.thumb[1]};opacity:.85"></div>
      </div>
      <div class="tpl-body">
        <div class="tpl-name">${esc(t.name)}</div>
        <div class="tpl-desc">${esc(t.desc)}</div>
      </div>
    </button>`).join('');
}

function newFromTemplate(tpl) {
  const id = 'scene-' + Date.now().toString(36);
  state.scene = tpl.make(id);
  state.selected = -1;
  syncFields();
  markDirty();
  ForgeCast.clear(0);
  state.previewActive = false;
  $('#render').classList.remove('hidden');
  renderAll();
}

function openTemplateModal() {
  renderTemplateGrid();
  $('#template-modal').classList.remove('hidden');
}

function closeTemplateModal() {
  $('#template-modal').classList.add('hidden');
}

$('#templates-btn').addEventListener('click', openTemplateModal);
$('#template-close').addEventListener('click', closeTemplateModal);
$('#template-modal').addEventListener('click', (e) => {
  const card = e.target.closest('[data-tpl]');
  if (card) {
    pushUndo();
    newFromTemplate(TEMPLATES[Number(card.dataset.tpl)]);
    closeTemplateModal();
  } else if (e.target === $('#template-modal')) {
    closeTemplateModal();
  }
});

// ------------------------------------------------------------------ scenes

async function loadSceneList() {
  state.scenes = await api('/api/scenes');
  return state.scenes;
}

async function saveScene() {
  if (!state.scene) return;
  const status = $('#save-status');
  try {
    const saved = await api(`/api/scenes/${encodeURIComponent(state.scene.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state.scene),
    });
    state.scene = clone(saved);
    state.dirty = false;
    clearDirty();
    status.textContent = 'Saved ✓';
    setTimeout(() => { status.textContent = ''; }, 2000);
    try {
      await loadSceneList();
    } catch { /* offline: keep working */ }
  } catch (err) {
    status.textContent = 'Save failed';
    alert(`Save failed:\n${err.message}`);
  }
}

function selectScene(id) {
  if (!state.scenes[id]) return;
  state.scene = clone(state.scenes[id]);
  state.selected = -1;
  clearDirty();
  ForgeCast.clear(0);
  state.previewActive = false;
  $('#render').classList.remove('hidden');
  renderAll();
}

// ----------------------------------------------------------------- preview

function previewIn() {
  if (!state.scene) return;
  state.previewActive = true;
  $('#render').classList.add('hidden');
  ForgeCast.take(state.scene, sampleData(state.scene));
}

function previewOut() {
  ForgeCast.out();
  setTimeout(() => {
    state.previewActive = false;
    $('#render').classList.remove('hidden');
  }, 430);
}

// --------------------------------------------------------------- render all

function renderAll() {
  $('#scene-name').value = state.scene ? state.scene.name : '';
  renderLayerList();
  renderInspector();
  renderFieldsEditor();
  rebuildRender();
  renderFrames();
  updateSelStatus();
  updateUndoButtons();
}

// ---------------------------------------------------------------- keyboard

document.addEventListener('keydown', (e) => {
  if (!state.scene) return;
  const tag = (e.target.tagName || '').toLowerCase();
  if (['input', 'textarea', 'select', 'button'].includes(tag)) return;
  const mod = e.ctrlKey || e.metaKey;
  const k = e.key.toLowerCase();

  if (mod && k === 'z') {
    e.preventDefault();
    if (e.shiftKey) redo();
    else undo();
  } else if (mod && k === 'y') {
    e.preventDefault();
    redo();
  } else if (mod && k === 'd') {
    e.preventDefault();
    if (state.selected >= 0) duplicateLayer(state.selected);
  } else if (mod && k === 's') {
    e.preventDefault();
    saveScene();
  } else if (e.key === 'Delete' || e.key === 'Backspace') {
    if (state.selected >= 0) {
      e.preventDefault();
      deleteLayer(state.selected);
    }
  } else if (e.key === 'Escape') {
    select(-1);
  } else if (e.key.startsWith('Arrow') && state.selected >= 0) {
    e.preventDefault();
    pushUndo('nudge');
    const g = getLayer().geometry;
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'ArrowLeft') g.x -= step;
    else if (e.key === 'ArrowRight') g.x += step;
    else if (e.key === 'ArrowUp') g.y -= step;
    else if (e.key === 'ArrowDown') g.y += step;
    liveUpdate(state.selected);
    renderInspector();
    markDirty();
  }
});

// ---------------------------------------------------------------- top bar

$('#undo-btn').addEventListener('click', undo);
$('#redo-btn').addEventListener('click', redo);
$('#save-btn').addEventListener('click', saveScene);
$('#preview-take').addEventListener('click', previewIn);
$('#preview-out').addEventListener('click', previewOut);
$('#zoom-select').addEventListener('change', (e) => {
  state.zoomOption = e.target.value;
  applyZoom();
});
window.addEventListener('resize', () => applyZoom(false));

// --------------------------------------------------------------- bootstrap

(async function init() {
  ForgeCast.mount($('#preview-host'));
  applyZoom();
  try {
    await loadSceneList();
    const ids = Object.keys(state.scenes);
    if (ids.length) {
      const preferred = TEMPLATES.map((t) => t.id).find((id) => state.scenes[id]);
      selectScene(preferred || ids[0]);
      return;
    }
  } catch (err) {
    console.warn('engine unreachable — working offline:', err.message);
  }
  newFromTemplate(TEMPLATES[0]);
})();
