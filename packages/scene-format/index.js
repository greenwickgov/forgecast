'use strict';

/**
 * ForgeCast Scene Format
 *
 * A scene is a portable JSON document that describes a broadcast graphic:
 * its kind, the editable fields an operator fills in, and the layer stack
 * the renderer draws on a fixed 1920x1080 stage.
 *
 * Layer types:
 *   rect     — a positioned box (backgrounds, bars, chips, frames)
 *   ellipse  — a filled circle / oval
 *   text     — a text block with {{field}} placeholders and full styling
 *   image    — a fitted image from a URL (may itself be a {{field}})
 *   clock    — a live station clock (HH:MM, optional seconds / 12h / TZ)
 *   ticker   — a marquee news ticker inside the layer bounds
 *   progress — a label + horizontal bar (polls, results, meters); its value
 *              can be updated live on air through the engine's patch API
 *   map      — US-states tile cartogram coloured per party (election nights)
 *   seats    — parliament hemicycle arc with one dot per seat
 *   evbar    — electoral-votes / seats scale bar with a "270 to win" marker
 *   results  — race result rows: name | party | % | votes | color | called
 *   donut    — animated percentage gauge (turnout meters)
 *   shape    — vector shapes (triangle, star, check, arrow, line, ring, diamond)
 *
 * Every layer supports in/out animations (none, fade, slide, pop) with an
 * optional entrance delay for staggered broadcast-style builds. Any layer can
 * be tilted in 3D (style.rx / style.ry) and text can be extruded
 * (style.extrude) for broadcast-style 3D title cards.
 *
 * This module is the single source of truth for validation and template
 * rendering. It is dependency-free so every app in the suite can use it.
 */

const KINDS = ['lower-third', 'full-frame', 'ticker', 'wall'];
const LAYER_TYPES = [
  'rect', 'ellipse', 'text', 'image', 'clock', 'ticker', 'progress',
  'map', 'seats', 'evbar', 'results', 'donut', 'shape',
];
const ANIM_TYPES = ['none', 'fade', 'slide', 'pop'];
const ANIM_DIRS = ['left', 'right', 'up', 'down'];

const schema = require('./schema.json');
const templates = require('./templates');

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/**
 * Validate a scene document.
 * @returns {{ok: boolean, errors: string[]}}
 */
