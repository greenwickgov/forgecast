'use strict';

/**
 * ForgeCast Template Library — news part.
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
  return [
    { id: 'news-strap', cat: 'News', name: 'News Headline Strap', desc: 'ABC-style white strap, brand chip, live clock and ticker — the classic evening-bulletin look.', make: newsStrap, thumb: ['#1152a3', '#f4f6f9', '#d21f2b'] },
    { id: 'breaking-banner', cat: 'News', name: 'Breaking News Banner', desc: 'Red BREAKING chip, navy headline bar, sub-line, clock and LIVE ticker.', make: breakingBanner, thumb: ['#d21f2b', '#0d2b52', '#f4f6f9'] },
    { id: 'two-line', cat: 'News', name: 'Headline + Location', desc: 'Two-line strap with headline and uppercase location strip.', make: twoLineStrap, thumb: ['#0d2b52', '#1152a3', '#dbeafe'] },
    { id: 'full-frame', cat: 'News', name: 'Full Screen Headline', desc: 'Full-frame breaking headline with LIVE chip and clock.', make: fullFrameHeadline, thumb: ['#0d2b52', '#d21f2b', '#ffffff'] },
    { id: 'guest', cat: 'News', name: 'Guest Title', desc: 'Name + title lower third for interviews.', make: guestTitle, thumb: ['#1152a3', '#0d2b52', '#9db8dc'] },
  ];
});
