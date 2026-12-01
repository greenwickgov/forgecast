'use strict';

/**
 * ForgeCast Template Library — election overlays A part.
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


  function electionLowerThird(id) {
    return {
      id,
      name: 'Election Live Strap',
      kind: 'lower-third',
      duration: 0,
      fields: [
        { key: 'headline', label: 'Headline', type: 'text', default: 'Pennsylvania too close to call — 1.2M votes left to count' },
        { key: 'meta', label: 'Meta line', type: 'text', default: 'POLLS CLOSE 8:00 PM ET · 19 ELECTORAL VOTES' },
        { key: 'brand', label: 'Brand chip', type: 'text', default: 'ELECTION NIGHT' },
      ],
      layers: [
        L('rect', { x: 60, y: 866, w: 16, h: 84 }, { z: 1, anim: { in: { type: 'slide', dir: 'right', ms: 360 }, out: { type: 'fade', ms: 250 } } }, { bg: '#fbbf24', radius: 8 }),
        L('rect', { x: 60, y: 866, w: 1180, h: 84 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 60 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(255,255,255,0.97)', radius: 8, shadow: true }),
        L('text', { x: 100, y: 866, w: 1120, h: 84 }, { z: 3, content: '{{headline}}', anim: { in: { type: 'slide', dir: 'right', ms: 460, delay: 180 }, out: { type: 'fade', ms: 250 } } }, { size: 38, weight: 800, color: '#0b2340', valign: 'center', nowrap: true }),
        L('rect', { x: 60, y: 958, w: 1180, h: 56 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 260 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,27,54,0.9)', radius: 8 }),
        L('text', { x: 100, y: 958, w: 1120, h: 56 }, { z: 3, content: '{{meta}}', anim: { in: { type: 'fade', ms: 400, delay: 340 }, out: { type: 'fade', ms: 250 } } }, { size: 23, weight: 600, color: '#c9d8ee', valign: 'center', uppercase: true, letterSpacing: 1, nowrap: true }),
        L('text', { x: 1256, y: 866, w: 340, h: 84 }, { z: 4, content: '{{brand}}', anim: { in: { type: 'pop', ms: 320, delay: 400 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d0342c', color: '#ffffff', size: 23, weight: 900, align: 'center', valign: 'center', uppercase: true, letterSpacing: 1.5, radius: 8 }),
        L('clock', { x: 1256, y: 958, w: 220, h: 56 }, { z: 4, anim: { in: { type: 'pop', ms: 320, delay: 480 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1a2340', color: '#ffffff', size: 28, weight: 700, align: 'center', radius: 8, padX: 14, padY: 8, format: '24h' }),
        L('text', { x: 1490, y: 958, w: 106, h: 56 }, { z: 4, content: 'LIVE', anim: { in: { type: 'pop', ms: 320, delay: 560 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d21f2b', color: '#ffffff', size: 23, weight: 900, align: 'center', valign: 'center', radius: 8, letterSpacing: 2 }),
      ],
    };
  }

  function electionCallBanner(id) {
    return {
      id,
      name: 'Race Call Banner',
      kind: 'lower-third',
      duration: 0,
      fields: [
        { key: 'name', label: 'Winner', type: 'text', default: 'MORGAN' },
        { key: 'state', label: 'State', type: 'text', default: 'ARIZONA' },
        { key: 'detail', label: 'Detail line', type: 'text', default: '11 ELECTORAL VOTES · CALLED 11:42 PM ET' },
      ],
      layers: [
        L('shape', { x: 64, y: 838, w: 64, h: 64 }, { z: 1, shape: 'star', anim: { in: { type: 'pop', ms: 340 }, out: { type: 'fade', ms: 250 } } }, { bg: '#fbbf24' }),
        L('text', { x: 144, y: 838, w: 240, h: 64 }, { z: 2, content: 'PROJECTION', anim: { in: { type: 'pop', ms: 340, delay: 80 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d0342c', color: '#ffffff', size: 26, weight: 900, align: 'center', valign: 'center', radius: 8, letterSpacing: 2 }),
        L('rect', { x: 400, y: 830, w: 1160, h: 80 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 140 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,27,54,0.95)', radius: 8, shadow: true }),
        L('text', { x: 436, y: 830, w: 1100, h: 80 }, { z: 3, content: '{{name}} WINS {{state}}', anim: { in: { type: 'slide', dir: 'right', ms: 440, delay: 240 }, out: { type: 'fade', ms: 250 } } }, { size: 40, weight: 900, color: '#ffffff', valign: 'center', nowrap: true }),
        L('rect', { x: 400, y: 918, w: 1160, h: 52 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 280 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(46,95,206,0.35)', radius: 8 }),
        L('text', { x: 436, y: 918, w: 1100, h: 52 }, { z: 3, content: '{{detail}}', anim: { in: { type: 'fade', ms: 400, delay: 380 }, out: { type: 'fade', ms: 250 } } }, { size: 23, weight: 600, color: '#c9d8ee', valign: 'center', uppercase: true, letterSpacing: 1, nowrap: true }),
        L('clock', { x: 1600, y: 830, w: 220, h: 140 }, { z: 2, anim: { in: { type: 'pop', ms: 340, delay: 440 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1a2340', color: '#ffffff', size: 40, weight: 800, align: 'center', radius: 8, format: '24h' }),
      ],
    };
  }

  function electionTicker(id) {
    return {
      id,
      name: 'Election Results Ticker',
      kind: 'ticker',
      duration: 0,
      fields: [
        { key: 'ticker', label: 'Ticker', type: 'textarea', default: 'Arizona: too close to call • Pennsylvania: Morgan leads 51.2% with 79% counted • Georgia: within 0.5% • Wisconsin: Morgan leads by 4,100 votes • North Carolina: Caldwell leads 50.1% • Michigan: 1.1M votes left to count • Nevada: counting resumes 10 AM local' },
      ],
      ticker: {
        height: 88,
        bg: '#f4f6f9',
        textColor: '#0b2340',
        label: 'RACE RESULTS',
        labelBg: '#d21f2b',
        labelColor: '#ffffff',
        size: 40,
        speed: 75,
      },
    };
  }

  function electionExitPoll(id) {
    return {
      id,
      name: 'Exit Poll Panel',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'question', label: 'Question', type: 'text', default: 'WHO DO YOU TRUST ON THE ECONOMY?' },
        { key: 'rows', label: 'Rows (name||pct||color per line)', type: 'textarea', default: 'Kamala Harris||47||#2e5fce\nDonald Trump||49||#d0342c\nNot sure||4||#64748b' },
        { key: 'foot', label: 'Footnote', type: 'text', default: 'NATIONAL EXIT POLL · FIRST WAVE OF 24,590 VOTERS' },
      ],
      layers: [
        L('rect', { x: 1400, y: 150, w: 460, h: 530 }, { z: 1, anim: { in: { type: 'slide', dir: 'right', ms: 420 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(10,18,36,0.92)', radius: 16, shadow: true }),
        L('text', { x: 1424, y: 174, w: 412, h: 56 }, { z: 2, content: 'EXIT POLL', anim: { in: { type: 'pop', ms: 320, delay: 120 }, out: { type: 'fade', ms: 250 } } }, { bg: '#fbbf24', color: '#111827', size: 26, weight: 900, align: 'center', valign: 'center', radius: 10, letterSpacing: 3 }),
        L('text', { x: 1424, y: 246, w: 412, h: 76 }, { z: 2, content: '{{question}}', anim: { in: { type: 'fade', ms: 420, delay: 220 }, out: { type: 'fade', ms: 250 } } }, { size: 27, weight: 800, color: '#ffffff', valign: 'center' }),
        L('results', { x: 1424, y: 336, w: 412, h: 220 }, { z: 2, data: '{{rows}}', anim: { in: { type: 'fade', ms: 420, delay: 320 }, out: { type: 'fade', ms: 250 } } }, { size: 27, nameW: 190, pctW: 72, showVotes: false, trackBg: 'rgba(255,255,255,0.16)', gap: 14 }),
        L('text', { x: 1424, y: 572, w: 412, h: 84 }, { z: 2, content: '{{foot}}', anim: { in: { type: 'fade', ms: 420, delay: 420 }, out: { type: 'fade', ms: 250 } } }, { size: 19, weight: 600, color: '#9db8dc', valign: 'center', uppercase: true, letterSpacing: 1 }),
      ],
    };
  }

  function electionSwing(id) {
    return {
      id,
      name: 'Swing Meter Strap',
      kind: 'lower-third',
      duration: 0,
      fields: [
        { key: 'state', label: 'State', type: 'text', default: 'PENNSYLVANIA' },
        { key: 'pct2020', label: '2020 result (%)', type: 'text', default: '50.0' },
        { key: 'pctNow', label: 'Tonight (%)', type: 'text', default: '53.2' },
        { key: 'label2020', label: 'Bar 1 label', type: 'text', default: '2020 RESULT — DEMOCRATS' },
        { key: 'labelNow', label: 'Bar 2 label', type: 'text', default: 'TONIGHT — DEMOCRATS' },
        { key: 'delta', label: 'Swing delta', type: 'text', default: '+3.2' },
        { key: 'deltaLabel', label: 'Delta caption', type: 'text', default: 'SWING TO DEMOCRATS SINCE 2020' },
      ],
      layers: [
        L('rect', { x: 60, y: 780, w: 16, h: 76 }, { z: 1, anim: { in: { type: 'slide', dir: 'right', ms: 340 }, out: { type: 'fade', ms: 250 } } }, { bg: '#fbbf24', radius: 8 }),
        L('rect', { x: 60, y: 780, w: 1000, h: 76 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 400, delay: 60 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(255,255,255,0.97)', radius: 8, shadow: true }),
        L('text', { x: 100, y: 780, w: 940, h: 76 }, { z: 3, content: '{{state}} — THE SWING', anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 160 }, out: { type: 'fade', ms: 250 } } }, { size: 34, weight: 900, color: '#0b2340', valign: 'center', nowrap: true }),
        L('progress', { x: 60, y: 876, w: 1000, h: 78 }, { z: 2, value: '{{pct2020}}', anim: { in: { type: 'slide', dir: 'right', ms: 400, delay: 240 }, out: { type: 'fade', ms: 250 } } }, { label: '{{label2020}}', labelColor: '#c9d8ee', color: '#ffffff', size: 22, fillBg: '#2e5fce', trackBg: 'rgba(255,255,255,0.16)', barH: 30 }),
        L('progress', { x: 60, y: 962, w: 1000, h: 78 }, { z: 2, value: '{{pctNow}}', anim: { in: { type: 'slide', dir: 'right', ms: 400, delay: 320 }, out: { type: 'fade', ms: 250 } } }, { label: '{{labelNow}}', labelColor: '#fbbf24', color: '#ffffff', size: 22, fillBg: '#fbbf24', trackBg: 'rgba(255,255,255,0.16)', barH: 30 }),
        L('rect', { x: 1090, y: 780, w: 770, h: 260 }, { z: 2, anim: { in: { type: 'pop', ms: 380, delay: 300 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,27,54,0.94)', radius: 16, shadow: true }),
        L('text', { x: 1130, y: 800, w: 690, h: 120 }, { z: 3, content: '{{delta}}', anim: { in: { type: 'pop', ms: 420, delay: 460 }, out: { type: 'fade', ms: 250 } } }, { size: 84, weight: 900, color: '#fbbf24', valign: 'center', extrude: true, extrudeDepth: 8, extrudeColor: 'rgba(251,191,36,0.25)' }),
        L('text', { x: 1130, y: 936, w: 690, h: 60 }, { z: 3, content: '{{deltaLabel}}', anim: { in: { type: 'fade', ms: 420, delay: 560 }, out: { type: 'fade', ms: 250 } } }, { size: 23, weight: 700, color: '#c9d8ee', valign: 'center', uppercase: true, letterSpacing: 1 }),
      ],
    };
  }

  function electionDistrictBug(id) {
    return {
      id,
      name: 'District Result Bug',
      kind: 'full-frame',
      duration: 0,
      fields: [
        { key: 'county', label: 'County / district', type: 'text', default: 'MARICOPA COUNTY · AZ' },
        { key: 'rows', label: 'Rows (name|party|pct|votes|color per line)', type: 'textarea', default: 'Harris|D|51.2|1,243,880|#2e5fce\nTrump|R|47.6|1,156,204|#d0342c' },
        { key: 'foot', label: 'Footnote', type: 'text', default: '76% ESTIMATED IN' },
      ],
      layers: [
        L('rect', { x: 1548, y: 60, w: 320, h: 330 }, { z: 1, anim: { in: { type: 'slide', dir: 'down', ms: 380 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(10,18,36,0.9)', radius: 14, shadow: true }),
        L('text', { x: 1564, y: 76, w: 288, h: 58 }, { z: 2, content: '{{county}}', anim: { in: { type: 'fade', ms: 380, delay: 120 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1c2c50', color: '#ffffff', size: 21, weight: 800, align: 'center', valign: 'center', radius: 10, uppercase: true, letterSpacing: 1 }),
        L('results', { x: 1564, y: 148, w: 288, h: 150 }, { z: 2, data: '{{rows}}', anim: { in: { type: 'fade', ms: 420, delay: 220 }, out: { type: 'fade', ms: 250 } } }, { size: 22, nameW: 96, pctW: 62, votesW: 0, trackBg: 'rgba(255,255,255,0.16)', gap: 10 }),
        L('text', { x: 1564, y: 318, w: 288, h: 52 }, { z: 2, content: '{{foot}}', anim: { in: { type: 'fade', ms: 380, delay: 320 }, out: { type: 'fade', ms: 250 } } }, { size: 20, weight: 800, color: '#fbbf24', valign: 'center', align: 'center', uppercase: true, letterSpacing: 1 }),
      ],
    };
  }

  function electionBallotMeasure(id) {
    return {
      id,
      name: 'Ballot Measure Result',
      kind: 'lower-third',
      duration: 0,
      fields: [
        { key: 'title', label: 'Measure title', type: 'text', default: 'MEASURE 118 — MINIMUM WAGE ADJUSTMENT' },
        { key: 'sub', label: 'Sub line', type: 'text', default: 'STATEWIDE BALLOT MEASURE · 91% OF VOTES COUNTED' },
        { key: 'yesPct', label: 'YES (%)', type: 'text', default: '54.3' },
        { key: 'noPct', label: 'NO (%)', type: 'text', default: '45.7' },
        { key: 'status', label: 'Status', type: 'text', default: 'APPROVED' },
        { key: 'statusSub', label: 'Status note', type: 'text', default: 'CALLED BY THE ASSOCIATED PRESS' },
      ],
      layers: [
        L('rect', { x: 60, y: 800, w: 1240, h: 76 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 400 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(255,255,255,0.97)', radius: 8, shadow: true }),
        L('rect', { x: 60, y: 800, w: 16, h: 76 }, { z: 3, anim: { in: { type: 'slide', dir: 'right', ms: 340 }, out: { type: 'fade', ms: 250 } } }, { bg: '#2e9e5b', radius: 8 }),
        L('text', { x: 100, y: 800, w: 1180, h: 76 }, { z: 3, content: '{{title}}', anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 120 }, out: { type: 'fade', ms: 250 } } }, { size: 32, weight: 900, color: '#0b2340', valign: 'center', nowrap: true }),
        L('text', { x: 60, y: 884, w: 1240, h: 56 }, { z: 2, content: '{{sub}}', anim: { in: { type: 'fade', ms: 400, delay: 220 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,27,54,0.9)', color: '#c9d8ee', size: 21, weight: 600, valign: 'center', uppercase: true, letterSpacing: 1, radius: 8, padX: 40 }),
        L('progress', { x: 60, y: 952, w: 590, h: 72 }, { z: 2, value: '{{yesPct}}', anim: { in: { type: 'slide', dir: 'right', ms: 400, delay: 300 }, out: { type: 'fade', ms: 250 } } }, { label: 'YES', labelColor: '#7ee2a8', color: '#ffffff', size: 22, weight: 800, fillBg: '#2e9e5b', trackBg: 'rgba(255,255,255,0.18)', barH: 28 }),
        L('progress', { x: 670, y: 952, w: 590, h: 72 }, { z: 2, value: '{{noPct}}', anim: { in: { type: 'slide', dir: 'right', ms: 400, delay: 380 }, out: { type: 'fade', ms: 250 } } }, { label: 'NO', labelColor: '#f3b3ad', color: '#ffffff', size: 22, weight: 800, fillBg: '#d0342c', trackBg: 'rgba(255,255,255,0.18)', barH: 28 }),
        L('rect', { x: 1320, y: 800, w: 540, h: 224 }, { z: 2, anim: { in: { type: 'pop', ms: 380, delay: 340 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,27,54,0.94)', radius: 16, shadow: true }),
        L('text', { x: 1360, y: 824, w: 460, h: 110 }, { z: 3, content: '{{status}}', anim: { in: { type: 'pop', ms: 420, delay: 480 }, out: { type: 'fade', ms: 250 } } }, { size: 64, weight: 900, color: '#7ee2a8', valign: 'center', align: 'center', extrude: true, extrudeDepth: 7, extrudeColor: 'rgba(46,158,91,0.3)' }),
        L('text', { x: 1360, y: 946, w: 460, h: 54 }, { z: 3, content: '{{statusSub}}', anim: { in: { type: 'fade', ms: 420, delay: 580 }, out: { type: 'fade', ms: 250 } } }, { size: 20, weight: 600, color: '#9db8dc', valign: 'center', align: 'center', uppercase: true, letterSpacing: 1 }),
      ],
    };
  }

  function electionTooClose(id) {
    return {
      id,
      name: 'Too Close To Call Strap',
      kind: 'lower-third',
      duration: 0,
      fields: [
        { key: 'race', label: 'Race', type: 'text', default: 'GEORGIA SENATE' },
        { key: 'detail', label: 'Detail line', type: 'text', default: '98.4% OF VOTES COUNTED' },
        { key: 'sub', label: 'Sub line', type: 'text', default: 'AN ESTIMATED 41,000 VOTES SEPARATE THE CANDIDATES' },
      ],
      layers: [
        L('text', { x: 60, y: 850, w: 470, h: 84 }, { z: 3, content: 'TOO CLOSE TO CALL', anim: { in: { type: 'pop', ms: 380 }, out: { type: 'fade', ms: 250 } } }, { bg: '#fbbf24', color: '#111827', size: 30, weight: 900, align: 'center', valign: 'center', radius: 10, letterSpacing: 1 }),
        L('rect', { x: 546, y: 850, w: 1014, h: 84 }, { z: 2, anim: { in: { type: 'slide', dir: 'right', ms: 400, delay: 100 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(13,27,54,0.94)', radius: 8, shadow: true }),
        L('text', { x: 582, y: 850, w: 700, h: 84 }, { z: 3, content: '{{race}} — {{detail}}', anim: { in: { type: 'slide', dir: 'right', ms: 420, delay: 200 }, out: { type: 'fade', ms: 250 } } }, { size: 33, weight: 800, color: '#ffffff', valign: 'center', nowrap: true }),
        L('text', { x: 1300, y: 850, w: 240, h: 84 }, { z: 3, content: 'DECISION DESK', anim: { in: { type: 'fade', ms: 400, delay: 300 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(208,52,44,0.9)', color: '#ffffff', size: 20, weight: 900, align: 'center', valign: 'center', radius: 8, uppercase: true, letterSpacing: 1 }),
        L('text', { x: 546, y: 942, w: 1014, h: 56 }, { z: 2, content: '{{sub}}', anim: { in: { type: 'fade', ms: 400, delay: 340 }, out: { type: 'fade', ms: 250 } } }, { bg: 'rgba(46,95,206,0.35)', color: '#c9d8ee', size: 21, weight: 600, valign: 'center', uppercase: true, letterSpacing: 1, radius: 8, padX: 36 }),
        L('clock', { x: 1576, y: 942, w: 190, h: 56 }, { z: 3, anim: { in: { type: 'pop', ms: 320, delay: 420 }, out: { type: 'fade', ms: 250 } } }, { bg: '#1a2340', color: '#ffffff', size: 26, weight: 700, align: 'center', radius: 8, format: '24h' }),
        L('text', { x: 1782, y: 942, w: 106, h: 56 }, { z: 3, content: 'LIVE', anim: { in: { type: 'pop', ms: 320, delay: 480 }, out: { type: 'fade', ms: 250 } } }, { bg: '#d21f2b', color: '#ffffff', size: 22, weight: 900, align: 'center', valign: 'center', radius: 8, letterSpacing: 2 }),
      ],
    };
  }
  return [
    { id: 'election-lower-third', cat: 'Election Overlays', name: 'Election Live Strap', desc: 'Election-branded lower third: headline, meta strip, brand chip, clock and LIVE.', make: electionLowerThird, thumb: ['#0a1224', '#d0342c', '#f4f6f9'] },
    { id: 'election-call-banner', cat: 'Election Overlays', name: 'Race Call Banner', desc: 'Lower-third PROJECTION call — star chip, winner headline and detail line.', make: electionCallBanner, thumb: ['#0d1b36', '#d0342c', '#fbbf24'] },
    { id: 'election-ticker', cat: 'Election Overlays', name: 'Election Results Ticker', desc: 'Scrolling race-by-race results ticker with a red RACE RESULTS label.', make: electionTicker, thumb: ['#f4f6f9', '#d0342c', '#0b2340'] },
    { id: 'election-exit-poll', cat: 'Election Overlays', name: 'Exit Poll Panel', desc: 'Right-hand exit poll panel: question, response bars and first-wave footnote — video shows through on the left.', make: electionExitPoll, thumb: ['#0a1224', '#fbbf24', '#2e5fce'] },
    { id: 'election-swing', cat: 'Election Overlays', name: 'Swing Meter Strap', desc: 'Two-bar swing meter (last election vs tonight) plus a giant extruded swing-delta card.', make: electionSwing, thumb: ['#0d1b36', '#fbbf24', '#2e5fce'] },
    { id: 'election-district-bug', cat: 'Election Overlays', name: 'District Result Bug', desc: 'Compact corner card for county or district results with votes and an estimated-in note.', make: electionDistrictBug, thumb: ['#0a1224', '#1c2c50', '#fbbf24'] },
    { id: 'election-ballot-measure', cat: 'Election Overlays', name: 'Ballot Measure Result', desc: 'Referendum strap with live-patchable YES / NO bars and a green APPROVED status card.', make: electionBallotMeasure, thumb: ['#0d1b36', '#2e9e5b', '#f4f6f9'] },
    { id: 'election-too-close', cat: 'Election Overlays', name: 'Too Close To Call Strap', desc: 'Gold decision-desk strap when a race cannot be called — race, votes left and clock.', make: electionTooClose, thumb: ['#fbbf24', '#0d1b36', '#d0342c'] },
  ];
});
