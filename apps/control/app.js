'use strict';

/* ForgeCast Control — rundown & playout.
 *
 * The operator builds a rundown from saved scenes, edits each item's
 * fields, and drives the on-air output through the engine's REST API.
 * The rundown lives in localStorage; published rundowns from the
 * newsroom connector can be pulled in as well.
 */

const $ = (s) => document.querySelector(s);

let scenes = {};
let rundown = [];
let selected = -1;

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function api(path, opts) {
  const res = await fetch(path, opts);
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return res.json();
}

const post = (p, body) =>
  api(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });

function fail(err) {
  $('#err').textContent = String(err.message || err);
  setTimeout(() => { $('#err').textContent = ''; }, 4000);
}

function persist() {
  localStorage.setItem('forgecast.rundown', JSON.stringify(rundown));
}

function defaultsFor(sceneId) {
  const scene = scenes[sceneId];
  const data = {};
  (scene.fields || []).forEach((f) => { data[f.key] = f.default !== undefined ? f.default : ''; });
  return data;
}

// -------------------------------------------------------------- rundown list

function renderRundown() {
  const ul = $('#rundown');
  ul.innerHTML = rundown
    .map((item, i) => {
      const scene = scenes[item.sceneId];
      const summary = Object.entries(item.data || {})
        .map(([k, v]) => `${k}: ${String(v).slice(0, 40)}`)
        .join(' · ');
      return `
        <li class="${i === selected ? 'sel' : ''}" data-item="${i}">
          <div class="item-main">
            <span class="num">${i + 1}</span>
            <span class="name">${esc(scene ? scene.name : item.sceneId)}<small>${esc(summary)}</small></span>
          </div>
          <span class="lbtns">
            <button data-move="-1" title="Up">↑</button>
            <button data-move="1" title="Down">↓</button>
            <button class="danger" data-del="${i}" title="Remove">×</button>
          </span>
        </li>`;
    })
    .join('');
  $('#rundown-empty').style.display = rundown.length ? 'none' : '';
}

function renderFields() {
  const host = $('#fields');
  const item = rundown[selected];
  if (!item) {
    host.innerHTML = '<p class="hint">Select a rundown item.</p>';
    return;
  }
  const scene = scenes[item.sceneId];
  const fields = (scene && scene.fields) || [];
  if (scene && scene.kind === 'ticker') {
    host.innerHTML = `<p class="hint">Ticker scene — text comes from field "${esc(fields[0] ? fields[0].key : '')}".</p>`;
  }
  host.innerHTML = fields
    .map((f, i) => {
      const val = item.data[f.key] !== undefined ? item.data[f.key] : f.default || '';
      const isArea = f.type === 'textarea' || String(val).length > 60;
      return `
        <label>${esc(f.label || f.key)}
          ${isArea
            ? `<textarea rows="2" data-field="${i}">${esc(val)}</textarea>`
            : `<input data-field="${i}" value="${esc(val)}" />`}
        </label>`;
    })
    .join('');
}

$('#fields').addEventListener('input', (e) => {
  const item = rundown[selected];
  const scene = item && scenes[item.sceneId];
  const field = scene && scene.fields[Number(e.target.dataset.field)];
  if (!field) return;
  item.data[field.key] = e.target.value;
  persist();
  renderRundown();
});

$('#rundown').addEventListener('click', (e) => {
  const del = e.target.closest('[data-del]');
  const move = e.target.closest('[data-move]');
  const li = e.target.closest('[data-item]');
  if (del) {
    rundown.splice(Number(del.dataset.del), 1);
    if (selected >= rundown.length) selected = rundown.length - 1;
    persist();
    renderRundown();
    renderFields();
  } else if (move && li) {
    const i = Number(li.dataset.item);
    const j = i + Number(move.dataset.move);
    if (j < 0 || j >= rundown.length) return;
    [rundown[i], rundown[j]] = [rundown[j], rundown[i]];
    if (selected === i) selected = j;
    persist();
    renderRundown();
  } else if (li) {
    selected = Number(li.dataset.item);
    renderRundown();
    renderFields();
  }
});

