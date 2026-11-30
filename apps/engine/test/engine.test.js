'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { PlayoutState } = require('../src/state');
const {
  validateScene,
  renderTemplate,
  normalizeScene,
} = require('@forgecast/scene-format');

test('playout state: clear → cued → on_air → clear', () => {
  const p = new PlayoutState();
  assert.equal(p.status, 'clear');
  assert.equal(p.onAir, null);

  p.cue('sc1');
  assert.equal(p.status, 'cued');
  assert.equal(p.cued, 'sc1');

  p.take('sc1', { name: 'Ada' });
  assert.equal(p.status, 'on_air');
  assert.deepEqual(p.onAir, { sceneId: 'sc1', data: { name: 'Ada' } });
  assert.equal(p.cued, null);

  p.clear();
  assert.equal(p.status, 'clear');
  assert.equal(p.onAir, null);
});

test('playout state: cue while on air arms next without leaving on_air', () => {
  const p = new PlayoutState();
  p.take('scA', {});
  p.cue('scB');
  assert.equal(p.status, 'on_air'); // already on air stays on air
  assert.equal(p.cued, 'scB');      // but the next scene is armed
  p.take('scB', {});
  assert.equal(p.status, 'on_air');
  assert.equal(p.onAir.sceneId, 'scB');
  assert.equal(p.cued, null);
});

test('playout state emits change on every transition', () => {
  const p = new PlayoutState();
  let changes = 0;
  p.on('change', () => { changes += 1; });
  p.cue('x');
  p.take('x', {});
  p.clear();
  assert.equal(changes, 3);
});

test('validateScene accepts a well-formed lower third', () => {
  const scene = {
    id: 'lt1',
    name: 'LT',
    kind: 'lower-third',
    layers: [{ type: 'text', geometry: { x: 0, y: 0, w: 100, h: 40 } }],
    fields: [{ key: 'name' }],
  };
  const v = validateScene(scene);
  assert.deepEqual(v, { ok: true, errors: [] });
});

test('validateScene rejects malformed scenes', () => {
  assert.equal(validateScene(null).ok, false);
  assert.equal(validateScene({ id: '', name: '' }).ok, false);
  assert.equal(validateScene({ id: 'x', name: 'x' }).ok, false); // no layers
  assert.equal(
    validateScene({ id: 'x', name: 'x', layers: [{ type: 'video' }] }).ok,
    false,
  );
  assert.equal(
    validateScene({ id: 'x', name: 'x', kind: 'ticker' }).ok,
    false,
  ); // ticker config missing
  assert.ok(validateScene({ id: 't', name: 'T', kind: 'ticker', ticker: { height: 80 } }).ok);
});

test('renderTemplate substitutes fields and hides unknowns', () => {
  assert.equal(renderTemplate('Hello {{name}}', { name: 'Ada' }), 'Hello Ada');
  assert.equal(renderTemplate('{{a}}-{{b}}', { a: 1 }), '1-');
  assert.equal(renderTemplate('  {{ spaced }}  ', { spaced: 'ok' }), '  ok  ');
  assert.equal(renderTemplate('no fields here', {}), 'no fields here');
});

test('normalizeScene fills defaults', () => {
  const s = normalizeScene({ id: 'n1', name: 'N' });
  assert.equal(s.kind, 'lower-third');
  assert.equal(s.duration, 0);
  assert.deepEqual(s.fields, []);
  assert.deepEqual(s.layers, []);
});
