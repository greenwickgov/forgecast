'use strict';

/* ForgeCast Studio — scene designer.
 *
 * Edits a scene object in memory, previews it through the shared renderer
 * and saves it to the engine's scene store over REST.
 */

const $ = (s) => document.querySelector(s);

const state = {
  scenes: {},     // id -> saved scene (engine store)
  scene: null,    // working copy
  selected: -1,   // selected layer index
  dirty: false,
};

// ---------------------------------------------------------------- utilities

const clone = (o) => JSON.parse(JSON.stringify(o));
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function api(path, opts) {
  const res = await fetch(path, opts);
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.json();
}

const post = (p, body) =>
  api(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });

function markDirty() {
  state.dirty = true;
  document.title = '● ForgeCast Studio';
}

function sampleData(scene) {
  const d = {};
  (scene.fields || []).forEach((f) => { d[f.key] = f.default !== undefined ? f.default : ''; });
  return d;
}

// ------------------------------------------------------------ scene loading

async function loadSceneList() {
  state.scenes = await api('/api/scenes');
  const sel = $('#scene-select');
  const current = state.scene ? state.scene.id : '';
  sel.innerHTML =
    '<option value="">— load saved scene —</option>' +
    Object.values(state.scenes)
      .map((s) => `<option value="${esc(s.id)}"${s.id === current ? ' selected' : ''}>${esc(s.name)}</option>`)
      .join('');
}

function newScene() {
  state.scene = {
    id: 'scene-' + Date.now().toString(36),
    name: 'Untitled scene',
    kind: 'lower-third',
    duration: 0,
    fields: [{ key: 'headline', label: 'Headline', type: 'text', default: 'Hello ForgeCast' }],
    layers: [],
  };
  state.selected = -1;
  markDirty();
  renderAll();
}

function loadSelectedScene() {
  const id = $('#scene-select').value;
  if (!id || !state.scenes[id]) return;
  state.scene = clone(state.scenes[id]);
  state.selected = -1;
  state.dirty = false;
  document.title = 'ForgeCast Studio';
  renderAll();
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
    document.title = 'ForgeCast Studio';
    status.textContent = 'Saved ✓';
    setTimeout(() => { status.textContent = ''; }, 2000);
    await loadSceneList();
    $('#scene-select').value = state.scene.id;
  } catch (err) {
    status.textContent = 'Save failed';
    alert(`Save failed:\n${err.message}`);
  }
}

// ------------------------------------------------------------------ preview

let previewTimer = null;
function schedulePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(renderPreview, 100);
}

function renderPreview() {
  if (!state.scene || !window.ForgeCast) return;
  ForgeCast.take(state.scene, sampleData(state.scene));
}

// ---------------------------------------------------------------- rendering

function renderAll() {
  renderSceneSettings();
  renderFieldsEditor();
  renderLayerList();
  renderInspector();
  renderPreview();
  $('#save-btn').disabled = !state.scene;
}

function renderSceneSettings() {
  const host = $('#scene-settings');
  if (!state.scene) { host.innerHTML = '<p class="hint">No scene loaded.</p>'; return; }
  const s = state.scene;
  host.innerHTML = `
    <label>ID<input value="${esc(s.id)}" data-scene="id" /></label>
    <label>Name<input value="${esc(s.name)}" data-scene="name" /></label>
    <div class="row">
      <label>Kind
        <select data-scene="kind">
          ${['lower-third', 'full-frame', 'ticker', 'wall'].map((k) => `<option value="${k}"${s.kind === k ? ' selected' : ''}>${k}</option>`).join('')}
        </select>
      </label>
      <label>Duration (s, 0 = manual)<input type="number" min="0" step="0.5" value="${s.duration || 0}" data-scene="duration" /></label>
    </div>
  `;
}

function renderFieldsEditor() {
  const host = $('#fields-editor');
  if (!state.scene) { host.innerHTML = ''; return; }
  const fields = state.scene.fields || [];
  host.innerHTML = fields
    .map((f, i) => `
      <div class="field-row" data-field="${i}">
        <input placeholder="key" value="${esc(f.key || '')}" data-f="key" />
        <input placeholder="label" value="${esc(f.label || '')}" data-f="label" />
        <input placeholder="default" value="${esc(f.default !== undefined ? f.default : '')}" data-f="default" />
        <button class="danger ghost" data-remove-field="${i}" title="Remove field">×</button>
      </div>
    `)
    .join('');
}

function renderLayerList() {
  const ul = $('#layer-list');
  if (!state.scene) { ul.innerHTML = ''; return; }
  const layers = state.scene.layers || [];
  ul.innerHTML = layers
    .map((l, i) => `
      <li class="${i === state.selected ? 'sel' : ''}" data-layer="${i}">
        <span class="lname">${l.type} · ${esc(l.content || l.src || (l.style && l.style.bg) || '')}</span>
        <span class="lbtns">
          <button data-move="-1" title="Up">↑</button>
          <button data-move="1" title="Down">↓</button>
          <button class="danger" data-del="${i}" title="Delete">×</button>
        </span>
      </li>
    `)
    .join('');
}

