'use strict';

/**
 * ForgeCast Template Library — general part.
 *
 * Registered into ForgeCastTemplateParts (browser) or required directly
 * (node); packages/scene-format/templates.js merges every part, in order,
 * into the final TEMPLATES array. Split out of the original single-file
 * library so each module stays small and reviewable.
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.ForgeCastTemplateParts = root.ForgeCastTemplateParts || [];
    root.ForgeCastTemplateParts.push(factory());
  }
})(typeof self !== 'undefined' ? self : this, () => {
  function L(type, geometry, extra = {}, style = {}) {
    return { type, geometry, style, ...extra };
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
  return [
    { id: 'progress-poll', cat: 'General', name: 'Poll Results Panel', desc: 'Live poll with animated YES/NO progress bars — drive the sliders from Control.', make: pollResults, thumb: ['#0d2b52', '#1152a3', '#d21f2b'] },
    { id: 'blank', cat: 'General', name: 'Blank Canvas', desc: 'One text layer — build it your way.', make: blankCanvas, thumb: ['#101828', '#1c2a44', '#3b82f6'] },
  ];
});