function validateScene(scene) {
  const errors = [];

  if (!isPlainObject(scene)) {
    return { ok: false, errors: ['scene must be a JSON object'] };
  }
  if (typeof scene.id !== 'string' || !scene.id.trim()) {
    errors.push('id must be a non-empty string');
  }
  if (typeof scene.name !== 'string' || !scene.name.trim()) {
    errors.push('name must be a non-empty string');
  }
  if (scene.kind !== undefined && !KINDS.includes(scene.kind)) {
    errors.push(`kind must be one of: ${KINDS.join(', ')}`);
  }
  if (scene.duration !== undefined && !Number.isFinite(Number(scene.duration))) {
    errors.push('duration must be a number (seconds, 0 = manual out)');
  }
  if (scene.fields !== undefined) {
    if (!Array.isArray(scene.fields)) {
      errors.push('fields must be an array');
    } else {
      scene.fields.forEach((f, i) => {
        if (!isPlainObject(f) || typeof f.key !== 'string' || !f.key.trim()) {
          errors.push(`fields[${i}] must be an object with a non-empty "key"`);
        }
      });
    }
  }
  if (scene.kind === 'ticker') {
    if (!isPlainObject(scene.ticker)) {
      errors.push('ticker scenes must include a "ticker" object');
    }
  } else {
    if (!Array.isArray(scene.layers) || scene.layers.length === 0) {
      errors.push('scene must include a non-empty "layers" array');
    } else {
      scene.layers.forEach((l, i) => {
        if (!isPlainObject(l)) {
          errors.push(`layers[${i}] must be an object`);
        } else if (!LAYER_TYPES.includes(l.type)) {
          errors.push(`layers[${i}].type must be one of: ${LAYER_TYPES.join(', ')}`);
        }
      });
    }
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Substitute {{field}} placeholders in a string with operator data.
 * Unknown fields resolve to an empty string so nothing broken ever
 * reaches the on-air output.
 */
function renderTemplate(str, data) {
  if (typeof str !== 'string') return str;
  return str.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (m, key) => {
    const v = data ? data[key] : undefined;
    return v === undefined || v === null ? '' : String(v);
  });
}

function normalizeAnim(anim) {
  if (!isPlainObject(anim)) return undefined;
  const out = {};
  for (const phase of ['in', 'out']) {
    const p = anim[phase];
    if (!isPlainObject(p)) continue;
    const a = {
      type: ANIM_TYPES.includes(p.type) ? p.type : 'fade',
      dir: ANIM_DIRS.includes(p.dir) ? p.dir : 'left',
      ms: Number.isFinite(Number(p.ms)) ? Math.max(50, Number(p.ms)) : 400,
    };
    if (phase === 'in' && Number.isFinite(Number(p.delay))) {
      a.delay = Math.max(0, Number(p.delay));
    }
    out[phase] = a;
  }
  return Object.keys(out).length ? out : undefined;
}

/** Fill in per-layer defaults so downstream code can rely on a stable shape. */
function normalizeLayer(layer) {
  const out = isPlainObject(layer) ? { ...layer } : {};
  out.type = LAYER_TYPES.includes(out.type) ? out.type : 'rect';
  out.z = Number.isFinite(Number(out.z)) ? Number(out.z) : 1;
  const g = isPlainObject(out.geometry) ? { ...out.geometry } : {};
  out.geometry = {
    x: Number(g.x) || 0,
    y: Number(g.y) || 0,
    w: Number(g.w) || 480,
    h: Number(g.h) || 80,
  };
  out.style = isPlainObject(out.style) ? { ...out.style } : {};
  const anim = normalizeAnim(out.anim);
  if (anim) out.anim = anim;
  else delete out.anim;
  if (out.rotation !== undefined && out.rotation !== null) {
    const r = Number(out.rotation);
    out.rotation = Number.isFinite(r) ? r : 0;
    if (!out.rotation) delete out.rotation;
  } else {
    delete out.rotation;
  }
  return out;
}

/**
 * Apply live playout patches to a scene copy. Used by the engine when the
 * operator nudges progress values / text on air without re-taking.
 *
 * A patch is `{ index, value?, content?, text? }` where `index` is the
 * position in `scene.layers`. Returns `{ scene, applied }` with a shallow
 * copy — the input scene is never mutated.
 */
function applyPatches(scene, patches) {
  const out = { ...scene, layers: (scene.layers || []).map((l) => ({ ...l, style: { ...(l.style || {}) } })) };
  let applied = 0;
  (Array.isArray(patches) ? patches : []).forEach((p) => {
    if (!isPlainObject(p)) return;
    const i = Number(p.index);
    if (!Number.isInteger(i) || i < 0 || i >= out.layers.length) return;
    const l = out.layers[i];
    let touched = false;
    if (p.value !== undefined) {
      const v = Number(p.value);
      if (Number.isFinite(v)) {
        l.value = Math.min(100, Math.max(0, v));
        touched = true;
      }
    }
    if (typeof p.content === 'string') { l.content = p.content; touched = true; }
    if (typeof p.text === 'string') { l.text = p.text; touched = true; }
    if (isPlainObject(p.style)) {
      Object.assign(l.style, p.style);
      touched = true;
    }
    if (touched) applied += 1;
  });
  return { scene: out, applied };
}

/**
 * Fill in defaults and normalize numeric fields so downstream code can
 * rely on a stable shape.
 */
function normalizeScene(scene) {
  const out = { ...scene };
  out.kind = out.kind || 'lower-third';
  out.duration = Number(out.duration || 0);
  out.fields = Array.isArray(out.fields) ? out.fields : [];
  if (out.kind !== 'ticker') {
    out.layers = Array.isArray(out.layers) ? out.layers.map(normalizeLayer) : [];
  }
  return out;
}

module.exports = {
  KINDS,
  LAYER_TYPES,
  ANIM_TYPES,
  ANIM_DIRS,
  schema,
  templates,
  validateScene,
  renderTemplate,
  normalizeScene,
  normalizeLayer,
  applyPatches,
};
