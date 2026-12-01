'use strict';

/**
 * ForgeCast Template Library — election overlays B part.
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


  function electionPrecinctsBug(id) {
    return {
      id,
      name: 'Precincts Reporting Bug',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'chip', label: 'Chip label', type: 'text', default: 'NATIONAL COUNT' },
        { key: 'pct', label: 'Reported (%)', type: 'text', default: '76' },
        { key: 'sub', label: 'Sub line', type: 'text', default: '3,412 OF 4,500' },
      ],
      layers: [
        L('rect', { x: 60, y: 60, w: 360, h: 372 }, { z: 1, anim: { in: { type: 'slide', dir: 'down', ms: 380 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(10,18,36,0.88)', radius: 16, shadow: true }),
        L('text', { x: 76, y: 76, w: 328, h: 52 }, { z: 2, content: '{{chip}}', anim: { in: { type: 'pop', ms: 320, delay: 120 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d0342c', color: '#ffffff', size: 22, weight: 900, align: 'center', valign: 'center', radius: 10, uppercase: true, letterSpacing: 2 }),
        L('donut', { x: 90, y: 146, w: 300, h: 270 }, { z: 2, value: '{{pct}}', anim: { in: { type: 'fade', ms: 420, delay: 220 }, out: { type: 'fade', ms: 250 } } }, { label: 'PRECINCTS IN', labelSize: 22, labelColor: '#9db8dc', color: '#fbbf24', trackColor: 'rgba(255,255,255,0.14)', thickness: 24, centerSize: 62, centerColor: '#ffffff', sub: '{{sub}}', subSize: 20 }),
      ],
    };
  }

  function electionAnalyst(id) {
    return {
      id,
      name: 'Election Analyst Strap',
      kind: 'lower-third',
      duration: 0,
      fields: [
        { key: 'name', label: 'Name', type: 'text', default: 'DR. ALANA REYES' },
        { key: 'role', label: 'Role line', type: 'text', default: 'ELECTION ANALYST · FORGECAST DECISION DESK' },
        { key: 'brand', label: 'Brand chip', type: 'text', default: 'ELECTION HQ' },
      ],
      layers: [
        L('rect', { x: 60, y: 866, w: 16, h: 84 }, { z: 1, anim: { in: { type: 'slide', dir: 'right', ms: 340 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d0342c', radius: 8 }),
        L('rect', { x: 60, y: 866, w: 1000, h: 84 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 400, delay: 60 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(255,255,255,0.97)', radius: 8, shadow: true }),
        L('text', { x: 100, y: 866, w: 940, h: 84 }, { z: 3, content: '{{name}}', anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 160 }, out: { type: 'fade', ms: 250 } } }, { size: 36, weight: 800, color: '#0b2340', valign: 'center', nowrap: true }),
        L('text', { x: 60, y: 958, w: 1000, h: 56 }, { z: 2, content: '{{role}}', anim: { in: { type: 'fade', ms: 400, delay: 260 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,27,54,0.92)', color: '#c9d8ee', size: 21, weight: 600, valign: 'center', uppercase: true, letterSpacing: 1, radius: 8, padX: 40 }),
        L('text', { x: 1076, y: 866, w: 300, h: 84 }, { z: 2, content: '{{brand}}', anim: { in: { type: 'pop', ms: 340, delay: 340 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d0342c', color: '#ffffff', size: 24, weight: 900, align: 'center', valign: 'center', radius: 8, letterSpacing: 1.5 }),
        L('clock', { x: 1076, y: 958, w: 220, h: 56 }, { z: 2, anim: { in: { type: 'pop', ms: 320, delay: 420 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1a2340', color: '#ffffff', size: 26, weight: 700, align: 'center', radius: 8, format: '24h' }),
        L('text', { x: 1312, y: 958, w: 106, h: 56 }, { z: 2, content: 'LIVE', anim: { in: { type: 'pop', ms: 320, delay: 480 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d21f2b', color: '#ffffff', size: 22, weight: 900, align: 'center', valign: 'center', radius: 8, letterSpacing: 2 }),
      ],
    };
  }

  function electionEvStrip(id) {
    return {
      id,
      name: 'Electoral Vote Road Strip',
      kind: 'lower-third',
      duration: 0,
      fields: [
        { key: 'ev', label: 'Parties (name:seats:color; ...)', type: 'textarea', default: 'Harris:226:#2e5fce; Trump:312:#d0342c' },
        { key: 'total', label: 'Total EVs', type: 'text', default: '538' },
        { key: 'target', label: 'Target EVs', type: 'text', default: '270' },
      ],
      layers: [
        L('rect', { x: 0, y: 966, w: 1920, h: 114 }, { z: 1, anim: { in: { type: 'slide', dir: 'up', ms: 400 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(10,18,36,0.95)', radius: 0, shadow: true }),
        L('text', { x: 40, y: 992, w: 250, h: 62 }, { z: 3, content: '270 TO WIN', anim: { in: { type: 'pop', ms: 340, delay: 160 }, out: { type: 'fade', ms: 250 } } }, { bg: '#fbbf24', color: '#111827', size: 27, weight: 900, align: 'center', valign: 'center', radius: 10, letterSpacing: 1 }),
        L('evbar', { x: 316, y: 976, w: 1564, h: 94 }, { z: 2, data: '{{ev}}', total: '{{total}}', target: '{{target}}', targetLabel: '270', anim: { in: { type: 'fade', ms: 420, delay: 240 }, out: { type: 'fade', ms: 250 } } }, { trackBg: '#1c2c50', barH: 40, labelSize: 20, textColor: '#c9d8ee', showEnds: false, markerColor: '#fbbf24' }),
      ],
    };
  }

  function electionSeatStrip(id) {
    return {
      id,
      name: 'Seat Count Strip',
      kind: 'lower-third',
      duration: 0,
      fields: [
        { key: 'house', label: 'Chamber title', type: 'text', default: 'HOUSE OF REPRESENTATIVES — LIVE SEAT COUNT' },
        { key: 'seats', label: 'Seats (party:seats:color; ...)', type: 'textarea', default: 'DEM:220:#2e5fce; GOP:215:#d0342c' },
        { key: 'dSeats', label: 'Party 1 seats', type: 'text', default: 'DEM 220' },
        { key: 'rSeats', label: 'Party 2 seats', type: 'text', default: 'GOP 215' },
        { key: 'majority', label: 'Majority note', type: 'text', default: '218 FOR MAJORITY' },
      ],
      layers: [
        L('rect', { x: 60, y: 690, w: 780, h: 330 }, { z: 1, anim: { in: { type: 'slide', dir: 'up', ms: 400 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(10,18,36,0.94)', radius: 16, shadow: true }),
        L('text', { x: 60, y: 690, w: 780, h: 60 }, { z: 2, content: '{{house}}', anim: { in: { type: 'fade', ms: 380, delay: 120 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1c2c50', color: '#ffffff', size: 23, weight: 800, align: 'center', valign: 'center', radius: 16, uppercase: true, letterSpacing: 1 }),
        L('seats', { x: 80, y: 762, w: 370, h: 244 }, { z: 2, data: '{{seats}}', anim: { in: { type: 'fade', ms: 460, delay: 220 }, out: { type: 'fade', ms: 250 } } }, { rows: 4, legend: false, centerLabel: '{{majority}}', centerSize: 22, centerColor: '#fbbf24' }),
        L('text', { x: 480, y: 774, w: 340, h: 86 }, { z: 2, content: '{{dSeats}}', anim: { in: { type: 'pop', ms: 340, delay: 340 }, out: { type: 'fade', ms: 250 } } }, { size: 52, weight: 900, color: '#6f9bf0', valign: 'center', align: 'center' }),
        L('text', { x: 480, y: 872, w: 340, h: 86 }, { z: 2, content: '{{rSeats}}', anim: { in: { type: 'pop', ms: 340, delay: 420 }, out: { type: 'fade', ms: 250 } } }, { size: 52, weight: 900, color: '#ef8a82', valign: 'center', align: 'center' }),
        L('text', { x: 480, y: 972, w: 340, h: 40 }, { z: 2, content: '{{majority}}', anim: { in: { type: 'fade', ms: 400, delay: 500 }, out: { type: 'fade', ms: 250 } } }, { size: 20, weight: 700, color: '#9db8dc', valign: 'center', align: 'center', uppercase: true, letterSpacing: 1 }),
      ],
    };
  }

  function electionWinner3d(id) {
    return {
      id,
      name: '3D Winner Reveal',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'name', label: 'Winner', type: 'text', default: 'MORGAN' },
        { key: 'party', label: 'Party', type: 'text', default: 'DEMOCRAT' },
        { key: 'evs', label: 'Stat 1 value', type: 'text', default: '312' },
        { key: 'evLabel', label: 'Stat 1 label', type: 'text', default: 'ELECTORAL VOTES' },
        { key: 'pop', label: 'Stat 2 value', type: 'text', default: '51.0%' },
        { key: 'popLabel', label: 'Stat 2 label', type: 'text', default: 'POPULAR VOTE' },
      ],
      layers: [
        L('rect', { x: 0, y: 0, w: 1920, h: 1080 }, { z: 1, anim: { in: { type: 'fade', ms: 280 }, out: { type: 'fade', ms: 280 } } }, { bg: '#0b0f1d' }),
        L('rect', { x: -200, y: 120, w: 1500, h: 14 }, { z: 2, rotation: -10, anim: { in: { type: 'slide', dir: 'right', ms: 480 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d0342c', radius: 8 }),
        L('rect', { x: 620, y: 975, w: 1500, h: 14 }, { z: 2, rotation: -10, anim: { in: { type: 'slide', dir: 'left', ms: 480, delay: 120 }, out: { type: 'fade', ms: 200 } } }, { bg: '#2e5fce', radius: 8 }),
        L('rect', { x: 240, y: 200, w: 30, h: 30 }, { z: 3, rotation: 18, anim: { in: { type: 'pop', ms: 300, delay: 620 }, out: { type: 'fade', ms: 200 } } }, { bg: '#2e5fce' }),
        L('rect', { x: 1650, y: 230, w: 24, h: 24 }, { z: 3, rotation: -14, anim: { in: { type: 'pop', ms: 300, delay: 700 }, out: { type: 'fade', ms: 200 } } }, { bg: '#fbbf24' }),
        L('rect', { x: 180, y: 620, w: 26, h: 26 }, { z: 3, rotation: 24, anim: { in: { type: 'pop', ms: 300, delay: 760 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d0342c' }),
        L('rect', { x: 410, y: 170, w: 1100, h: 570 }, { z: 4, anim: { in: { type: 'pop', ms: 440, delay: 140 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(15,29,61,0.88)', radius: 24, rx: 12, ry: 20, shadow: true }),
        L('shape', { x: 480, y: 220, w: 110, h: 110 }, { z: 5, shape: 'check', anim: { in: { type: 'pop', ms: 360, delay: 320 }, out: { type: 'fade', ms: 250 } } }, { bg: '#2e9e5b' }),
        L('text', { x: 620, y: 234, w: 720, h: 92 }, { z: 5, content: 'WINNER', anim: { in: { type: 'pop', ms: 420, delay: 400 }, out: { type: 'fade', ms: 250 } } }, { size: 72, weight: 900, color: '#fbbf24', valign: 'center', extrude: true, extrudeDepth: 9, extrudeColor: 'rgba(251,191,36,0.3)', rx: 12, ry: 20 }),
        L('text', { x: 480, y: 380, w: 960, h: 130 }, { z: 5, content: '{{name}}', anim: { in: { type: 'slide', dir: 'up', ms: 480, delay: 520 }, out: { type: 'fade', ms: 250 } } }, { size: 100, weight: 900, color: '#ffffff', valign: 'center', align: 'center', extrude: true, extrudeDepth: 12, extrudeColor: 'rgba(46,95,206,0.9)', rx: 12, ry: 20 }),
        L('text', { x: 770, y: 560, w: 380, h: 64 }, { z: 5, content: '{{party}}', anim: { in: { type: 'pop', ms: 360, delay: 660 }, out: { type: 'fade', ms: 250 } } }, { bg: '#2e5fce', color: '#ffffff', size: 28, weight: 900, align: 'center', valign: 'center', radius: 12, letterSpacing: 3, rx: 12, ry: 20 }),
        L('rect', { x: 480, y: 780, w: 460, h: 170 }, { z: 4, anim: { in: { type: 'pop', ms: 380, delay: 760 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(255,255,255,0.07)', radius: 18, rx: 10, ry: 16 }),
        L('text', { x: 480, y: 794, w: 460, h: 84 }, { z: 5, content: '{{evs}}', anim: { in: { type: 'pop', ms: 380, delay: 840 }, out: { type: 'fade', ms: 250 } } }, { size: 64, weight: 900, color: '#fbbf24', align: 'center', valign: 'center', rx: 10, ry: 16 }),
        L('text', { x: 480, y: 888, w: 460, h: 44 }, { z: 5, content: '{{evLabel}}', anim: { in: { type: 'fade', ms: 380, delay: 900 }, out: { type: 'fade', ms: 250 } } }, { size: 20, weight: 700, color: '#9db8dc', align: 'center', valign: 'center', uppercase: true, letterSpacing: 2, rx: 10, ry: 16 }),
        L('rect', { x: 980, y: 780, w: 460, h: 170 }, { z: 4, anim: { in: { type: 'pop', ms: 380, delay: 820 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(255,255,255,0.07)', radius: 18, rx: 10, ry: 16 }),
        L('text', { x: 980, y: 794, w: 460, h: 84 }, { z: 5, content: '{{pop}}', anim: { in: { type: 'pop', ms: 380, delay: 900 }, out: { type: 'fade', ms: 250 } } }, { size: 64, weight: 900, color: '#ffffff', align: 'center', valign: 'center', rx: 10, ry: 16 }),
        L('text', { x: 980, y: 888, w: 460, h: 44 }, { z: 5, content: '{{popLabel}}', anim: { in: { type: 'fade', ms: 380, delay: 960 }, out: { type: 'fade', ms: 250 } } }, { size: 20, weight: 700, color: '#9db8dc', align: 'center', valign: 'center', uppercase: true, letterSpacing: 2, rx: 10, ry: 16 }),
        L('clock', { x: 1650, y: 60, w: 160, h: 56 }, { z: 6, anim: { in: { type: 'pop', ms: 320, delay: 1000 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(255,255,255,0.12)', color: '#ffffff', size: 28, weight: 700, align: 'center', radius: 6, format: '24h' }),
      ],
    };
  }

  function electionMap3d(id) {
    return {
      id,
      name: '3D Battleground Screen',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'title', label: 'Title', type: 'text', default: 'BATTLEGROUND AMERICA' },
        { key: 'mapData', label: 'Map (state:party; ...)', type: 'textarea', default: 'PA:D;GA:R;NC:R;MI:D;WI:D;AZ:R;NV:D;ME:D;NH:D;VA:D;FL:R;TX:R;OH:R;IA:R;MT:R;NM:D;OR:D;WA:D;CA:D;IL:D;NY:D;NJ:D;MA:D;MD:D;CT:D;RI:D;DE:D;VT:D;HI:D;MN:D;CO:D' },
        { key: 'focus', label: 'Focus states', type: 'text', default: 'PA GA MI NC AZ NV WI' },
        { key: 'rows', label: 'Side rows (name|party|pct|votes|color per line)', type: 'textarea', default: 'PENNSYLVANIA|D|50.4|19|#2e5fce\nGEORGIA|R|51.1|16|#d0342c\nNORTH CAROLINA|R|51.0|16|#d0342c\nMICHIGAN|D|50.2|15|#2e5fce\nWISCONSIN|D|50.8|10|#2e5fce' },
        { key: 'foot', label: 'Footer', type: 'text', default: '9 BATTLEGROUND STATES · 93 ELECTORAL VOTES ON THE TABLE' },
      ],
      layers: [
        L('rect', { x: 0, y: 0, w: 1920, h: 1080 }, { z: 1, anim: { in: { type: 'fade', ms: 300 }, out: { type: 'fade', ms: 300 } } }, { bg: '#070b16' }),
        L('text', { x: 260, y: 80, w: 1400, h: 110 }, { z: 4, content: '{{title}}', anim: { in: { type: 'pop', ms: 480, delay: 200 }, out: { type: 'fade', ms: 250 } } }, { size: 68, weight: 900, color: '#fbbf24', align: 'center', valign: 'center', extrude: true, extrudeDepth: 10, extrudeColor: 'rgba(208,52,44,0.55)', rx: 6, letterSpacing: 2 }),
        L('rect', { x: 170, y: 250, w: 1090, h: 650 }, { z: 2, anim: { in: { type: 'pop', ms: 460, delay: 300 }, out: { type: 'fade', ms: 250 } } }, { bg: '#0f1d3d', radius: 20, rx: 16, ry: 24, shadow: true }),
        L('map', { x: 230, y: 290, w: 970, h: 570 }, { z: 3, data: '{{mapData}}', focus: '{{focus}}', anim: { in: { type: 'fade', ms: 460, delay: 440 }, out: { type: 'fade', ms: 250 } } }, { tileGap: 8, radius: 4, legend: false, demColor: '#2e5fce', repColor: '#d0342c', tossColor: '#25314d', rx: 16, ry: 24 }),
        L('rect', { x: 1290, y: 250, w: 570, h: 650 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 360 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(15,29,61,0.9)', radius: 20, rx: 16, ry: -20, shadow: true }),
        L('text', { x: 1320, y: 280, w: 510, h: 54 }, { z: 3, content: 'KEY RACES — ELECTORAL VOTES', anim: { in: { type: 'fade', ms: 400, delay: 480 }, out: { type: 'fade', ms: 250 } } }, { size: 24, weight: 800, color: '#fbbf24', valign: 'center', uppercase: true, letterSpacing: 1, rx: 16, ry: -20 }),
        L('results', { x: 1320, y: 350, w: 510, h: 430 }, { z: 3, data: '{{rows}}', anim: { in: { type: 'fade', ms: 440, delay: 560 }, out: { type: 'fade', ms: 250 } } }, { size: 25, nameW: 244, pctW: 76, votesW: 64, trackBg: 'rgba(255,255,255,0.16)', gap: 14, rx: 16, ry: -20 }),
        L('text', { x: 260, y: 940, w: 1400, h: 56 }, { z: 4, content: '{{foot}}', anim: { in: { type: 'fade', ms: 420, delay: 680 }, out: { type: 'fade', ms: 250 } } }, { size: 24, weight: 700, color: '#9db8dc', align: 'center', valign: 'center', uppercase: true, letterSpacing: 2 }),
        L('clock', { x: 1650, y: 60, w: 160, h: 56 }, { z: 5, anim: { in: { type: 'pop', ms: 320, delay: 760 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(255,255,255,0.12)', color: '#ffffff', size: 28, weight: 700, align: 'center', radius: 6, format: '24h' }),
      ],
    };
  }

  function electionRaceStack(id) {
    return {
      id,
      name: 'Race Stack Panel',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'rowsPres', label: 'Presidential rows', type: 'textarea', default: 'Harris|D|50.3||#2e5fce\nTrump|R|48.9||#d0342c' },
        { key: 'rowsSenate', label: 'Senate rows', type: 'textarea', default: 'Smith|D|51.7||#2e5fce\nJones|R|48.3||#d0342c' },
        { key: 'rowsGov', label: 'Governor rows', type: 'textarea', default: 'Brown|D|58.4||#2e5fce\nMiller|R|41.6||#d0342c' },
        { key: 'foot', label: 'Footer', type: 'text', default: 'UPDATED 11:42 PM ET · AP RACE CALLS' },
      ],
      layers: [
        L('rect', { x: 1420, y: 110, w: 450, h: 780 }, { z: 1, anim: { in: { type: 'slide', dir: 'right', ms: 400 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(10,18,36,0.93)', radius: 16, shadow: true }),
        L('text', { x: 1420, y: 110, w: 450, h: 62 }, { z: 2, content: 'RACE RESULTS', anim: { in: { type: 'pop', ms: 320, delay: 120 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d0342c', color: '#ffffff', size: 25, weight: 900, align: 'center', valign: 'center', radius: 16, uppercase: true, letterSpacing: 2 }),
        L('text', { x: 1444, y: 192, w: 402, h: 38 }, { z: 2, content: 'PRESIDENTIAL', anim: { in: { type: 'fade', ms: 360, delay: 220 }, out: { type: 'fade', ms: 250 } } }, { size: 20, weight: 900, color: '#fbbf24', valign: 'center', uppercase: true, letterSpacing: 2 }),
        L('results', { x: 1444, y: 236, w: 402, h: 120 }, { z: 2, data: '{{rowsPres}}', anim: { in: { type: 'fade', ms: 400, delay: 280 }, out: { type: 'fade', ms: 250 } } }, { size: 22, nameW: 150, pctW: 66, showVotes: false, trackBg: 'rgba(255,255,255,0.16)', gap: 10 }),
        L('text', { x: 1444, y: 388, w: 402, h: 38 }, { z: 2, content: 'SENATE', anim: { in: { type: 'fade', ms: 360, delay: 360 }, out: { type: 'fade', ms: 250 } } }, { size: 20, weight: 900, color: '#fbbf24', valign: 'center', uppercase: true, letterSpacing: 2 }),
        L('results', { x: 1444, y: 432, w: 402, h: 120 }, { z: 2, data: '{{rowsSenate}}', anim: { in: { type: 'fade', ms: 400, delay: 420 }, out: { type: 'fade', ms: 250 } } }, { size: 22, nameW: 150, pctW: 66, showVotes: false, trackBg: 'rgba(255,255,255,0.16)', gap: 10 }),
        L('text', { x: 1444, y: 584, w: 402, h: 38 }, { z: 2, content: 'GOVERNOR', anim: { in: { type: 'fade', ms: 360, delay: 500 }, out: { type: 'fade', ms: 250 } } }, { size: 20, weight: 900, color: '#fbbf24', valign: 'center', uppercase: true, letterSpacing: 2 }),
        L('results', { x: 1444, y: 628, w: 402, h: 120 }, { z: 2, data: '{{rowsGov}}', anim: { in: { type: 'fade', ms: 400, delay: 560 }, out: { type: 'fade', ms: 250 } } }, { size: 22, nameW: 150, pctW: 66, showVotes: false, trackBg: 'rgba(255,255,255,0.16)', gap: 10 }),
        L('text', { x: 1444, y: 796, w: 402, h: 70 }, { z: 2, content: '{{foot}}', anim: { in: { type: 'fade', ms: 400, delay: 640 }, out: { type: 'fade', ms: 250 } } }, { size: 19, weight: 600, color: '#9db8dc', valign: 'center', uppercase: true, letterSpacing: 1 }),
      ],
    };
  }
  return [
    { id: 'election-precincts-bug', cat: 'Election Overlays', name: 'Precincts Reporting Bug', desc: 'Corner donut badge animating precincts-reported percentage with a counts sub-line.', make: electionPrecinctsBug, thumb: ['#0a1224', '#fbbf24', '#d0342c'] },
    { id: 'election-analyst', cat: 'Election Overlays', name: 'Election Analyst Strap', desc: 'Guest-style lower third for panel talk: name, analyst role line, brand chip and clock.', make: electionAnalyst, thumb: ['#0d1b36', '#d0342c', '#f4f6f9'] },
    { id: 'election-ev-strip', cat: 'Election Overlays', name: 'Electoral Vote Road Strip', desc: 'Slim bottom-of-screen EV road strip: 270-TO-WIN chip and animated party EV bar.', make: electionEvStrip, thumb: ['#0a1224', '#fbbf24', '#2e5fce'] },
    { id: 'election-seat-strip', cat: 'Election Overlays', name: 'Seat Count Strip', desc: 'Mini hemicycle seat-count panel with big party totals and the majority note.', make: electionSeatStrip, thumb: ['#0a1224', '#2e5fce', '#d0342c'] },
    { id: 'election-winner-3d', cat: 'Election Overlays', name: '3D Winner Reveal', desc: 'Full-frame 3D reveal: tilted winner card, check badge, extruded name and stat cards.', make: electionWinner3d, thumb: ['#0b0f1d', '#fbbf24', '#2e9e5b'] },
    { id: 'election-map-3d', cat: 'Election Overlays', name: '3D Battleground Screen', desc: 'Extruded battleground title over a tilted 3D studio screen holding the live cartogram plus key-race rows.', make: electionMap3d, thumb: ['#070b16', '#fbbf24', '#2e5fce'] },
    { id: 'election-race-stack', cat: 'Election Overlays', name: 'Race Stack Panel', desc: 'Right-hand stack of presidential, senate and governor results in one live panel.', make: electionRaceStack, thumb: ['#0a1224', '#d0342c', '#fbbf24'] },
  ];
});
