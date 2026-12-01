'use strict';

/**
 * ForgeCast Template Library — election night boards B part.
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


  function electionIntro3d(id) {
    return {
      id,
      name: 'Election Night 3D Intro',
      kind: 'full-frame',
      duration: 8,
      fields: [
        { key: 'title', label: 'Title', type: 'text', default: 'ELECTION NIGHT' },
        { key: 'sub', label: 'Sub-line', type: 'text', default: 'LIVE FROM THE FORGECAST DECISION DESK' },
        { key: 'brand', label: 'Brand chip', type: 'text', default: 'FORGECAST' },
        { key: 'leftScreen', label: 'Left screen text', type: 'text', default: 'MAPS + CALLS' },
        { key: 'rightScreen', label: 'Right screen text', type: 'text', default: 'SEAT COUNTS' },
      ],
      layers: [
        L('rect', { x: 0, y: 0, w: 1920, h: 1080 }, { z: 1, anim: { in: { type: 'fade', ms: 300 }, out: { type: 'fade', ms: 300 } } }, { bg: '#070b16' }),
        L('rect', { x: -220, y: 90, w: 1500, h: 16 }, { z: 2, rotation: -14, anim: { in: { type: 'slide', dir: 'right', ms: 520 }, out: { type: 'fade', ms: 200 } } }, { bg: '#2e5fce', radius: 8 }),
        L('rect', { x: 640, y: 990, w: 1500, h: 16 }, { z: 2, rotation: -14, anim: { in: { type: 'slide', dir: 'left', ms: 520, delay: 120 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d0342c', radius: 8 }),
        L('rect', { x: 150, y: 210, w: 440, h: 300 }, { z: 3, anim: { in: { type: 'pop', ms: 460, delay: 240 }, out: { type: 'fade', ms: 250 } } }, { bg: '#0f1d3d', radius: 20, rx: 14, ry: 30, shadow: true }),
        L('text', { x: 150, y: 330, w: 440, h: 60 }, { z: 4, content: '{{leftScreen}}', anim: { in: { type: 'fade', ms: 420, delay: 400 }, out: { type: 'fade', ms: 250 } } }, { size: 26, weight: 800, color: '#9db8dc', align: 'center', valign: 'center', letterSpacing: 3, rx: 14, ry: 30 }),
        L('rect', { x: 1330, y: 210, w: 440, h: 300 }, { z: 3, anim: { in: { type: 'pop', ms: 460, delay: 280 }, out: { type: 'fade', ms: 250 } } }, { bg: '#0f1d3d', radius: 20, rx: 14, ry: -30, shadow: true }),
        L('text', { x: 1330, y: 330, w: 440, h: 60 }, { z: 4, content: '{{rightScreen}}', anim: { in: { type: 'fade', ms: 420, delay: 440 }, out: { type: 'fade', ms: 250 } } }, { size: 26, weight: 800, color: '#9db8dc', align: 'center', valign: 'center', letterSpacing: 3, rx: 14, ry: -30 }),
        L('text', { x: 360, y: 400, w: 1200, h: 190 }, { z: 5, content: '{{title}}', anim: { in: { type: 'pop', ms: 560, delay: 480 }, out: { type: 'fade', ms: 300 } } }, { size: 124, weight: 900, color: '#ffffff', align: 'center', valign: 'center', extrude: true, extrudeDepth: 14, extrudeColor: 'rgba(46,95,206,0.92)', rx: 6 }),
        L('text', { x: 360, y: 620, w: 1200, h: 60 }, { z: 5, content: '{{sub}}', anim: { in: { type: 'fade', ms: 480, delay: 720 }, out: { type: 'fade', ms: 250 } } }, { size: 28, weight: 700, color: '#fbbf24', align: 'center', valign: 'center', letterSpacing: 6 }),
        L('text', { x: 810, y: 730, w: 300, h: 56 }, { z: 6, content: '{{brand}}', anim: { in: { type: 'pop', ms: 360, delay: 860 }, out: { type: 'fade', ms: 250 } } }, { bg: '#fbbf24', color: '#111827', size: 26, weight: 900, align: 'center', valign: 'center', radius: 8, letterSpacing: 2 }),
        L('clock', { x: 1640, y: 60, w: 160, h: 56 }, { z: 6, anim: { in: { type: 'pop', ms: 320, delay: 940 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(255,255,255,0.12)', color: '#ffffff', size: 30, weight: 700, align: 'center', radius: 6, format: '24h' }),
      ],
    };
  }

  function electionParliament(id) {
    return {
      id,
      name: 'Parliament Seat Count',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'chamber', label: 'Chamber', type: 'text', default: 'HOUSE OF COMMONS' },
        { key: 'seatData', label: 'Seat data (NAME:seats:#color)', type: 'text', default: 'LIB:160:#d21f2b;CON:119:#1b3a70;BQ:32:#58a8d6;NDP:25:#e0662e;GRN:2:#2e9e5b' },
        { key: 'seatResults', label: 'Party rows', type: 'textarea', default: 'LIBERAL|LIB|47.3|160|#d21f2b|1\nCONSERVATIVE|CON|35.2|119|#1b3a70|\nBLOC QUÉBÉCOIS|BQ|9.5|32|#58a8d6|\nNEW DEMOCRATS|NDP|7.4|25|#e0662e|\nGREEN|GRN|0.6|2|#2e9e5b|' },
        { key: 'majorityNote', label: 'Majority note', type: 'text', default: 'MINORITY PARLIAMENT — 170 SEATS FOR A MAJORITY' },
      ],
      layers: [
        L('rect', { x: 0, y: 0, w: 1920, h: 1080 }, { z: 1, anim: { in: { type: 'fade', ms: 300 }, out: { type: 'fade', ms: 250 } } }, { bg: '#0a1224' }),
        L('rect', { x: 0, y: 0, w: 1920, h: 8 }, { z: 2, anim: { in: { type: 'slide', dir: 'left', ms: 460 }, out: { type: 'fade', ms: 200 } } }, { bg: '#fbbf24' }),
        L('text', { x: 120, y: 86, w: 120, h: 54 }, { z: 3, content: 'LIVE', anim: { in: { type: 'pop', ms: 300, delay: 100 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d21f2b', color: '#ffffff', size: 25, weight: 800, align: 'center', valign: 'center', radius: 6, letterSpacing: 2 }),
        L('clock', { x: 1680, y: 86, w: 120, h: 54 }, { z: 3, anim: { in: { type: 'pop', ms: 300, delay: 160 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(255,255,255,0.12)', color: '#ffffff', size: 28, weight: 700, align: 'center', radius: 6, format: '24h' }),
        L('text', { x: 120, y: 140, w: 1680, h: 70 }, { z: 4, content: '{{chamber}} — SEAT COUNT', anim: { in: { type: 'slide', dir: 'up', ms: 460, delay: 200 }, out: { type: 'fade', ms: 250 } } }, { size: 50, weight: 900, color: '#ffffff', valign: 'center', nowrap: true }),
        L('seats', { x: 90, y: 240, w: 1080, h: 720 }, { z: 5, data: '{{seatData}}', anim: { in: { type: 'fade', ms: 560, delay: 340 }, out: { type: 'fade', ms: 250 } } }, { rows: 6, legend: true, showMajority: true }),
        L('rect', { x: 1210, y: 240, w: 610, h: 560 }, { z: 5, anim: { in: { type: 'slide', dir: 'right', ms: 460, delay: 460 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,27,54,0.92)', radius: 12, shadow: true }),
        L('results', { x: 1240, y: 285, w: 550, h: 470 }, { z: 6, data: '{{seatResults}}', anim: { in: { type: 'fade', ms: 460, delay: 560 }, out: { type: 'fade', ms: 250 } } }, { trackBg: 'rgba(255,255,255,0.12)', size: 24, nameW: 230, gap: 12, votesSuffix: ' SEATS', showPct: false }),
        L('text', { x: 1240, y: 770, w: 550, h: 60 }, { z: 6, content: '{{majorityNote}}', anim: { in: { type: 'fade', ms: 420, delay: 700 }, out: { type: 'fade', ms: 250 } } }, { size: 25, weight: 700, color: '#fbbf24', valign: 'center' }),
        L('text', { x: 120, y: 990, w: 1680, h: 40 }, { z: 4, content: 'EACH DOT = ONE SEAT OF 338 · PARTIES SHOWN IN ORDER OF SEATS WON', anim: { in: { type: 'fade', ms: 400, delay: 780 }, out: { type: 'fade', ms: 250 } } }, { size: 22, weight: 500, color: '#5f7ba6', valign: 'center' }),
      ],
    };
  }

  function electionLeaders(id) {
    return {
      id,
      name: 'Leaders Studio Wall',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'headline', label: 'Title', type: 'text', default: 'THE LEADERS — ELECTION NIGHT COVERAGE' },
        { key: 'leader1', label: 'Leader 1 photo (URL)', type: 'text', default: '' },
        { key: 'name1', label: 'Leader 1', type: 'text', default: 'J. MORGAN' },
        { key: 'party1', label: 'Leader 1 party', type: 'text', default: 'DEMOCRATS' },
        { key: 'leader2', label: 'Leader 2 photo (URL)', type: 'text', default: '' },
        { key: 'name2', label: 'Leader 2', type: 'text', default: 'T. CALDWELL' },
        { key: 'party2', label: 'Leader 2 party', type: 'text', default: 'REPUBLICANS' },
        { key: 'leader3', label: 'Leader 3 photo (URL)', type: 'text', default: '' },
        { key: 'name3', label: 'Leader 3', type: 'text', default: 'S. VEGA' },
        { key: 'party3', label: 'Leader 3 party', type: 'text', default: 'INDEPENDENT' },
        { key: 'deskNote', label: 'Desk note', type: 'text', default: 'Polls close across the east coast at 8:00 PM ET — results begin moments after.' },
      ],
      layers: [
        L('rect', { x: 0, y: 0, w: 1920, h: 1080 }, { z: 1, anim: { in: { type: 'fade', ms: 300 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1c0507' }),
        L('rect', { x: 240, y: 0, w: 110, h: 1080 }, { z: 2, anim: { in: { type: 'fade', ms: 500 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(0,0,0,0.28)' }),
        L('rect', { x: 480, y: 0, w: 110, h: 1080 }, { z: 2, anim: { in: { type: 'fade', ms: 500, delay: 60 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(0,0,0,0.28)' }),
        L('rect', { x: 720, y: 0, w: 110, h: 1080 }, { z: 2, anim: { in: { type: 'fade', ms: 500, delay: 120 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(0,0,0,0.28)' }),
        L('rect', { x: 960, y: 0, w: 110, h: 1080 }, { z: 2, anim: { in: { type: 'fade', ms: 500, delay: 180 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(0,0,0,0.28)' }),
        L('rect', { x: 1200, y: 0, w: 110, h: 1080 }, { z: 2, anim: { in: { type: 'fade', ms: 500, delay: 240 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(0,0,0,0.28)' }),
        L('rect', { x: 1440, y: 0, w: 110, h: 1080 }, { z: 2, anim: { in: { type: 'fade', ms: 500, delay: 300 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(0,0,0,0.28)' }),
        L('rect', { x: 1680, y: 0, w: 110, h: 1080 }, { z: 2, anim: { in: { type: 'fade', ms: 500, delay: 360 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(0,0,0,0.28)' }),
        L('text', { x: 120, y: 96, w: 1680, h: 70 }, { z: 4, content: '{{headline}}', anim: { in: { type: 'slide', dir: 'up', ms: 460, delay: 200 }, out: { type: 'fade', ms: 250 } } }, { size: 48, weight: 900, color: '#ffffff', align: 'center', valign: 'center', letterSpacing: 1 }),
        L('rect', { x: 240, y: 220, w: 400, h: 520 }, { z: 5, anim: { in: { type: 'pop', ms: 440, delay: 320 }, out: { type: 'fade', ms: 250 } } }, { bg: '#2e5fce', radius: 14, rx: 6, ry: 12, shadow: true }),
        L('image', { x: 264, y: 244, w: 352, h: 400 }, { z: 6, src: '{{leader1}}', anim: { in: { type: 'fade', ms: 400, delay: 400 }, out: { type: 'fade', ms: 250 } } }, { fit: 'cover', radius: 8, rx: 6, ry: 12 }),
        L('text', { x: 240, y: 760, w: 400, h: 60 }, { z: 6, content: '{{name1}}', anim: { in: { type: 'slide', dir: 'up', ms: 380, delay: 460 }, out: { type: 'fade', ms: 250 } } }, { size: 34, weight: 900, color: '#ffffff', align: 'center', valign: 'center' }),
        L('text', { x: 240, y: 828, w: 400, h: 44 }, { z: 6, content: '{{party1}}', anim: { in: { type: 'pop', ms: 340, delay: 520 }, out: { type: 'fade', ms: 250 } } }, { bg: '#2e5fce', color: '#ffffff', size: 21, weight: 800, align: 'center', valign: 'center', radius: 7, uppercase: true, letterSpacing: 1 }),
        L('rect', { x: 760, y: 220, w: 400, h: 520 }, { z: 5, anim: { in: { type: 'pop', ms: 440, delay: 360 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d0342c', radius: 14, rx: 6, ry: -12, shadow: true }),
        L('image', { x: 784, y: 244, w: 352, h: 400 }, { z: 6, src: '{{leader2}}', anim: { in: { type: 'fade', ms: 400, delay: 440 }, out: { type: 'fade', ms: 250 } } }, { fit: 'cover', radius: 8, rx: 6, ry: -12 }),
        L('text', { x: 760, y: 760, w: 400, h: 60 }, { z: 6, content: '{{name2}}', anim: { in: { type: 'slide', dir: 'up', ms: 380, delay: 500 }, out: { type: 'fade', ms: 250 } } }, { size: 34, weight: 900, color: '#ffffff', align: 'center', valign: 'center' }),
        L('text', { x: 760, y: 828, w: 400, h: 44 }, { z: 6, content: '{{party2}}', anim: { in: { type: 'pop', ms: 340, delay: 560 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d0342c', color: '#ffffff', size: 21, weight: 800, align: 'center', valign: 'center', radius: 7, uppercase: true, letterSpacing: 1 }),
        L('rect', { x: 1280, y: 220, w: 400, h: 520 }, { z: 5, anim: { in: { type: 'pop', ms: 440, delay: 400 }, out: { type: 'fade', ms: 250 } } }, { bg: '#b45309', radius: 14, rx: 6, ry: 12, shadow: true }),
        L('image', { x: 1304, y: 244, w: 352, h: 400 }, { z: 6, src: '{{leader3}}', anim: { in: { type: 'fade', ms: 400, delay: 480 }, out: { type: 'fade', ms: 250 } } }, { fit: 'cover', radius: 8, rx: 6, ry: 12 }),
        L('text', { x: 1280, y: 760, w: 400, h: 60 }, { z: 6, content: '{{name3}}', anim: { in: { type: 'slide', dir: 'up', ms: 380, delay: 540 }, out: { type: 'fade', ms: 250 } } }, { size: 34, weight: 900, color: '#ffffff', align: 'center', valign: 'center' }),
        L('text', { x: 1280, y: 828, w: 400, h: 44 }, { z: 6, content: '{{party3}}', anim: { in: { type: 'pop', ms: 340, delay: 600 }, out: { type: 'fade', ms: 250 } } }, { bg: '#b45309', color: '#ffffff', size: 21, weight: 800, align: 'center', valign: 'center', radius: 7, uppercase: true, letterSpacing: 1 }),
        L('rect', { x: 0, y: 950, w: 1920, h: 130 }, { z: 4, anim: { in: { type: 'slide', dir: 'up', ms: 440, delay: 640 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(10,18,36,0.94)' }),
        L('text', { x: 120, y: 990, w: 1680, h: 50 }, { z: 5, content: 'DECISION DESK: {{deskNote}}', anim: { in: { type: 'fade', ms: 420, delay: 740 }, out: { type: 'fade', ms: 250 } } }, { size: 30, weight: 600, color: '#e6ecf7', valign: 'center' }),
      ],
    };
  }

  function electionTurnout(id) {
    return {
      id,
      name: 'Turnout Gauge',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'stateName', label: 'Scope', type: 'text', default: 'NATIONWIDE' },
        { key: 'turnout', label: 'Turnout %', type: 'number', default: 63 },
        { key: 'ballots', label: 'Ballots counted', type: 'text', default: '91,400,000' },
        { key: 'earlyShare', label: 'Early vote share', type: 'text', default: '42%' },
        { key: 'mailShare', label: 'Mail-in share', type: 'text', default: '31%' },
      ],
      layers: [
        L('rect', { x: 0, y: 0, w: 1920, h: 1080 }, { z: 1, anim: { in: { type: 'fade', ms: 300 }, out: { type: 'fade', ms: 250 } } }, { bg: '#0a1224' }),
        L('rect', { x: 0, y: 0, w: 960, h: 8 }, { z: 2, anim: { in: { type: 'slide', dir: 'left', ms: 460 }, out: { type: 'fade', ms: 200 } } }, { bg: '#2e5fce' }),
        L('rect', { x: 960, y: 0, w: 960, h: 8 }, { z: 2, anim: { in: { type: 'slide', dir: 'left', ms: 460, delay: 90 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d0342c' }),
        L('text', { x: 120, y: 86, w: 120, h: 54 }, { z: 3, content: 'LIVE', anim: { in: { type: 'pop', ms: 300, delay: 100 }, out: { type: 'fade', ms: 200 } } }, { bg: '#d21f2b', color: '#ffffff', size: 25, weight: 800, align: 'center', valign: 'center', radius: 6, letterSpacing: 2 }),
        L('clock', { x: 1680, y: 86, w: 120, h: 54 }, { z: 3, anim: { in: { type: 'pop', ms: 300, delay: 160 }, out: { type: 'fade', ms: 200 } } }, { bg: 'rgba(255,255,255,0.12)', color: '#ffffff', size: 28, weight: 700, align: 'center', radius: 6, format: '24h' }),
        L('text', { x: 120, y: 150, w: 1680, h: 80 }, { z: 4, content: 'VOTER TURNOUT — {{stateName}}', anim: { in: { type: 'slide', dir: 'up', ms: 460, delay: 220 }, out: { type: 'fade', ms: 250 } } }, { size: 56, weight: 900, color: '#ffffff', valign: 'center', nowrap: true }),
        L('donut', { x: 220, y: 300, w: 480, h: 480 }, { z: 5, value: '{{turnout}}', anim: { in: { type: 'pop', ms: 480, delay: 340 }, out: { type: 'fade', ms: 250 } } }, { label: 'TURNOUT', sub: 'OF REGISTERED VOTERS', color: '#fbbf24', trackColor: 'rgba(255,255,255,0.14)' }),
        L('rect', { x: 900, y: 330, w: 900, h: 150 }, { z: 5, anim: { in: { type: 'slide', dir: 'right', ms: 440, delay: 460 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,27,54,0.92)', radius: 12 }),
        L('text', { x: 940, y: 350, w: 820, h: 40 }, { z: 6, content: 'BALLOTS COUNTED', anim: { in: { type: 'fade', ms: 360, delay: 540 }, out: { type: 'fade', ms: 250 } } }, { size: 25, weight: 700, color: '#9db8dc', valign: 'center', uppercase: true, letterSpacing: 1 }),
        L('text', { x: 940, y: 396, w: 820, h: 70 }, { z: 6, content: '{{ballots}}', anim: { in: { type: 'pop', ms: 400, delay: 600 }, out: { type: 'fade', ms: 250 } } }, { size: 60, weight: 900, color: '#ffffff', valign: 'center' }),
        L('rect', { x: 900, y: 520, w: 900, h: 150 }, { z: 5, anim: { in: { type: 'slide', dir: 'right', ms: 440, delay: 520 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,27,54,0.92)', radius: 12 }),
        L('text', { x: 940, y: 540, w: 820, h: 40 }, { z: 6, content: 'EARLY VOTE SHARE', anim: { in: { type: 'fade', ms: 360, delay: 600 }, out: { type: 'fade', ms: 250 } } }, { size: 25, weight: 700, color: '#9db8dc', valign: 'center', uppercase: true, letterSpacing: 1 }),
        L('text', { x: 940, y: 586, w: 820, h: 70 }, { z: 6, content: '{{earlyShare}}', anim: { in: { type: 'pop', ms: 400, delay: 660 }, out: { type: 'fade', ms: 250 } } }, { size: 60, weight: 900, color: '#7ea6ff', valign: 'center' }),
        L('rect', { x: 900, y: 710, w: 900, h: 150 }, { z: 5, anim: { in: { type: 'slide', dir: 'right', ms: 440, delay: 580 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,27,54,0.92)', radius: 12 }),
        L('text', { x: 940, y: 730, w: 820, h: 40 }, { z: 6, content: 'MAIL-IN SHARE', anim: { in: { type: 'fade', ms: 360, delay: 660 }, out: { type: 'fade', ms: 250 } } }, { size: 25, weight: 700, color: '#9db8dc', valign: 'center', uppercase: true, letterSpacing: 1 }),
        L('text', { x: 940, y: 776, w: 820, h: 70 }, { z: 6, content: '{{mailShare}}', anim: { in: { type: 'pop', ms: 400, delay: 720 }, out: { type: 'fade', ms: 250 } } }, { size: 60, weight: 900, color: '#ff9d92', valign: 'center' }),
        L('text', { x: 120, y: 1000, w: 1680, h: 40 }, { z: 4, content: 'FIGURES UPDATE AS RACES ARE CALLED · SOURCE: FORGECAST DECISION DESK', anim: { in: { type: 'fade', ms: 400, delay: 800 }, out: { type: 'fade', ms: 250 } } }, { size: 22, weight: 500, color: '#5f7ba6', valign: 'center' }),
      ],
    };
  }
  return [
    { id: 'election-intro-3d', cat: 'Election Night', name: 'Election Night 3D Intro', desc: 'Full-frame opener with extruded 3D title and tilted studio screens. Auto-outs after 8s.', make: electionIntro3d, thumb: ['#070b16', '#1152a3', '#d0342c'] },
    { id: 'election-parliament', cat: 'Election Night', name: 'Parliament Seat Count', desc: 'Westminster-style hemicycle with 338 seat dots, party rows and the majority note.', make: electionParliament, thumb: ['#0a1224', '#d21f2b', '#58a8d6'] },
    { id: 'election-leaders', cat: 'Election Night', name: 'Leaders Studio Wall', desc: 'Red-curtain studio wall with three tilted leader portrait cards and a decision-desk strap.', make: electionLeaders, thumb: ['#1c0507', '#d0342c', '#fbbf24'] },
    { id: 'election-turnout', cat: 'Election Night', name: 'Turnout Gauge', desc: 'Animated turnout donut plus ballots-counted, early and mail-in stat cards.', make: electionTurnout, thumb: ['#0a1224', '#fbbf24', '#2e5fce'] },
  ];
});
