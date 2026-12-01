'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { PlayoutState } = require('../src/state');
const {
  validateScene,
  renderTemplate,
  normalizeScene,
  applyPatches,
  templates,
} = require('@forgecast/scene-format');

const { TEMPLATES } = templates;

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

test('validateScene accepts clock and ticker elements', () => {
  const scene = {
    id: 'x',
    name: 'X',
    layers: [
      { type: 'clock', geometry: { x: 0, y: 0, w: 200, h: 60 }, style: { format: '24h' } },
      { type: 'ticker', geometry: { x: 0, y: 1000, w: 1920, h: 80 }, text: '{{ticker}}' },
    ],
  };
  const v = validateScene(scene);
  assert.deepEqual(v, { ok: true, errors: [] });
});

test('validateScene accepts ellipse and progress elements', () => {
  const scene = {
    id: 'x',
    name: 'X',
    layers: [
      { type: 'ellipse', geometry: { x: 0, y: 0, w: 120, h: 120 }, style: { bg: '#d21f2b' } },
      { type: 'progress', geometry: { x: 0, y: 400, w: 800, h: 120 }, value: 62, style: { label: 'YES' } },
      { type: 'progress', geometry: { x: 0, y: 560, w: 800, h: 120 }, value: '{{noPct}}' },
    ],
  };
  const v = validateScene(scene);
  assert.deepEqual(v, { ok: true, errors: [] });
});

test('applyPatches updates progress values and text without mutating the input', () => {
  const scene = {
    id: 'x',
    name: 'X',
    layers: [
      { type: 'text', geometry: { x: 0, y: 0, w: 100, h: 40 }, content: 'before' },
      { type: 'progress', geometry: { x: 0, y: 40, w: 100, h: 40 }, value: 10, style: { fillBg: '#1152a3' } },
    ],
  };
  const { scene: patched, applied } = applyPatches(scene, [
    { index: 0, content: 'after' },
    { index: 1, value: 250 },        // clamped to 100
    { index: 1, style: { fillBg: '#d21f2b' } },
    { index: 99, value: 5 },          // out of range, ignored
    'garbage',                        // ignored
  ]);
  assert.equal(applied, 3);
  assert.equal(patched.layers[0].content, 'after');
  assert.equal(patched.layers[1].value, 100);
  assert.equal(patched.layers[1].style.fillBg, '#d21f2b');
  // original untouched
  assert.equal(scene.layers[0].content, 'before');
  assert.equal(scene.layers[1].value, 10);
  assert.equal(scene.layers[1].style.fillBg, '#1152a3');
});

test('normalizeScene normalizes layer geometry, styles and anim delays', () => {
  const s = normalizeScene({
    id: 'n',
    name: 'N',
    layers: [
      {
        type: 'text',
        geometry: { x: '10', y: 20 },
        anim: { in: { type: 'slide', dir: 'left', ms: '300', delay: 120 }, out: { type: 'bogus' } },
      },
    ],
  });
  const l = s.layers[0];
  assert.deepEqual(l.geometry, { x: 10, y: 20, w: 480, h: 80 });
  assert.equal(l.z, 1);
  assert.deepEqual(l.style, {});
  assert.equal(l.anim.in.ms, 300);
  assert.equal(l.anim.in.delay, 120);
  assert.equal(l.anim.out.type, 'fade'); // bogus type falls back safely
  assert.equal(l.anim.out.delay, undefined); // out phase has no delay
});

test('every bundled template (news + election pack) validates cleanly', () => {
  assert.ok(Array.isArray(TEMPLATES) && TEMPLATES.length >= 19, `got ${TEMPLATES.length} templates`);
  const ids = new Set(TEMPLATES.map((t) => t.id));
  assert.equal(ids.size, TEMPLATES.length, 'template ids are unique');
  for (const t of TEMPLATES) {
    const scene = normalizeScene(t.make(`tpl-${t.id}`));
    const v = validateScene(scene);
    assert.deepEqual(v, { ok: true, errors: [] }, `template ${t.id} should validate`);
    if (scene.kind === 'ticker') {
      assert.ok(scene.ticker && scene.ticker.label, `ticker template ${t.id} has a label`);
    } else {
      assert.ok(scene.layers.length > 0, `template ${t.id} has layers`);
      scene.layers.forEach((l, i) => {
        assert.ok(l.geometry.w > 0 && l.geometry.h > 0, `template ${t.id} layer ${i} has size`);
      });
    }
    assert.ok(Array.isArray(scene.fields) && scene.fields.length > 0, `template ${t.id} exposes fields`);
  }
});

test('election layer types validate', () => {
  const scene = {
    id: 'x',
    name: 'X',
    kind: 'full-frame',
    layers: [
      { type: 'map', geometry: { x: 0, y: 0, w: 800, h: 500 }, data: 'CA:D;TX:R;PA:T', focus: 'PA' },
      { type: 'seats', geometry: { x: 0, y: 500, w: 600, h: 400 }, data: 'LIB:160:#d21f2b;CON:119:#1b3a70' },
      { type: 'evbar', geometry: { x: 0, y: 900, w: 800, h: 100 }, data: 'DEM:237:#2e5fce', target: 270, total: 538 },
      { type: 'results', geometry: { x: 800, y: 0, w: 600, h: 300 }, data: 'A|DEM|51.2|268|#2e5fce|1\nB|REP|47.5|213|#d0342c|' },
      { type: 'donut', geometry: { x: 800, y: 300, w: 300, h: 300 }, value: '{{turnout}}' },
      { type: 'shape', geometry: { x: 800, y: 600, w: 200, h: 200 }, shape: 'star' },
    ],
  };
  assert.deepEqual(validateScene(scene), { ok: true, errors: [] });
  assert.equal(
    validateScene({ id: 'y', name: 'Y', layers: [{ type: 'map' }] }).ok,
    true,
  );
});
