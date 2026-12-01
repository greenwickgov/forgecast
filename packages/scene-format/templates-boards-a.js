'use strict';

/**
 * ForgeCast Template Library — election night boards A part.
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


  function electionMap(id) {
    return {
      id,
      name: 'Election Night Map Board',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'headline', label: 'Headline', type: 'text', default: 'ELECTION NIGHT — THE RACE TO 270' },
        { key: 'mapData', label: 'State results (AB:D / ab:d leading / T tossup)', type: 'textarea', default: 'WA:D;OR:D;CA:D;NV:T;ID:R;MT:R;WY:R;UT:R;AZ:T;NM:D;CO:D;ND:R;SD:R;NE:R;KS:R;OK:R;TX:R;MN:D;IA:T;MO:R;AR:R;LA:R;WI:T;IL:D;MI:T;IN:R;OH:R;KY:R;TN:R;MS:R;AL:R;GA:T;FL:R;SC:R;NC:T;VA:D;WV:R;MD:D;DE:D;NJ:D;NY:D;PA:T;CT:D;RI:D;MA:D;VT:D;NH:T;ME:D;AK:R;HI:D;DC:D' },
        { key: 'focusState', label: 'Highlight state (abbr)', type: 'text', default: 'PA' },
        { key: 'focusName', label: 'Highlight state (name)', type: 'text', default: 'PENNSYLVANIA' },
        { key: 'focusEvs', label: 'Highlight state EVs', type: 'number', default: 19 },
        { key: 'resultsData', label: 'State results rows', type: 'textarea', default: 'MORGAN|DEM|51.2|268|#2e5fce|1\nCALDWELL|REP|47.5|213|#d0342c|' },
        { key: 'pctIn', label: '% of vote counted', type: 'number', default: 79 },
        { key: 'evData', label: 'EV counter data (NAME:count:#color)', type: 'text', default: 'DEM:268:#2e5fce;REP:213:#d0342c' },
      ],
      layers: [
        L('rect', { x: 0, y: 0, w: 1920, h: 1080 }, { z: 1, anim: { in: { type: 'fade', ms: 300 }, out: { type: 'fade', ms: 250 } } }, { bg: '#0a1224' }),
        L('rect', { x: 0, y: 0, w: 960, h: 8 }, { z: 2, anim: { in: { type: 'slide', dir: 'left', ms: 460 }, out: { type: 'fade', ms: 200 } } }, { bg: '#2e5fce' }),
        L('rect', { x: 960, y: 0, w: 960, h: 8 }, { z: 2, anim: { in: { type: 'slide', dir: 'left', ms: 460, delay: 90 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d0342c' }),
        L('text', { x: 120, y: 86, w: 120, h: 54 }, { z: 3, content: 'LIVE', anim: { in: { type: 'pop', ms: 300, delay: 100 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d21f2b', color: '#ffffff', size: 25, weight: 800, align: 'center', valign: 'center', radius: 6, letterSpacing: 2 }),
        L('clock', { x: 1680, y: 86, w: 120, h: 54 }, { z: 3, anim: { in: { type: 'pop', ms: 300, delay: 160 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(255,255,255,0.12)', color: '#ffffff', size: 28, weight: 700, align: 'center', radius: 6, format: '24h' }),
        L('text', { x: 120, y: 156, w: 1500, h: 64 }, { z: 4, content: '{{headline}}', anim: { in: { type: 'slide', dir: 'up', ms: 460, delay: 200 }, out: { type: 'fade', ms: 250 } } }, { size: 46, weight: 900, color: '#ffffff', letterSpacing: 1, valign: 'center' }),
        L('map', { x: 100, y: 250, w: 1010, h: 700 }, { z: 5, data: '{{mapData}}', focus: '{{focusState}}', anim: { in: { type: 'fade', ms: 520, delay: 320 }, out: { type: 'fade', ms: 250 } } }, { legend: true, tileGap: 9, radius: 3 }),
        L('rect', { x: 1160, y: 250, w: 660, h: 310 }, { z: 5, anim: { in: { type: 'slide', dir: 'right', ms: 460, delay: 420 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,27,54,0.92)', radius: 12, shadow: true }),
        L('text', { x: 1190, y: 266, w: 600, h: 44 }, { z: 6, content: '{{focusName}} · LATEST', anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 520 }, out: { type: 'fade', ms: 250 } } }, { size: 28, weight: 800, color: '#fbbf24', valign: 'center', nowrap: true }),
        L('results', { x: 1190, y: 318, w: 600, h: 220 }, { z: 6, data: '{{resultsData}}', anim: { in: { type: 'fade', ms: 460, delay: 600 }, out: { type: 'fade', ms: 250 } } }, { trackBg: 'rgba(255,255,255,0.14)', size: 26, nameW: 190, gap: 10 }),
        L('progress', { x: 1160, y: 600, w: 660, h: 110 }, { z: 6, value: '{{pctIn}}', anim: { in: { type: 'slide', dir: 'up', ms: 440, delay: 700 }, out: { type: 'fade', ms: 250 } } }, { label: 'VOTE COUNTED IN {{focusState}}', trackBg: 'rgba(255,255,255,0.14)', fillBg: '#fbbf24', color: '#ffffff', size: 24, weight: 800, radius: 10, barH: 42, gap: 10 }),
        L('text', { x: 1160, y: 730, w: 660, h: 44 }, { z: 6, content: '{{focusName}} — {{focusEvs}} ELECTORAL VOTES', anim: { in: { type: 'fade', ms: 400, delay: 820 }, out: { type: 'fade', ms: 250 } } }, { size: 24, weight: 600, color: '#9db8dc', valign: 'center' }),
        L('evbar', { x: 100, y: 975, w: 1720, h: 95 }, { z: 6, data: '{{evData}}', target: 270, total: 538, targetLabel: '270 TO WIN', anim: { in: { type: 'slide', dir: 'up', ms: 480, delay: 900 }, out: { type: 'fade', ms: 250 } } }, { trackBg: '#22314f', barH: 44, radius: 10, labelSize: 24 }),
      ],
    };
  }

  function electionResultsPanel(id) {
    return {
      id,
      name: 'State Results Detail',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'stateName', label: 'State', type: 'text', default: 'PENNSYLVANIA' },
        { key: 'evs', label: 'Electoral votes', type: 'number', default: 19 },
        { key: 'pctIn', label: '% counted', type: 'number', default: 79 },
        { key: 'turnout', label: 'Turnout %', type: 'number', default: 63 },
        { key: 'resultsData', label: 'Result rows', type: 'textarea', default: 'MORGAN|DEM|51.2|2,904,116|#2e5fce|1\nCALDWELL|REP|47.5|2,694,521|#d0342c|\nOTHER|—|1.3|73,940|#6b7280|' },
      ],
      layers: [
        L('rect', { x: 0, y: 0, w: 1920, h: 1080 }, { z: 1, anim: { in: { type: 'fade', ms: 300 }, out: { type: 'fade', ms: 250 } } }, { bg: '#0a1224' }),
        L('rect', { x: 0, y: 0, w: 960, h: 8 }, { z: 2, anim: { in: { type: 'slide', dir: 'left', ms: 460 }, out: { type: 'fade', ms: 200 } } }, { bg: '#2e5fce' }),
        L('rect', { x: 960, y: 0, w: 960, h: 8 }, { z: 2, anim: { in: { type: 'slide', dir: 'left', ms: 460, delay: 90 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d0342c' }),
        L('text', { x: 120, y: 86, w: 120, h: 54 }, { z: 3, content: 'LIVE', anim: { in: { type: 'pop', ms: 300, delay: 100 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d21f2b', color: '#ffffff', size: 25, weight: 800, align: 'center', valign: 'center', radius: 6, letterSpacing: 2 }),
        L('clock', { x: 1680, y: 86, w: 120, h: 54 }, { z: 3, anim: { in: { type: 'pop', ms: 300, delay: 160 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(255,255,255,0.12)', color: '#ffffff', size: 28, weight: 700, align: 'center', radius: 6, format: '24h' }),
        L('text', { x: 120, y: 150, w: 1680, h: 76 }, { z: 4, content: '{{stateName}} — {{evs}} ELECTORAL VOTES', anim: { in: { type: 'slide', dir: 'up', ms: 480, delay: 220 }, out: { type: 'fade', ms: 250 } } }, { size: 54, weight: 900, color: '#ffffff', valign: 'center', nowrap: true }),
        L('text', { x: 124, y: 234, w: 1680, h: 44 }, { z: 4, content: '{{pctIn}}% OF VOTE COUNTED · UPDATES EVERY 30 SECONDS', anim: { in: { type: 'fade', ms: 400, delay: 360 }, out: { type: 'fade', ms: 250 } } }, { size: 27, weight: 600, color: '#9db8dc', valign: 'center' }),
        L('rect', { x: 120, y: 300, w: 1680, h: 460 }, { z: 5, anim: { in: { type: 'slide', dir: 'up', ms: 460, delay: 420 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,27,54,0.92)', radius: 14, shadow: true }),
        L('results', { x: 170, y: 345, w: 1580, h: 380 }, { z: 6, data: '{{resultsData}}', anim: { in: { type: 'fade', ms: 460, delay: 560 }, out: { type: 'fade', ms: 250 } } }, { trackBg: 'rgba(255,255,255,0.14)', size: 32, nameW: 330, gap: 14 }),
        L('progress', { x: 120, y: 810, w: 1240, h: 130 }, { z: 6, value: '{{pctIn}}', anim: { in: { type: 'slide', dir: 'up', ms: 440, delay: 700 }, out: { type: 'fade', ms: 250 } } }, { label: 'BALLOTS COUNTED IN {{stateName}}', trackBg: 'rgba(255,255,255,0.14)', fillBg: '#2e5fce', color: '#ffffff', size: 26, weight: 800, radius: 10, barH: 46, gap: 12 }),
        L('donut', { x: 1420, y: 770, w: 280, h: 280 }, { z: 6, value: '{{turnout}}', anim: { in: { type: 'pop', ms: 420, delay: 800 }, out: { type: 'fade', ms: 250 } } }, { label: 'TURNOUT', sub: 'OF REGISTERED VOTERS', color: '#fbbf24', trackColor: 'rgba(255,255,255,0.14)' }),
      ],
    };
  }

  function electionEvCounter(id) {
    return {
      id,
      name: 'Electoral Votes Counter',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'leadLine', label: 'Sub-line', type: 'text', default: 'MORGAN LEADS 268 — 213 WITH FOUR RACES STILL OUTSTANDING' },
        { key: 'evData', label: 'EV counter data', type: 'text', default: 'DEM:268:#2e5fce;REP:213:#d0342c' },
        { key: 'party1', label: 'Party 1', type: 'text', default: 'DEMOCRATS' },
        { key: 'ev1', label: 'Party 1 EVs', type: 'number', default: 268 },
        { key: 'party2', label: 'Party 2', type: 'text', default: 'REPUBLICANS' },
        { key: 'ev2', label: 'Party 2 EVs', type: 'number', default: 213 },
      ],
      layers: [
        L('rect', { x: 0, y: 0, w: 1920, h: 1080 }, { z: 1, anim: { in: { type: 'fade', ms: 300 }, out: { type: 'fade', ms: 250 } } }, { bg: '#0a1224' }),
        L('rect', { x: 0, y: 0, w: 960, h: 8 }, { z: 2, anim: { in: { type: 'slide', dir: 'left', ms: 460 }, out: { type: 'fade', ms: 200 } } }, { bg: '#2e5fce' }),
        L('rect', { x: 960, y: 0, w: 960, h: 8 }, { z: 2, anim: { in: { type: 'slide', dir: 'left', ms: 460, delay: 90 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d0342c' }),
        L('text', { x: 120, y: 86, w: 120, h: 54 }, { z: 3, content: 'LIVE', anim: { in: { type: 'pop', ms: 300, delay: 100 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d21f2b', color: '#ffffff', size: 25, weight: 800, align: 'center', valign: 'center', radius: 6, letterSpacing: 2 }),
        L('clock', { x: 1680, y: 86, w: 120, h: 54 }, { z: 3, anim: { in: { type: 'pop', ms: 300, delay: 160 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(255,255,255,0.12)', color: '#ffffff', size: 28, weight: 700, align: 'center', radius: 6, format: '24h' }),
        L('text', { x: 120, y: 150, w: 1680, h: 100 }, { z: 4, content: 'THE ROAD TO 270', anim: { in: { type: 'slide', dir: 'up', ms: 480, delay: 220 }, out: { type: 'fade', ms: 250 } } }, { size: 72, weight: 900, color: '#ffffff', valign: 'center' }),
        L('text', { x: 124, y: 262, w: 1680, h: 46 }, { z: 4, content: '{{leadLine}}', anim: { in: { type: 'fade', ms: 400, delay: 380 }, out: { type: 'fade', ms: 250 } } }, { size: 30, weight: 600, color: '#9db8dc', valign: 'center' }),
        L('evbar', { x: 120, y: 420, w: 1680, h: 210 }, { z: 5, data: '{{evData}}', target: 270, total: 538, targetLabel: '270 TO WIN', anim: { in: { type: 'slide', dir: 'up', ms: 500, delay: 480 }, out: { type: 'fade', ms: 250 } } }, { trackBg: '#22314f', barH: 64, radius: 12, labelSize: 28 }),
        L('rect', { x: 120, y: 700, w: 800, h: 300 }, { z: 5, anim: { in: { type: 'slide', dir: 'right', ms: 460, delay: 620 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(46,95,206,0.16)', radius: 16 }),
        L('text', { x: 160, y: 730, w: 720, h: 56 }, { z: 6, content: '{{party1}}', anim: { in: { type: 'fade', ms: 380, delay: 720 }, out: { type: 'fade', ms: 250 } } }, { size: 34, weight: 800, color: '#7ea6ff', valign: 'center', uppercase: true, letterSpacing: 2 }),
        L('text', { x: 160, y: 790, w: 720, h: 180 }, { z: 6, content: '{{ev1}}', anim: { in: { type: 'pop', ms: 420, delay: 800 }, out: { type: 'fade', ms: 250 } } }, { size: 130, weight: 900, color: '#7ea6ff', valign: 'center' }),
        L('rect', { x: 1000, y: 700, w: 800, h: 300 }, { z: 5, anim: { in: { type: 'slide', dir: 'left', ms: 460, delay: 620 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(208,52,44,0.16)', radius: 16 }),
        L('text', { x: 1040, y: 730, w: 720, h: 56 }, { z: 6, content: '{{party2}}', anim: { in: { type: 'fade', ms: 380, delay: 720 }, out: { type: 'fade', ms: 250 } } }, { size: 34, weight: 800, color: '#ff9d92', valign: 'center', uppercase: true, letterSpacing: 2 }),
        L('text', { x: 1040, y: 790, w: 720, h: 180 }, { z: 6, content: '{{ev2}}', anim: { in: { type: 'pop', ms: 420, delay: 800 }, out: { type: 'fade', ms: 250 } } }, { size: 130, weight: 900, color: '#ff9d92', valign: 'center' }),
        L('text', { x: 120, y: 1026, w: 1680, h: 36 }, { z: 6, content: '538 TOTAL ELECTORAL VOTES · 270 TO WIN · CALLED RACES ONLY', anim: { in: { type: 'fade', ms: 400, delay: 900 }, out: { type: 'fade', ms: 250 } } }, { size: 23, weight: 600, color: '#5f7ba6', valign: 'center', letterSpacing: 1 }),
      ],
    };
  }

  function electionWinner(id) {
    return {
      id,
      name: 'Winner Projection Call',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'name', label: 'Winner', type: 'text', default: 'MORGAN' },
        { key: 'state', label: 'State', type: 'text', default: 'ARIZONA' },
        { key: 'party', label: 'Party', type: 'text', default: 'DEMOCRAT' },
        { key: 'detail', label: 'Detail line', type: 'text', default: '11 ELECTORAL VOTES · CALLED 11:42 PM ET' },
      ],
      layers: [
        L('rect', { x: 0, y: 0, w: 1920, h: 1080 }, { z: 1, anim: { in: { type: 'fade', ms: 260 }, out: { type: 'fade', ms: 250 } } }, { bg: '#0b0f1d' }),
        L('rect', { x: 260, y: 160, w: 30, h: 30 }, { z: 2, rotation: 18, anim: { in: { type: 'pop', ms: 300, delay: 520 }, out: { type: 'fade', ms: 200 } } }, { bg: '#2e5fce' }),
        L('rect', { x: 1620, y: 190, w: 24, h: 24 }, { z: 2, rotation: -14, anim: { in: { type: 'pop', ms: 300, delay: 620 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d0342c' }),
        L('rect', { x: 180, y: 820, w: 26, h: 26 }, { z: 2, rotation: 24, anim: { in: { type: 'pop', ms: 300, delay: 700 }, out: { type: 'fade', ms: 200 } } }, { bg: '#fbbf24' }),
        L('rect', { x: 1690, y: 790, w: 30, h: 30 }, { z: 2, rotation: -20, anim: { in: { type: 'pop', ms: 300, delay: 760 }, out: { type: 'fade', ms: 200 } } }, { bg: '#2e5fce' }),
        L('shape', { x: 760, y: 110, w: 400, h: 400 }, { z: 3, shape: 'star', anim: { in: { type: 'pop', ms: 480, delay: 120 }, out: { type: 'fade', ms: 250 } } }, { bg: '#fbbf24' }),
        L('text', { x: 810, y: 238, w: 340, h: 64 }, { z: 4, content: 'PROJECTION', anim: { in: { type: 'pop', ms: 320, delay: 420 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(11,15,29,0.92)', color: '#fbbf24', size: 30, weight: 900, align: 'center', valign: 'center', radius: 10, letterSpacing: 4 }),
        L('text', { x: 160, y: 540, w: 1600, h: 170 }, { z: 4, content: '{{name}} WINS {{state}}', anim: { in: { type: 'slide', dir: 'up', ms: 520, delay: 540 }, out: { type: 'fade', ms: 250 } } }, { size: 96, weight: 900, color: '#ffffff', align: 'center', valign: 'center', extrude: true, extrudeDepth: 12, extrudeColor: 'rgba(46,95,206,0.9)' }),
        L('text', { x: 160, y: 740, w: 1600, h: 60 }, { z: 4, content: '{{party}} · {{detail}}', anim: { in: { type: 'fade', ms: 420, delay: 760 }, out: { type: 'fade', ms: 250 } } }, { size: 34, weight: 600, color: '#9db8dc', align: 'center', valign: 'center', uppercase: true, letterSpacing: 2 }),
        L('clock', { x: 1680, y: 60, w: 140, h: 54 }, { z: 5, anim: { in: { type: 'pop', ms: 300, delay: 840 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(255,255,255,0.12)', color: '#ffffff', size: 28, weight: 700, align: 'center', radius: 6, format: '24h' }),
      ],
    };
  }

  function electionHeadToHead(id) {
    return {
      id,
      name: 'Head-to-Head Comparison',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'name1', label: 'Candidate 1', type: 'text', default: 'A. MORGAN' },
        { key: 'party1', label: 'Party 1', type: 'text', default: 'DEM' },
        { key: 'pct1', label: 'Candidate 1 %', type: 'number', default: 51.2 },
        { key: 'photo1', label: 'Candidate 1 photo (URL)', type: 'text', default: '' },
        { key: 'name2', label: 'Candidate 2', type: 'text', default: 'T. CALDWELL' },
        { key: 'party2', label: 'Party 2', type: 'text', default: 'REP' },
        { key: 'pct2', label: 'Candidate 2 %', type: 'number', default: 47.5 },
        { key: 'photo2', label: 'Candidate 2 photo (URL)', type: 'text', default: '' },
        { key: 'pctIn', label: '% counted', type: 'number', default: 79 },
      ],
      layers: [
        L('rect', { x: 0, y: 0, w: 1920, h: 1080 }, { z: 1, anim: { in: { type: 'fade', ms: 300 }, out: { type: 'fade', ms: 250 } } }, { bg: '#0a1224' }),
        L('rect', { x: 0, y: 0, w: 960, h: 1080 }, { z: 2, anim: { in: { type: 'fade', ms: 400 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(46,95,206,0.10)' }),
        L('rect', { x: 960, y: 0, w: 960, h: 1080 }, { z: 2, anim: { in: { type: 'fade', ms: 400, delay: 90 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(208,52,44,0.10)' }),
        L('text', { x: 120, y: 110, w: 1680, h: 70 }, { z: 4, content: 'THE HEAD-TO-HEAD', anim: { in: { type: 'slide', dir: 'up', ms: 460, delay: 180 }, out: { type: 'fade', ms: 250 } } }, { size: 54, weight: 900, color: '#ffffff', align: 'center', valign: 'center', letterSpacing: 2 }),
        L('rect', { x: 330, y: 250, w: 480, h: 400 }, { z: 5, anim: { in: { type: 'pop', ms: 420, delay: 300 }, out: { type: 'fade', ms: 250 } } }, { bg: '#2e5fce', radius: 18, rx: 10, ry: 16, shadow: true }),
        L('image', { x: 350, y: 270, w: 440, h: 360 }, { z: 6, src: '{{photo1}}', anim: { in: { type: 'fade', ms: 400, delay: 380 }, out: { type: 'fade', ms: 250 } } }, { fit: 'cover', radius: 12, rx: 10, ry: 16 }),
        L('text', { x: 330, y: 672, w: 480, h: 64 }, { z: 6, content: '{{name1}}', anim: { in: { type: 'slide', dir: 'up', ms: 400, delay: 460 }, out: { type: 'fade', ms: 250 } } }, { size: 42, weight: 900, color: '#ffffff', align: 'center', valign: 'center' }),
        L('progress', { x: 360, y: 756, w: 420, h: 92 }, { z: 6, value: '{{pct1}}', anim: { in: { type: 'slide', dir: 'up', ms: 420, delay: 540 }, out: { type: 'fade', ms: 250 } } }, { label: '{{party1}}', trackBg: 'rgba(255,255,255,0.16)', fillBg: '#2e5fce', color: '#ffffff', size: 24, weight: 800, radius: 8, barH: 38, gap: 8 }),
        L('rect', { x: 1110, y: 250, w: 480, h: 400 }, { z: 5, anim: { in: { type: 'pop', ms: 420, delay: 340 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d0342c', radius: 18, rx: 10, ry: -16, shadow: true }),
        L('image', { x: 1130, y: 270, w: 440, h: 360 }, { z: 6, src: '{{photo2}}', anim: { in: { type: 'fade', ms: 400, delay: 420 }, out: { type: 'fade', ms: 250 } } }, { fit: 'cover', radius: 12, rx: 10, ry: -16 }),
        L('text', { x: 1110, y: 672, w: 480, h: 64 }, { z: 6, content: '{{name2}}', anim: { in: { type: 'slide', dir: 'up', ms: 400, delay: 500 }, out: { type: 'fade', ms: 250 } } }, { size: 42, weight: 900, color: '#ffffff', align: 'center', valign: 'center' }),
        L('progress', { x: 1140, y: 756, w: 420, h: 92 }, { z: 6, value: '{{pct2}}', anim: { in: { type: 'slide', dir: 'up', ms: 420, delay: 580 }, out: { type: 'fade', ms: 250 } } }, { label: '{{party2}}', trackBg: 'rgba(255,255,255,0.16)', fillBg: '#d0342c', color: '#ffffff', size: 24, weight: 800, radius: 8, barH: 38, gap: 8 }),
        L('text', { x: 120, y: 906, w: 1680, h: 50 }, { z: 6, content: 'NATIONAL POPULAR VOTE — {{pctIn}}% OF VOTES COUNTED', anim: { in: { type: 'fade', ms: 420, delay: 660 }, out: { type: 'fade', ms: 250 } } }, { size: 30, weight: 600, color: '#9db8dc', align: 'center', valign: 'center', uppercase: true, letterSpacing: 1 }),
        L('clock', { x: 1680, y: 40, w: 140, h: 54 }, { z: 7, anim: { in: { type: 'pop', ms: 300, delay: 720 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(255,255,255,0.12)', color: '#ffffff', size: 28, weight: 700, align: 'center', radius: 6, format: '24h' }),
      ],
    };
  }
  return [
    { id: 'election-map', cat: 'Election Night', name: 'Election Night Map Board', desc: 'CNN-style war room: 50-state cartogram, focus-state result rows, % counted bar and the 270-to-win EV counter.', make: electionMap, thumb: ['#0a1224', '#2e5fce', '#d0342c'] },
    { id: 'election-results-panel', cat: 'Election Night', name: 'State Results Detail', desc: 'Big state header, three candidate result bars with votes, turnout donut and ballots-counted progress.', make: electionResultsPanel, thumb: ['#0a1224', '#1c2c50', '#fbbf24'] },
    { id: 'election-ev-counter', cat: 'Election Night', name: 'Electoral Votes Counter', desc: 'THE ROAD TO 270 — giant EV scale with the 270 marker plus party total cards.', make: electionEvCounter, thumb: ['#0a1224', '#2e5fce', '#d0342c'] },
    { id: 'election-winner', cat: 'Election Night', name: 'Winner Projection Call', desc: 'Star burst PROJECTION card with extruded 3D headline — the race-call moment.', make: electionWinner, thumb: ['#0b0f1d', '#fbbf24', '#2e5fce'] },
    { id: 'election-head-to-head', cat: 'Election Night', name: 'Head-to-Head Comparison', desc: 'Split-screen candidates with tilted photo cards, party bars and % counted.', make: electionHeadToHead, thumb: ['#0a1224', '#2e5fce', '#d0342c'] },
  ];
});
