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
let playoutState = { status: 'clear', onAir: null };
let patchTimer = null;
const pendingPatch = {};

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function clampPct(n) {
  const v = Number(n);
  return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0;
}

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

// ---------------------------------------------------------- live graphics

function selectedScene() {
  const item = rundown[selected];
  return item ? scenes[item.sceneId] : null;
}

function liveBars() {
  const scene = selectedScene();
  if (!scene || !Array.isArray(scene.layers)) return [];
  return scene.layers
    .map((l, i) => ({ l, i }))
    .filter(({ l }) => l.type === 'progress');
}

function onAirForSelected() {
  const item = rundown[selected];
  return !!(
    item &&
    playoutState.status === 'on_air' &&
    playoutState.onAir &&
    playoutState.onAir.sceneId === item.sceneId
  );
}

function renderLive() {
  const host = $('#live');
  const bars = liveBars();
  if (!rundown[selected] || !bars.length) {
    host.innerHTML = '<p class="hint">No progress bars in this scene — add one in the Studio (Elements → Bar).</p>';
    return;
  }
  const live = onAirForSelected();
  const item = rundown[selected];
  // Resolve a `{{field}}` value against the item's operator data so sliders
  // start where the take put them; explicit numbers pass straight through.
  const effective = (l) => {
    const raw = l.value !== undefined ? l.value : l.style && l.style.value;
    if (typeof raw === 'string') {
      const m = raw.match(/^\{\{\s*([\w.-]+)\s*\}\}$/);
      if (m && item.data && item.data[m[1]] !== undefined) return Number(item.data[m[1]]);
      return NaN;
    }
    return Number(raw);
  };
  host.innerHTML =
    bars
      .map(({ l, i }) => {
        const v = clampPct(effective(l));
        const label = (l.style && l.style.label) || `bar ${i + 1}`;
        return `
          <div class="live-row" data-live="${i}">
            <div class="live-head">
              <span class="chip">${esc(String(label))}</span>
              <span class="val">${Math.round(v)}%</span>
            </div>
            <input type="range" min="0" max="100" step="1" value="${v}" data-range="${i}" ${live ? '' : 'disabled'} />
          </div>`;
      })
      .join('') + (live ? '' : '<p class="live-off">TAKE this item on air, then drag here to drive its bars live.</p>');
}

function queuePatch(index, value) {
  const item = rundown[selected];
  if (!item) return;
  const per = (pendingPatch[item.sceneId] = pendingPatch[item.sceneId] || {});
  per[index] = value; // last write wins per bar between debounce ticks
  clearTimeout(patchTimer);
  patchTimer = setTimeout(pushPatches, 140);
}

async function pushPatches() {
  const item = rundown[selected];
  if (!item || !onAirForSelected()) return;
  const per = pendingPatch[item.sceneId];
  if (!per) return;
  pendingPatch[item.sceneId] = {};
  const patches = Object.entries(per).map(([index, value]) => ({ index: Number(index), value }));
  try {
    await post('/api/patch', { sceneId: item.sceneId, patches });
  } catch (err) {
    fail(err);
  }
}

$('#live').addEventListener('input', (e) => {
  const r = e.target.closest('[data-range]');
  if (!r) return;
  const i = Number(r.dataset.range);
  const v = clampPct(r.value);
  const row = r.closest('.live-row');
  row.querySelector('.val').textContent = `${Math.round(v)}%`;
  queuePatch(i, v);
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
    renderLive();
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
    renderLive();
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
  try {
    await post('/api/take', { sceneId: item.sceneId, data: item.data });
    pollState();
    renderLive();
  } catch (err) { fail(err); }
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
  renderLive();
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
    renderLive();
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

let lastLiveKey = null;

async function pollState() {
  try {
    const s = await api('/api/state');
    playoutState = s;
    const badge = $('#badge');
    badge.textContent = s.status.replace('_', ' ');
    badge.className = 'onair-badge ' + s.status;
    $('#onair-info').textContent = s.onAir
      ? `on air: ${s.onAir.sceneId}`
      : s.cued
        ? `cued: ${s.cued}`
        : 'nothing on air';
    // rebuild the live-graphics panel only when its eligibility changed
    const key = `${rundown[selected] ? rundown[selected].sceneId : '-'}:${onAirForSelected()}`;
    if (key !== lastLiveKey) {
      lastLiveKey = key;
      renderLive();
    }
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
  renderLive();
  fitPreview();
  pollState();
  setInterval(pollState, 1000);
})();