function num(v, d = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
}

function renderInspector() {
  const host = $('#inspector');
  if (!state.scene || state.selected < 0 || !state.scene.layers[state.selected]) {
    host.innerHTML = '<p class="hint">Select a layer to edit it.</p>';
    return;
  }
  const l = state.scene.layers[state.selected];
  const g = l.geometry || (l.geometry = { x: 100, y: 100, w: 480, h: 80 });
  const s = l.style || (l.style = {});
  const aIn = (l.anim && l.anim.in) || {};
  const aOut = (l.anim && l.anim.out) || {};

  const geom = `
    <div class="row quad">
      <label>X<input type="number" value="${num(g.x)}" data-p="geometry.x" data-num /></label>
      <label>Y<input type="number" value="${num(g.y)}" data-p="geometry.y" data-num /></label>
      <label>W<input type="number" value="${num(g.w, 400)}" data-p="geometry.w" data-num /></label>
      <label>H<input type="number" value="${num(g.h, 80)}" data-p="geometry.h" data-num /></label>
    </div>`;

  const animRows = (phase, a) => `
    <div class="row">
      <label>${phase} anim
        <select data-p="anim.${phase}.type">
          ${['none', 'fade', 'slide', 'pop'].map((t) => `<option value="${t}"${(a.type || 'none') === t ? ' selected' : ''}>${t}</option>`).join('')}
        </select>
      </label>
      <label>Dir
        <select data-p="anim.${phase}.dir">
          ${['left', 'right', 'up', 'down'].map((d) => `<option value="${d}"${(a.dir || 'left') === d ? ' selected' : ''}>${d}</option>`).join('')}
        </select>
      </label>
      <label>ms<input type="number" min="50" step="50" value="${num(a.ms, 400)}" data-p="anim.${phase}.ms" data-num /></label>
    </div>`;

  let typeSpecific = '';
  if (l.type === 'text') {
    typeSpecific = `
      <label>Content <span class="hint-inline">{{field}} allowed</span>
        <textarea data-p="content" rows="2">${esc(l.content || '')}</textarea>
      </label>
      <div class="row">
        <label>Size<input type="number" value="${num(s.size, 48)}" data-p="style.size" data-num /></label>
        <label>Weight<input type="number" min="100" step="100" value="${num(s.weight, 700)}" data-p="style.weight" data-num /></label>
        <label>Color<input type="color" value="${s.color || '#ffffff'}" data-p="style.color" /></label>
        <label>Align
          <select data-p="style.align">
            ${['left', 'center', 'right'].map((d) => `<option value="${d}"${(s.align || 'left') === d ? ' selected' : ''}>${d}</option>`).join('')}
          </select>
        </label>
      </div>`;
  } else if (l.type === 'rect') {
    typeSpecific = `
      <div class="row">
        <label>Background<input type="color" value="${(s.bg || '#0f172a').slice(0, 7)}" data-p="style.bg" /></label>
        <label>Radius<input type="number" value="${num(s.radius)}" data-p="style.radius" data-num /></label>
        <label>Opacity<input type="number" min="0" max="1" step="0.05" value="${s.opacity !== undefined ? s.opacity : 1}" data-p="style.opacity" data-num /></label>
      </div>`;
  } else if (l.type === 'image') {
    typeSpecific = `
      <label>Image URL ({{field}} allowed)<input value="${esc(l.src || s.src || '')}" data-p="src" /></label>
      <div class="row">
        <label>Fit
          <select data-p="style.fit">
            ${['cover', 'contain', 'fill'].map((d) => `<option value="${d}"${(s.fit || 'cover') === d ? ' selected' : ''}>${d}</option>`).join('')}
          </select>
        </label>
        <label>Z<input type="number" value="${num(l.z, 1)}" data-p="z" data-num /></label>
      </div>`;
  } else {
    typeSpecific = `<div class="row"><label>Z<input type="number" value="${num(l.z, 1)}" data-p="z" data-num /></label></div>`;
  }

  host.innerHTML = `
    <p class="hint-inline">Editing: <strong>${l.type}</strong></p>
    ${geom}
    ${typeSpecific}
    ${animRows('In', aIn)}
    ${animRows('Out', aOut)}
  `;
}

// ------------------------------------------------------------------- events

function getLayer() {
  return state.scene && state.scene.layers[state.selected];
}

/** Assign a dotted path like "anim.in.ms" on an object. */
function setPath(obj, path, value, numeric) {
  const keys = path.split('.');
  let o = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (typeof o[keys[i]] !== 'object' || o[keys[i]] === null) o[keys[i]] = {};
    o = o[keys[i]];
  }
  const last = keys[keys.length - 1];
  if (numeric) {
    const n = Number(value);
    o[last] = Number.isFinite(n) ? n : 0;
  } else {
    o[last] = value;
  }
}