// ---------------------------------------------------------------- transport

$('#cue-btn').addEventListener('click', async () => {
  const item = rundown[selected];
  if (!item) return fail(new Error('select a rundown item first'));
  try { await post('/api/cue', { sceneId: item.sceneId }); } catch (err) { fail(err); }
});

$('#take-btn').addEventListener('click', async () => {
  const item = rundown[selected];
  if (!item) return fail(new Error('select a rundown item first'));
  try { await post('/api/take', { sceneId: item.sceneId, data: item.data }); } catch (err) { fail(err); }
});

$('#out-btn').addEventListener('click', async () => {
  try { await post('/api/out'); } catch (err) { fail(err); }
});

$('#clear-btn').addEventListener('click', async () => {
  try { await post('/api/clear'); } catch (err) { fail(err); }
});

$('#next-btn').addEventListener('click', async () => {
  try {
    const s = await post('/api/next');
    const item = rundown.find((it) => it.sceneId === s.onAir && s.onAir.sceneId) || null;
    if (s.onAir) {
      const idx = rundown.findIndex((it) => it.sceneId === s.onAir.sceneId);
      if (idx >= 0) { selected = idx; renderRundown(); renderFields(); }
    }
  } catch (err) { fail(err); }
});

// ------------------------------------------------------------------- adding

$('#add-btn').addEventListener('click', () => {
  const id = $('#add-scene').value;
  if (!id || !scenes[id]) return;
  rundown.push({ id: 'i' + Date.now().toString(36), sceneId: id, data: defaultsFor(id) });
  selected = rundown.length - 1;
  persist();
  renderRundown();
  renderFields();
});

$('#load-newsroom').addEventListener('click', async () => {
  try {
    const remote = await api('/api/rundown');
    if (!remote.items || !remote.items.length) {
      return fail(new Error('no rundown published to the engine yet'));
    }
    rundown = remote.items
      .filter((it) => scenes[it.sceneId])
      .map((it) => ({
        id: 'i' + Math.random().toString(36).slice(2, 9),
        sceneId: it.sceneId,
        data: { ...defaultsFor(it.sceneId), ...(it.data || {}) },
      }));
    selected = rundown.length ? 0 : -1;
    persist();
    renderRundown();
    renderFields();
  } catch (err) { fail(err); }
});

// -------------------------------------------------------------------- state

// Keep the 1920x1080 overlay iframe scaled into its 16:9 preview box.
function fitPreview() {
  const wrap = $('#preview-wrap');
  const frame = $('#preview-frame');
  if (!wrap || !frame) return;
  const scale = wrap.clientWidth / 1920;
  frame.style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitPreview);

async function pollState() {
  try {
    const s = await api('/api/state');
    const badge = $('#badge');
    badge.textContent = s.status.replace('_', ' ');
    badge.className = 'onair-badge ' + s.status;
    $('#onair-info').textContent = s.onAir
      ? `on air: ${s.onAir.sceneId}`
      : s.cued
        ? `cued: ${s.cued}`
        : 'nothing on air';
  } catch { /* keep last state visible */ }
}

// ---------------------------------------------------------------- bootstrap

(async function init() {
  try {
    scenes = await api('/api/scenes');
  } catch (err) {
    fail(new Error('engine unreachable — is it running on :8000?'));
    return;
  }
  $('#add-scene').innerHTML = Object.values(scenes)
    .map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`)
    .join('');

  try { rundown = JSON.parse(localStorage.getItem('forgecast.rundown') || '[]'); } catch { rundown = []; }
  rundown = rundown.filter((it) => scenes[it.sceneId]);

  renderRundown();
  renderFields();
  fitPreview();
  pollState();
  setInterval(pollState, 1000);
})();
