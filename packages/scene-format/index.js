'use strict';

/**
 * ForgeCast Scene Format
 *
 * A scene is a portable JSON document that describes a broadcast graphic:
 * its kind, the editable fields an operator fills in, and the layer stack
 * the renderer draws on a fixed 1920x1080 stage.
 *
 * This module is the single source of truth for validation and template
 * rendering. It is dependency-free so every app in the suite can use it.
 */

const KINDS = ['lower-third', 'full-frame', 'ticker', 'wall'];
const LAYER_TYPES = ['rect', 'text', 'image'];
const ANIM_TYPES = ['none', 'fade', 'slide', 'pop'];
const ANIM_DIRS = ['left', 'right', 'up', 'down'];

const schema = require('./schema.json');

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
    out.layers = Array.isArray(out.layers) ? out.layers : [];
  }
  return out;
}

module.exports = {
  KINDS,
  LAYER_TYPES,
  ANIM_TYPES,
  ANIM_DIRS,
  schema,
  validateScene,
  renderTemplate,
  normalizeScene,
};