document.addEventListener('input', (e) => {
  const t = e.target;
  if (!state.scene) return;

  if (t.dataset.scene) {
    const key = t.dataset.scene;
    state.scene[key] = key === 'duration' ? num(t.value) : t.value;
    markDirty();
    if (key === 'kind' || key === 'name') { renderLayerList(); renderSceneSettings(); }
    schedulePreview();
    return;
  }

  if (t.dataset.f) {
    const row = t.closest('[data-field]');
    const f = state.scene.fields[row.dataset.field];
    const prop = t.dataset.f;
    f[prop] = prop === 'default' ? t.value : t.value;
    markDirty();
    schedulePreview();
    return;
  }

  if (t.dataset.p && getLayer()) {
    setPath(getLayer(), t.dataset.p, t.value, t.dataset.num !== undefined);
    markDirty();
    renderLayerList();
    schedulePreview();
    return;
  }
});

$('#fields-editor').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-remove-field]');
  if (!btn || !state.scene) return;
  state.scene.fields.splice(Number(btn.dataset.removeField), 1);
  markDirty();
  renderFieldsEditor();
  schedulePreview();
});

$('#add-field').addEventListener('click', () => {
  if (!state.scene) return;
  state.scene.fields.push({ key: 'field' + ((state.scene.fields.length || 0) + 1), label: '', type: 'text', default: '' });
  markDirty();
  renderFieldsEditor();
});

$('#layer-list').addEventListener('click', (e) => {
  if (!state.scene) return;
  const del = e.target.closest('[data-del]');
  const move = e.target.closest('[data-move]');
  const li = e.target.closest('[data-layer]');
  const layers = state.scene.layers;
  if (del) {
    layers.splice(Number(del.dataset.del), 1);
    state.selected = -1;
    markDirty();
    renderLayerList();
    renderInspector();
    schedulePreview();
  } else if (move && li) {
    const i = Number(li.dataset.layer);
    const j = i + Number(move.dataset.move);
    if (j < 0 || j >= layers.length) return;
    [layers[i], layers[j]] = [layers[j], layers[i]];
    state.selected = j;
    markDirty();
    renderLayerList();
    renderInspector();
    schedulePreview();
  } else if (li) {
    state.selected = Number(li.dataset.layer);
    renderLayerList();
    renderInspector();
  }
});

document.querySelectorAll('[data-add]').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!state.scene) newScene();
    const type = btn.dataset.add;
    const layer = { type, z: (state.scene.layers.length || 0) + 1, geometry: { x: 200, y: 200, w: 480, h: type === 'text' ? 80 : 200 } };
    if (type === 'text') { layer.content = 'New text'; layer.style = { size: 48, color: '#ffffff', weight: 700, align: 'left' }; }
    if (type === 'rect') { layer.style = { bg: '#2563eb', radius: 8 }; }
    if (type === 'image') { layer.src = ''; layer.style = { fit: 'cover' }; }
    layer.anim = { in: { type: 'fade', ms: 400 }, out: { type: 'fade', ms: 300 } };
    state.scene.layers.push(layer);
    state.selected = state.scene.layers.length - 1;
    markDirty();
    renderLayerList();
    renderInspector();
    schedulePreview();
  });
});

// Drag layers inside the preview (no re-render during drag).
$('#preview').addEventListener('mousedown', (e) => {
  const el = e.target.closest('.fc-layer');
  if (!el || !state.scene || state.selected < 0) return;
  const stageEl = $('#preview .fc-stage');
  if (!stageEl) return;
  const scale = stageEl.getBoundingClientRect().width / ForgeCast.STAGE_W;
  const layer = state.scene.layers[state.selected];
  layer.geometry = layer.geometry || {};
  const startX = e.clientX;
  const startY = e.clientY;
  const origX = num(layer.geometry.x);
  const origY = num(layer.geometry.y);
  function onMove(ev) {
    layer.geometry.x = Math.round(origX + (ev.clientX - startX) / scale);
    layer.geometry.y = Math.round(origY + (ev.clientY - startY) / scale);
    el.style.left = layer.geometry.x + 'px';
    el.style.top = layer.geometry.y + 'px';
  }
  function onUp() {
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    markDirty();
    renderInspector();
    schedulePreview();
  }
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
});

$('#new-btn').addEventListener('click', newScene);
$('#save-btn').addEventListener('click', saveScene);
$('#scene-select').addEventListener('change', loadSelectedScene);
$('#preview-take').addEventListener('click', () => { if (state.scene) renderPreview(); });
$('#preview-clear').addEventListener('click', () => ForgeCast.clear(0));

// ----------------------------------------------------------------- bootstrap

(async function init() {
  ForgeCast.mount($('#preview'));
  try {
    await loadSceneList();
    const ids = Object.keys(state.scenes);
    if (ids.length) {
      $('#scene-select').value = ids[0];
      loadSelectedScene();
      return;
    }
  } catch (err) {
    console.warn('engine unreachable, starting offline:', err.message);
  }
  newScene();
})();
