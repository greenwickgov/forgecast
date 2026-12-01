/**
 * ForgeCast Renderer
 *
 * Renders ForgeCast scene JSON onto a virtual 1920x1080 stage that scales
 * to any window. Two modes:
 *
 *   - On-air overlay: opened at /overlay as an OBS/browser-source page.
 *     Connects to the engine WebSocket and applies take/out/clear commands.
 *     Background is transparent, so the host compositor keys it over video.
 *
 *   - Studio preview: mounted by the designer and driven through the same
 *     take/clear API, and buildScene() for the WYSIWYG editing canvas.
 *
 * Layer model (see docs/scene-format.md):
 *   rect     — a positioned box (backgrounds, bars, chips, frames)
 *   ellipse  — a filled circle / oval
 *   text     — a styled text block with {{field}} placeholders
 *   image    — a fitted image from a URL (may itself be a {{field}})
 *   clock    — a live station clock (24h/12h, optional seconds, optional TZ)
 *   ticker   — a seamless marquee news ticker inside the layer bounds
 *   progress — label + horizontal fill bar (polls, results, meters);
 *              values can be nudged live via the engine's patch API
 *   map      — US-states tile cartogram coloured per party (election nights)
 *   seats    — parliament hemicycle arc, one dot per seat, party legend
 *   evbar    — electoral-votes / seats scale bar with a win-threshold marker
 *   results  — race result rows: name | party | % | votes | color | called
 *   donut    — animated percentage gauge (turnout meters), live-patchable
 *   shape    — vector shapes: triangle, diamond, star, line, arrow, ring, check
 * Every layer supports in/out animations (none/fade/slide/pop) with an
 * optional entrance delay for staggered builds, plus rotation.
 * Any layer can be tilted in 3D (style.rx / style.ry) and text layers can be
 * extruded into broadcast-style 3D titles (style.extrude).
 */
(() => {
  'use strict';

  const STAGE_W = 1920;
  const STAGE_H = 1080;

  const CSS = `
.fc-stage{position:absolute;left:50%;top:50%;width:${STAGE_W}px;height:${STAGE_H}px;transform-origin:center center;overflow:hidden;}
.fc-root{position:absolute;inset:0;}
.fc-layer{position:absolute;box-sizing:border-box;}
.fc-anim{width:100%;height:100%;position:relative;}
.fc-rect{width:100%;height:100%;background:var(--fc-bg,#0f172a);border-radius:var(--fc-radius,0);box-shadow:var(--fc-shadow,none);}
.fc-text{width:100%;height:100%;display:flex;align-items:var(--fc-valign,center);justify-content:var(--fc-halign,flex-start);box-sizing:border-box;font-family:var(--fc-font,'Inter','Segoe UI','Helvetica Neue',Arial,sans-serif);font-size:var(--fc-size,48px);font-weight:var(--fc-weight,700);font-style:var(--fc-fstyle,normal);color:var(--fc-color,#ffffff);line-height:var(--fc-lh,1.2);letter-spacing:var(--fc-ls,0px);text-align:var(--fc-talign,left);text-transform:var(--fc-transform,none);white-space:var(--fc-ws,pre-wrap);background:var(--fc-textbg,transparent);padding:var(--fc-pad,0px);border-radius:var(--fc-radius,0);text-shadow:var(--fc-tshadow,none);overflow:hidden;}
.fc-image{width:100%;height:100%;overflow:hidden;border-radius:var(--fc-radius,0);box-shadow:var(--fc-shadow,none);}
.fc-image img{width:100%;height:100%;object-fit:var(--fc-fit,cover);display:block;}
.fc-ticker{width:100%;height:100%;display:flex;align-items:center;overflow:hidden;background:var(--fc-bg,#f4f6f9);border-radius:var(--fc-radius,0);box-shadow:var(--fc-shadow,none);}
.fc-progress{width:100%;height:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:var(--fc-gap,10px);font-family:'Inter','Segoe UI',Arial,sans-serif;}
.fc-progress-head{display:flex;justify-content:space-between;align-items:baseline;font-size:var(--fc-size,26px);font-weight:var(--fc-weight,700);color:var(--fc-color,#ffffff);letter-spacing:1px;}
.fc-progress-head .fc-progress-label{text-transform:uppercase;}
.fc-progress-track{width:100%;flex:1 1 auto;min-height:0;background:var(--fc-track,rgba(255,255,255,.22));border-radius:var(--fc-radius,8px);overflow:hidden;}
.fc-progress-track.fixed{flex:0 0 auto;height:var(--fc-barh,40px);}
.fc-progress-fill{height:100%;width:var(--fc-val,0%);background:var(--fc-fillbg,#1152a3);border-radius:inherit;transition:width .45s cubic-bezier(.3,.7,.3,1);will-change:width;}
.fc-ticker-label{flex:none;padding:0 26px;font-family:'Inter','Segoe UI',Arial,sans-serif;font-weight:800;letter-spacing:1.5px;white-space:nowrap;}
.fc-marquee{flex:1;overflow:hidden;position:relative;height:100%;}
.fc-marquee-inner{position:absolute;left:0;top:50%;display:flex;will-change:transform;animation:fc-marquee linear infinite;}
.fc-marquee-inner span{white-space:nowrap;padding-right:var(--fc-gap,80px);font-family:'Inter','Segoe UI',Arial,sans-serif;font-weight:var(--fc-weight,600);font-size:var(--fc-size,34px);color:var(--fc-color,#0b2340);}
@keyframes fc-marquee{from{transform:translate(0,-50%)}to{transform:translate(-50%,-50%)}}
@keyframes fc-in-slide{from{transform:translate(var(--fc-dx,0),var(--fc-dy,0));opacity:0}to{transform:translate(0,0);opacity:1}}
@keyframes fc-out-slide{from{transform:translate(0,0);opacity:1}to{transform:translate(var(--fc-dx,0),var(--fc-dy,0));opacity:0}}
@keyframes fc-in-fade{from{opacity:0}to{opacity:1}}
@keyframes fc-out-fade{from{opacity:1}to{opacity:0}}
@keyframes fc-in-pop{from{transform:scale(.82);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes fc-out-pop{from{transform:scale(1);opacity:1}to{transform:scale(.82);opacity:0}}
.fc-a-in-slide{animation:fc-in-slide var(--fc-ms,400ms) cubic-bezier(.22,.9,.32,1) both}
.fc-a-out-slide{animation:fc-out-slide var(--fc-ms,400ms) cubic-bezier(.55,0,.78,.45) both}
.fc-a-in-fade{animation:fc-in-fade var(--fc-ms,400ms) ease-out both}
.fc-a-out-fade{animation:fc-out-fade var(--fc-ms,350ms) ease-in both}
.fc-a-in-pop{animation:fc-in-pop var(--fc-ms,400ms) cubic-bezier(.34,1.4,.44,1) both}
.fc-a-out-pop{animation:fc-out-pop var(--fc-ms,350ms) ease-in both}
/* election widgets ------------------------------------------------------------ */
.fc-map{width:100%;height:100%;position:relative;font-family:'Inter','Segoe UI',Arial,sans-serif;}
.fc-map-tile{position:absolute;display:flex;align-items:center;justify-content:center;font-weight:800;letter-spacing:.5px;color:#fff;user-select:none;}
.fc-map-legend{position:absolute;left:0;right:0;display:flex;align-items:center;justify-content:center;gap:24px;font-weight:700;color:#fff;}
.fc-leg-chip{display:flex;align-items:center;gap:7px;}
.fc-leg-sw{width:14px;height:14px;border-radius:3px;flex:none;}
.fc-seats{width:100%;height:100%;display:flex;flex-direction:column;font-family:'Inter','Segoe UI',Arial,sans-serif;}
.fc-seats-arc{flex:1;min-height:0;position:relative;}
.fc-seats-arc svg{width:100%;height:100%;display:block;}
.fc-seats-legend{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 20px;padding:10px 0 2px;font-weight:700;}
.fc-seats-legend .fc-leg-sw{width:13px;height:13px;border-radius:50%;}
.fc-evbar{width:100%;height:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:8px;font-family:'Inter','Segoe UI',Arial,sans-serif;}
.fc-evbar-ends{display:flex;justify-content:space-between;font-weight:700;opacity:.75;}
.fc-evbar-track{position:relative;background:var(--fc-track,rgba(255,255,255,.14));border-radius:var(--fc-radius,10px);}
.fc-evbar-seg{position:absolute;top:0;bottom:0;border-radius:3px;transition:left .65s cubic-bezier(.3,.7,.3,1),width .65s cubic-bezier(.3,.7,.3,1);will-change:width;}
.fc-evbar-marker{position:absolute;top:-9px;bottom:-9px;width:3px;background:#fff;border-radius:2px;transform:translateX(-50%);}
.fc-evbar-chip{position:absolute;bottom:calc(100% + 7px);left:50%;transform:translateX(-50%);background:#fff;color:#0b1220;font-weight:800;padding:3px 10px;border-radius:6px;white-space:nowrap;}
.fc-evbar-labels{display:flex;flex-wrap:wrap;gap:8px 20px;font-weight:700;color:var(--fc-color,#fff);}
.fc-results{width:100%;height:100%;display:flex;flex-direction:column;font-family:'Inter','Segoe UI',Arial,sans-serif;}
.fc-results-row{display:flex;align-items:center;gap:12px;min-height:0;}
.fc-results-name{flex:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:800;color:#fff;}
.fc-results-party{flex:none;font-weight:800;color:#fff;border-radius:4px;padding:2px 8px;letter-spacing:.5px;text-transform:uppercase;}
.fc-results-barwrap{flex:1;min-width:40px;background:var(--fc-track,rgba(255,255,255,.16));border-radius:5px;overflow:hidden;}
.fc-results-fill{height:100%;width:0;transition:width .7s cubic-bezier(.3,.7,.3,1);border-radius:inherit;will-change:width;}
.fc-results-pct{flex:none;text-align:right;font-weight:900;color:#fff;}
.fc-results-votes{flex:none;text-align:right;font-weight:600;color:#9db8dc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.fc-results-win{flex:none;font-weight:900;color:#22c55e;}
.fc-donut{width:100%;height:100%;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:'Inter','Segoe UI',Arial,sans-serif;}
.fc-donut-box{position:relative;display:flex;align-items:center;justify-content:center;}
.fc-donut-box svg{display:block;}
.fc-donut-center{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;}
.fc-donut-label{font-weight:800;letter-spacing:2px;color:#fff;text-align:center;}
.fc-donut-sub{font-weight:600;color:#9db8dc;text-align:center;letter-spacing:1px;}
.fc-shape{width:100%;height:100%;display:flex;align-items:center;justify-content:center;}
.fc-shape svg{width:100%;height:100%;}
.fc-image.fc-empty-img{display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.07);outline:2px dashed rgba(255,255,255,.28);outline-offset:-8px;}
.fc-image.fc-empty-img::after{content:'IMAGE';font:800 20px 'Inter','Segoe UI',Arial,sans-serif;letter-spacing:3px;color:rgba(255,255,255,.4);}
`;

  let stage = null;
  let host = null;
  let current = null;    // { scene, data, root, layerEls }
  let clearSeq = 0;      // guards late removal against newer takes

  // Live elements (clocks, tickers, auto-fit texts) registered per rendered root.
  const liveClocks = new Set();
  const liveTickers = new Set();
  const fitTexts = new Set();
  let clockTimer = null;

  /** Shrink text until it fits its box — broadcast auto-fit, like real CGs. */
  function fitText(el) {
    if (!el.isConnected) { fitTexts.delete(el); return; }
    let size = parseFloat(el.style.getPropertyValue('--fc-size')) || 48;
    let guard = 40;
    while (
      guard-- > 0 && size > 14 &&
      (el.scrollWidth > el.clientWidth + 0.5 || el.scrollHeight > el.clientHeight + 0.5)
    ) {
      size -= 1;
      el.style.setProperty('--fc-size', size + 'px');
    }
  }

  // ------------------------------------------------------------------ mount

  function mount(container) {
    if (!document.getElementById('forgecast-styles')) {
      const style = document.createElement('style');
      style.id = 'forgecast-styles';
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    host = container || document.body;
    if (getComputedStyle(host).position === 'static') {
      host.style.position = host === document.body ? 'fixed' : 'relative';
    }
    host.style.left = '0';
    host.style.top = '0';
    host.style.width = '100%';
    host.style.height = '100%';
    host.style.overflow = 'hidden';
    stage = document.createElement('div');
    stage.className = 'fc-stage';
    host.appendChild(stage);
    fit();
    window.addEventListener('resize', fit);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => measureAllTickers());
    }
    return stage;
  }

  function fit() {
    if (!stage || !host) return;
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    const scale = Math.min(w / STAGE_W, h / STAGE_H) || 1;
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  }

  // ----------------------------------------------------------------- helpers

  function px(v, d) {
    const n = Number(v);
    return (Number.isFinite(n) ? n : d) + 'px';
  }

  function resolve(str, data) {
    if (typeof str !== 'string') return '';
    return str.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (m, key) => {
      const v = data ? data[key] : undefined;
      return v === undefined || v === null ? '' : String(v);
    });
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function clampPct(n) {
    const v = Number(n);
    return Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 0;
  }

  // ------------------------------------------------------------ election core

  // Stylized 11x8 cartogram grid (col,row) for the 50 states + DC.
  const US_TILES = {
    AK: [1, 1], ME: [11, 1],
    WA: [2, 2], VT: [10, 2], NH: [11, 2],
    ID: [2, 3], MT: [3, 3], ND: [4, 3], MN: [5, 3], WI: [6, 3], MI: [7, 3], NY: [8, 3], MA: [9, 3], RI: [10, 3],
    OR: [1, 4], NV: [2, 4], WY: [3, 4], SD: [4, 4], IA: [5, 4], IL: [6, 4], IN: [7, 4], OH: [8, 4], PA: [9, 4], NJ: [10, 4], CT: [11, 4],
    CA: [1, 5], UT: [2, 5], CO: [3, 5], NE: [4, 5], MO: [5, 5], KY: [6, 5], WV: [7, 5], VA: [8, 5], MD: [9, 5], DE: [10, 5],
    AZ: [2, 6], NM: [3, 6], KS: [4, 6], AR: [5, 6], TN: [6, 6], NC: [7, 6], SC: [8, 6], DC: [9, 6],
    OK: [4, 7], LA: [5, 7], MS: [6, 7], AL: [7, 7], GA: [8, 7],
    HI: [1, 8], TX: [4, 8], FL: [8, 8],
  };

  // 5-point star polygon points (computed once so the math stays honest).
  const STAR_POINTS = (() => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const ang = ((-90 + i * 36) * Math.PI) / 180;
      const r = i % 2 === 0 ? 48 : 19;
      pts.push(`${(50 + r * Math.cos(ang)).toFixed(2)},${(50 + r * Math.sin(ang)).toFixed(2)}`);
    }
    return pts.join(' ');
  })();

  /** "AZ:R;CA:D;ga:r;PA:T" -> { AZ:{party,called}, ... } (upper = called). */
  function parseMapData(raw) {
    const out = {};
    String(raw || '').split(/[;,\n]+/).forEach((part) => {
      const t = part.trim();
      if (!t) return;
      const segs = t.split(':');
      if (segs.length < 2) return;
      const ab = segs[0].trim().toUpperCase();
      if (!/^[A-Z]{2}$/.test(ab)) return;
      const p = segs[1].trim();
      out[ab] = { party: (p || 'T').toUpperCase(), called: p !== 'T' && p === p.toUpperCase() };
    });
    return out;
  }

  /** "LIB:160:#d21f2b;CON:119:#1b3a70" -> [{name,seats,color}] (also evbar). */
  function parseSeatData(raw) {
    return String(raw || '')
      .split(/[;\n]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => {
        const segs = t.split(':');
        return {
          name: (segs[0] || '').trim(),
          seats: Math.max(0, Math.round(Number(segs[1]) || 0)),
          color: (segs[2] || '').trim() || '#9aa5b1',
        };
      })
      .filter((p) => p.seats > 0 && p.name);
  }

  /** "Name|Party|pct|votes|color|called" lines -> row objects. */
  function parseResultsData(raw) {
    return String(raw || '')
      .split(/\r?\n/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => {
        const [name, party, pct, votes, color, win] = t.split('|');
        return {
          name: (name || '').trim(),
          party: (party || '').trim(),
          pct: (pct || '').trim(),
          votes: (votes || '').trim(),
          color: (color || '').trim() || '#1152a3',
          win: ['1', 'true', 'yes', 'w', 'won'].includes(String(win || '').trim().toLowerCase()),
        };
      })
      .filter((r) => r.name);
  }

  function mapPartyColor(p, s) {
    if (p === 'D') return s.demColor || '#2e5fce';
    if (p === 'R') return s.repColor || '#d0342c';
    if (p === 'I') return s.indColor || '#e8b32c';
    if (p === 'L') return s.libColor || '#e8b32c';
    if (p === 'G') return s.grnColor || '#2e9e5b';
    return s.tossColor || '#25314d';
  }

  function legendChip(color, text, swClass) {
    const chip = document.createElement('span');
    chip.className = 'fc-leg-chip';
    const sw = document.createElement('span');
    sw.className = 'fc-leg-sw' + (swClass ? ' ' + swClass : '');
    sw.style.background = color;
    chip.appendChild(sw);
    const lab = document.createElement('span');
    lab.textContent = text;
    chip.appendChild(lab);
    return chip;
  }

  function clockText(opts) {
    const now = new Date();
    let d = now;
    const tz = Number(opts.tz);
    if (opts.tz !== undefined && opts.tz !== '' && Number.isFinite(tz)) {
      d = new Date(now.getTime() + (now.getTimezoneOffset() + tz) * 60000);
    }
    let h = d.getHours();
    let suffix = '';
    if (opts.format === '12h') {
      suffix = h >= 12 ? ' PM' : ' AM';
      h = h % 12 || 12;
    }
    let s = `${pad2(h)}:${pad2(d.getMinutes())}`;
    if (opts.seconds) s += ':' + pad2(d.getSeconds());
    return s + suffix;
  }

  function tickClocks() {
    for (const c of liveClocks) {
      if (!c.el.isConnected) { liveClocks.delete(c); continue; }
      c.el.textContent = clockText(c);
    }
  }

  function ensureClockTimer() {
    if (!clockTimer) clockTimer = setInterval(tickClocks, 1000);
  }

  // ------------------------------------------------------------- ticker core

  /** Re-measure marquees and re-fit texts (after fonts load / root swaps). */
  function measureAllTickers() {
    for (const t of liveTickers) {
      if (!t.inner.isConnected) { liveTickers.delete(t); continue; }
      measureTicker(t);
    }
    for (const el of fitTexts) fitText(el);
  }

  function measureTicker(t) {
    const span = t.inner && t.inner.firstElementChild;
    if (!span) return;
    const w = span.offsetWidth || (t.text.length * t.size * 0.55);
    const dist = Math.max(w, 200);
    // px per second speed -> duration for one copy + gap
    t.inner.style.animationDuration = (dist / Math.max(20, t.speed)) + 's';
  }

  function buildMarquee(text, style, data) {
    const inner = document.createElement('div');
    inner.className = 'fc-marquee-inner';
    const t = {
      inner,
      text: resolve(text, data),
      speed: Number(style.speed) || 70,
      size: Number(style.size) || 34,
    };
    for (let i = 0; i < 2; i++) {
      const span = document.createElement('span');
      span.textContent = t.text;
      inner.appendChild(span);
    }
    liveTickers.add(t);
    inner.__t = t; // lets live patches re-text the marquee
    // measure once it is in the DOM
    requestAnimationFrame(() => measureTicker(t));
    return { inner, t };
  }

  // ------------------------------------------------------ election widgets

  function buildMap(layer, data) {
    const g = layer.geometry || {};
    const s = layer.style || {};
    const el = document.createElement('div');
    el.className = 'fc-map';
    const entries = parseMapData(resolve(layer.data || '', data));
    const focus = String(resolve(layer.focus || '', data) || '')
      .toUpperCase().split(/[^A-Z]+/).filter(Boolean);
    const COLS = 11;
    const ROWS = 8;
    const gap = Math.max(2, Number(s.tileGap) || 10);
    const legendH = s.legend === false ? 0 : Math.max(30, Math.round((g.h || 400) * 0.13));
    const tile = Math.max(12, Math.floor(Math.min(
      ((g.w || 800) - gap * (COLS - 1)) / COLS,
      ((g.h || 400) - legendH - gap * (ROWS - 1)) / ROWS,
    )));
    const gridW = COLS * tile + gap * (COLS - 1);
    const gridH = ROWS * tile + gap * (ROWS - 1);
    const ox = Math.round(((g.w || 800) - gridW) / 2);
    const oy = Math.round(((g.h || 400) - gridH - legendH) / 2);
    Object.keys(US_TILES).forEach((ab) => {
      const [col, row] = US_TILES[ab];
      const entry = entries[ab];
      const party = entry ? entry.party : '';
      const color = party ? mapPartyColor(party, s) : (s.tossColor || '#25314d');
      const tileEl = document.createElement('div');
      tileEl.className = 'fc-map-tile';
      tileEl.style.left = ox + (col - 1) * (tile + gap) + 'px';
      tileEl.style.top = oy + (row - 1) * (tile + gap) + 'px';
      tileEl.style.width = tile + 'px';
      tileEl.style.height = tile + 'px';
      tileEl.style.background = color;
      tileEl.style.borderRadius = px(s.radius, 3);
      tileEl.style.opacity = entry ? (entry.called ? '1' : '0.45') : '0.55';
      tileEl.style.fontSize = Math.round(tile * 0.34) + 'px';
      tileEl.style.textShadow = '0 1px 2px rgba(0,0,0,.45)';
      if (focus.includes(ab)) {
        tileEl.style.boxShadow = '0 0 0 3px #ffffff, 0 0 18px rgba(255,255,255,0.55)';
      }
      const lab = document.createElement('span');
      lab.textContent = ab;
      tileEl.appendChild(lab);
      el.appendChild(tileEl);
    });
    if (s.legend !== false) {
      const legend = document.createElement('div');
      legend.className = 'fc-map-legend';
      legend.style.bottom = Math.max(2, Math.round(legendH * 0.18)) + 'px';
      legend.style.fontSize = px(s.legendSize, 22);
      legend.appendChild(legendChip(mapPartyColor('D', s), 'DEM'));
      legend.appendChild(legendChip(mapPartyColor('R', s), 'REP'));
      legend.appendChild(legendChip(mapPartyColor('T', s), 'TOSS-UP'));
      el.appendChild(legend);
    }
    return el;
  }

  function buildSeats(layer, data) {
    const g = layer.geometry || {};
    const s = layer.style || {};
    const el = document.createElement('div');
    el.className = 'fc-seats';
    const parties = parseSeatData(resolve(layer.data || '', data));
    const total = parties.reduce((a, p) => a + p.seats, 0);
    const legend = s.legend !== false;
    const legendH = legend ? Math.max(34, Math.round((g.h || 400) * 0.14)) : 0;
    const arc = document.createElement('div');
    arc.className = 'fc-seats-arc';
    arc.style.color = s.legendColor || '#ffffff';
    el.appendChild(arc);
    const arcH = Math.max(60, (g.h || 400) - legendH);
    if (total > 0) {
      const rows = Math.max(1, Math.round(Number(s.rows) || 6));
      const pad = 6;
      const R1 = Math.min((g.w || 800) / 2, arcH) - pad;
      const R0 = R1 * 0.42;
      const cx = (g.w || 800) / 2;
      const cy = arcH - 2;
      const radii = [];
      for (let r = 0; r < rows; r++) radii.push(rows === 1 ? R1 : R0 + ((R1 - R0) * r) / (rows - 1));
      const sumR = radii.reduce((a, b) => a + b, 0);
      const counts = radii.map((R) => Math.max(1, Math.round((total * R) / sumR)));
      // fix-up so the rings sum exactly to the seat total
      const big = counts.reduce((b, c, i) => (c > counts[b] ? i : b), 0);
      const diff = total - counts.reduce((a, b) => a + b, 0);
      counts[big] = Math.max(1, counts[big] + diff);
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', `0 0 ${g.w || 800} ${arcH}`);
      svg.setAttribute('width', g.w || 800);
      svg.setAttribute('height', arcH);
      let k = 0;
      const rowGap = rows > 1 ? (R1 - R0) / (rows - 1) : R1 * 0.1;
      for (let r = rows - 1; r >= 0; r--) {
        const Rr = radii[r];
        const n = counts[r];
        for (let i = 0; i < n; i++) {
          // find the party owning this global seat index (contiguous blocks)
          let acc = 0;
          let owner = parties[parties.length - 1];
          for (const p of parties) { acc += p.seats; if (k < acc) { owner = p; break; } }
          const angle = Math.PI - (Math.PI * (i + 0.5)) / n;
          const x = cx + Rr * Math.cos(angle);
          const y = cy - Rr * Math.sin(angle);
          const dr = Math.max(2, Math.min(rowGap * 0.42, ((Math.PI * Rr) / n) * 0.42));
          const dot = document.createElementNS(NS, 'circle');
          dot.setAttribute('cx', x.toFixed(1));
          dot.setAttribute('cy', y.toFixed(1));
          dot.setAttribute('r', dr.toFixed(1));
          dot.setAttribute('fill', owner ? owner.color : '#9aa5b1');
          dot.setAttribute('stroke', 'rgba(0,0,0,0.35)');
          dot.setAttribute('stroke-width', '1');
          svg.appendChild(dot);
          k += 1;
        }
      }
      arc.appendChild(svg);
      if (s.centerLabel) {
        const cl = document.createElement('div');
        cl.textContent = resolve(s.centerLabel, data);
        cl.style.cssText = 'position:absolute;font-weight:900;text-align:center;transform:translate(-50%,-50%);white-space:nowrap;color:' + (s.centerColor || '#fff') + ';';
        cl.style.left = cx + 'px';
        cl.style.top = (cy - (R0 + R1) / 2) + 'px';
        cl.style.fontSize = px(s.centerSize, 30);
        arc.appendChild(cl);
      }
    }
    if (legend) {
      const leg = document.createElement('div');
      leg.className = 'fc-seats-legend';
      leg.style.fontSize = px(s.legendSize, 24);
      parties.forEach((p) => leg.appendChild(legendChip(p.color, `${p.name} ${p.seats}`)));
      if (s.showMajority && total > 0) {
        leg.appendChild(legendChip('#64748b', `MAJORITY ${Math.floor(total / 2) + 1}`));
      }
      el.appendChild(leg);
    }
    return el;
  }

  function buildEvbar(layer, data) {
    const g = layer.geometry || {};
    const s = layer.style || {};
    const el = document.createElement('div');
    el.className = 'fc-evbar';
    el.style.setProperty('--fc-track', s.trackBg || '#22314f');
    el.style.setProperty('--fc-radius', px(s.radius, 10));
    el.style.setProperty('--fc-color', s.textColor || '#ffffff');
    const parties = parseSeatData(resolve(layer.data || '', data));
    const total = Math.max(1, Number(resolve(String(layer.total !== undefined ? layer.total : 538), data)) || 538);
    const target = Math.max(0, Math.min(total, Number(resolve(String(layer.target !== undefined ? layer.target : 270), data)) || 270));
    const segs = [];
    if (s.showEnds !== false) {
      const ends = document.createElement('div');
      ends.className = 'fc-evbar-ends';
      ends.style.fontSize = px(s.labelSize, 24);
      const l = document.createElement('span'); l.textContent = '0';
      const r = document.createElement('span'); r.textContent = String(total);
      ends.appendChild(l); ends.appendChild(r);
      el.appendChild(ends);
    }
    const track = document.createElement('div');
    track.className = 'fc-evbar-track';
    track.style.height = px(s.barH, 46);
    let acc = 0;
    parties.forEach((p) => {
      const seg = document.createElement('div');
      seg.className = 'fc-evbar-seg';
      seg.style.background = p.color;
      seg.style.left = ((acc / total) * 100).toFixed(2) + '%';
      seg.style.width = '0%';
      seg.__w = Math.max(0.4, (p.seats / total) * 100).toFixed(2) + '%';
      track.appendChild(seg);
      segs.push(seg);
      acc += p.seats;
    });
    if (s.showMarker !== false) {
      const marker = document.createElement('div');
      marker.className = 'fc-evbar-marker';
      marker.style.left = ((target / total) * 100).toFixed(2) + '%';
      marker.style.background = s.markerColor || '#ffffff';
      const label = resolve(layer.targetLabel || s.targetLabel || '', data);
      if (label) {
        const chip = document.createElement('div');
        chip.className = 'fc-evbar-chip';
        chip.textContent = label;
        chip.style.fontSize = px(s.labelSize, 24);
        marker.appendChild(chip);
      }
      track.appendChild(marker);
    }
    el.appendChild(track);
    const labels = document.createElement('div');
    labels.className = 'fc-evbar-labels';
    labels.style.fontSize = px(s.labelSize, 24);
    parties.forEach((p) => labels.appendChild(legendChip(p.color, `${p.name} ${p.seats}`)));
    el.appendChild(labels);
    el.__segs = segs;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => segs.forEach((seg) => { seg.style.width = seg.__w; }));
    });
    return el;
  }

  function buildResults(layer, data) {
    const g = layer.geometry || {};
    const s = layer.style || {};
    const el = document.createElement('div');
    el.className = 'fc-results';
    const rows = parseResultsData(resolve(layer.data || '', data));
    const n = Math.max(1, rows.length);
    const gap = Math.max(4, Number(s.gap) || 12);
    const rowH = Math.max(28, ((g.h || 300) - gap * (n - 1)) / n);
    const size = Number(s.size) || 30;
    const fills = [];
    rows.forEach((r) => {
      const row = document.createElement('div');
      row.className = 'fc-results-row';
      row.style.height = Math.round(rowH) + 'px';
      row.style.marginBottom = gap + 'px';
      const name = document.createElement('span');
      name.className = 'fc-results-name';
      name.style.width = px(s.nameW, 200);
      name.style.fontSize = size + 'px';
      if (s.nameColor) name.style.color = s.nameColor;
      name.textContent = r.name;
      row.appendChild(name);
      if (r.party && r.party !== '\u2014' && r.party !== '-') {
        const chip = document.createElement('span');
        chip.className = 'fc-results-party';
        chip.style.background = r.color;
        chip.style.fontSize = Math.round(size * 0.58) + 'px';
        chip.textContent = r.party;
        row.appendChild(chip);
      }
      const wrap = document.createElement('div');
      wrap.className = 'fc-results-barwrap';
      wrap.style.setProperty('--fc-track', s.trackBg || 'rgba(255,255,255,0.16)');
      wrap.style.height = Math.round(Math.min(rowH * 0.45, 34)) + 'px';
      const fill = document.createElement('div');
      fill.className = 'fc-results-fill';
      fill.style.background = r.color;
      wrap.appendChild(fill);
      row.appendChild(wrap);
      fills.push({ fill, pct: clampPct(parseFloat(r.pct)) });
      if (s.showPct !== false) {
        const pct = document.createElement('span');
        pct.className = 'fc-results-pct';
        pct.style.width = px(s.pctW, 96);
        pct.style.fontSize = size + 'px';
        if (s.pctColor) pct.style.color = s.pctColor;
        const raw = String(r.pct || '').trim();
        pct.textContent = raw.endsWith('%') ? raw : (raw ? raw + '%' : '');
        row.appendChild(pct);
      }
      if (s.showVotes !== false && r.votes) {
        const votes = document.createElement('span');
        votes.className = 'fc-results-votes';
        votes.style.width = px(s.votesW, 130);
        votes.style.fontSize = Math.round(size * 0.72) + 'px';
        if (s.votesColor) votes.style.color = s.votesColor;
        votes.textContent = r.votes + (s.votesSuffix || '');
        row.appendChild(votes);
      }
      if (r.win) {
        const win = document.createElement('span');
        win.className = 'fc-results-win';
        win.style.fontSize = size + 'px';
        if (s.winColor) win.style.color = s.winColor;
        win.textContent = '\u2713';
        row.appendChild(win);
      }
      el.appendChild(row);
    });
    el.__fills = fills;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => fills.forEach((f) => { f.fill.style.width = f.pct + '%'; }));
    });
    return el;
  }

  function buildDonut(layer, data) {
    const g = layer.geometry || {};
    const s = layer.style || {};
    const el = document.createElement('div');
    el.className = 'fc-donut';
    const v = clampPct(typeof layer.value === 'string' ? resolve(layer.value, data) : Number(layer.value));
    const labelH = s.label ? Math.round(Number(s.labelSize) || 24) + 14 : 0;
    const side = Math.max(60, Math.min(g.w || 300, (g.h || 300) - labelH));
    if (s.label) {
      const lab = document.createElement('div');
      lab.className = 'fc-donut-label';
      lab.style.fontSize = px(s.labelSize, 24);
      lab.style.marginBottom = '10px';
      lab.textContent = resolve(s.label, data);
      el.appendChild(lab);
    }
    const box = document.createElement('div');
    box.className = 'fc-donut-box';
    box.style.width = side + 'px';
    box.style.height = side + 'px';
    const thickness = Math.max(8, Number(s.thickness) || Math.round(side * 0.1));
    const r = (side - thickness) / 2 - 2;
    const c = 2 * Math.PI * r;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', side);
    svg.setAttribute('height', side);
    svg.setAttribute('viewBox', `0 0 ${side} ${side}`);
    const track = document.createElementNS(NS, 'circle');
    track.setAttribute('cx', side / 2); track.setAttribute('cy', side / 2); track.setAttribute('r', r);
    track.setAttribute('fill', 'none');
    track.setAttribute('stroke', s.trackColor || 'rgba(255,255,255,0.14)');
    track.setAttribute('stroke-width', thickness);
    svg.appendChild(track);
    const arcEl = document.createElementNS(NS, 'circle');
    arcEl.setAttribute('cx', side / 2); arcEl.setAttribute('cy', side / 2); arcEl.setAttribute('r', r);
    arcEl.setAttribute('fill', 'none');
    arcEl.setAttribute('stroke', s.color || '#fbbf24');
    arcEl.setAttribute('stroke-width', thickness);
    arcEl.setAttribute('stroke-linecap', 'round');
    arcEl.setAttribute('stroke-dasharray', c.toFixed(1) + ' ' + c.toFixed(1));
    arcEl.setAttribute('stroke-dashoffset', c.toFixed(1));
    arcEl.setAttribute('transform', `rotate(-90 ${side / 2} ${side / 2})`);
    arcEl.style.transition = 'stroke-dashoffset .9s cubic-bezier(.3,.7,.3,1)';
    svg.appendChild(arcEl);
    box.appendChild(svg);
    const center = document.createElement('div');
    center.className = 'fc-donut-center';
    const pct = document.createElement('div');
    pct.textContent = Math.round(v) + '%';
    pct.style.fontSize = px(s.centerSize, Math.round(side * 0.22));
    pct.style.fontWeight = '900';
    pct.style.color = s.centerColor || '#ffffff';
    pct.style.lineHeight = '1.05';
    center.appendChild(pct);
    if (s.sub) {
      const sub = document.createElement('div');
      sub.className = 'fc-donut-sub';
      sub.style.fontSize = px(s.subSize, Math.round(side * 0.075));
      sub.textContent = resolve(s.sub, data);
      center.appendChild(sub);
    }
    box.appendChild(center);
    el.appendChild(box);
    el.__donut = { circle: arcEl, pctEl: pct, c };
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (el.isConnected) arcEl.setAttribute('stroke-dashoffset', (c * (1 - v / 100)).toFixed(1));
      });
    });
    return el;
  }

  const SHAPE_KINDS = ['triangle', 'diamond', 'star', 'line', 'arrow', 'ring', 'check'];

  function buildShape(layer) {
    const s = layer.style || {};
    const kind = SHAPE_KINDS.includes(layer.shape) ? layer.shape : 'star';
    const el = document.createElement('div');
    el.className = 'fc-shape';
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    const fill = s.bg || '#fbbf24';
    const strokeW = Math.max(2, Number(s.strokeWidth) || 12);
    let node;
    if (kind === 'line') {
      node = document.createElementNS(NS, 'line');
      node.setAttribute('x1', '4'); node.setAttribute('y1', '50');
      node.setAttribute('x2', '96'); node.setAttribute('y2', '50');
      node.setAttribute('stroke', fill);
      node.setAttribute('stroke-width', strokeW);
      node.setAttribute('stroke-linecap', 'round');
    } else if (kind === 'ring') {
      node = document.createElementNS(NS, 'circle');
      node.setAttribute('cx', '50'); node.setAttribute('cy', '50'); node.setAttribute('r', '40');
      node.setAttribute('fill', 'none');
      node.setAttribute('stroke', fill);
      node.setAttribute('stroke-width', strokeW);
    } else if (kind === 'check') {
      node = document.createElementNS(NS, 'path');
      node.setAttribute('d', 'M18 54 L42 78 L84 26');
      node.setAttribute('fill', 'none');
      node.setAttribute('stroke', fill);
      node.setAttribute('stroke-width', strokeW);
      node.setAttribute('stroke-linecap', 'round');
      node.setAttribute('stroke-linejoin', 'round');
    } else {
      node = document.createElementNS(NS, 'polygon');
      const points = kind === 'triangle' ? '50,4 96,92 4,92'
        : kind === 'diamond' ? '50,2 98,50 50,98 2,50'
        : kind === 'arrow' ? '6,36 56,36 56,16 94,50 56,84 56,64 6,64'
        : STAR_POINTS;
      node.setAttribute('points', points);
      node.setAttribute('fill', fill);
    }
    svg.appendChild(node);
    el.appendChild(svg);
    return el;
  }

  // ------------------------------------------------------------------ layers

  function buildLayer(layer, data) {
    const el = document.createElement('div');
    el.className = 'fc-layer';
    el.__anim = layer.anim || null;
    const g = layer.geometry || {};
    el.style.left = px(g.x, 0);
    el.style.top = px(g.y, 0);
    el.style.width = px(g.w, 400);
    el.style.height = px(g.h, 80);
    el.style.zIndex = String(layer.z || 1);
    if (layer.rotation) el.style.transform = `rotate(${Number(layer.rotation)}deg)`;
    if (layer.style && layer.style.opacity !== undefined) {
      el.style.opacity = String(layer.style.opacity);
    }
    // Generic 3D tilt (broadcast studio-screen look) on any layer.
    const st = layer.style || {};
    const tilt = [];
    if (st.rx) tilt.push(`rotateX(${Number(st.rx)}deg)`);
    if (st.ry) tilt.push(`rotateY(${Number(st.ry)}deg)`);
    if (tilt.length) {
      el.style.transform = `${el.style.transform ? el.style.transform + ' ' : ''}perspective(1200px) ${tilt.join(' ')}`;
    }

    const inner = document.createElement('div');
    inner.className = 'fc-anim';
    el.appendChild(inner);

    const s = layer.style || {};
    if (layer.type === 'rect') {
      inner.classList.add('fc-rect');
      if (s.bg) inner.style.setProperty('--fc-bg', s.bg);
      inner.style.setProperty('--fc-radius', px(s.radius, 0));
      if (s.shadow) inner.style.setProperty('--fc-shadow', '0 6px 24px rgba(0,0,0,.35)');
    } else if (layer.type === 'ellipse') {
      inner.classList.add('fc-rect');
      if (s.bg) inner.style.setProperty('--fc-bg', s.bg);
      inner.style.setProperty('--fc-radius', '50%');
      if (s.shadow) inner.style.setProperty('--fc-shadow', '0 6px 24px rgba(0,0,0,.35)');
    } else if (layer.type === 'text') {
      inner.classList.add('fc-text');
      applyTextVars(inner, s);
      inner.textContent = resolve(layer.content || '', data);
      el.__txt = inner; // live text patches
      if (s.fitText !== false) {
        fitTexts.add(inner);
        requestAnimationFrame(() => fitText(inner));
      }
    } else if (layer.type === 'progress') {
      const rawVal = layer.value !== undefined ? layer.value : s.value;
      const target = clampPct(typeof rawVal === 'string' ? resolve(rawVal, data) : Number(rawVal));
      inner.classList.add('fc-progress');
      inner.style.setProperty('--fc-size', px(s.size, 26));
      inner.style.setProperty('--fc-weight', String(s.weight || 700));
      inner.style.setProperty('--fc-color', s.color || '#ffffff');
      inner.style.setProperty('--fc-track', s.trackBg || 'rgba(255,255,255,0.22)');
      inner.style.setProperty('--fc-fillbg', s.fillBg || '#1152a3');
      inner.style.setProperty('--fc-radius', px(s.radius, 8));
      inner.style.setProperty('--fc-gap', px(s.gap, 10));
      if (s.label || s.showPercent !== false) {
        const head = document.createElement('div');
        head.className = 'fc-progress-head';
        if (s.label) {
          const lab = document.createElement('span');
          lab.className = 'fc-progress-label';
          lab.style.color = s.labelColor || s.color || '#ffffff';
          lab.textContent = resolve(s.label, data);
          head.appendChild(lab);
        }
        if (s.showPercent !== false) {
          const pct = document.createElement('span');
          pct.className = 'fc-progress-pct';
          head.appendChild(pct);
          el.__pct = pct;
        }
        inner.appendChild(head);
      }
      const track = document.createElement('div');
      track.className = 'fc-progress-track' + (s.barH !== undefined && s.barH !== '' ? ' fixed' : '');
      if (s.barH !== undefined && s.barH !== '') {
        inner.style.setProperty('--fc-barh', px(s.barH, 40));
      }
      const fill = document.createElement('div');
      fill.className = 'fc-progress-fill';
      fill.style.setProperty('--fc-val', '0%');
      track.appendChild(fill);
      inner.appendChild(track);
      el.__fill = fill;
      // animate the fill after the layer lands on stage
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (el.isConnected && el.__fill) {
            el.__fill.style.setProperty('--fc-val', target + '%');
          }
        });
      });
      if (el.__pct) el.__pct.textContent = Math.round(target) + '%';
    } else if (layer.type === 'map') {
      inner.appendChild(buildMap(layer, data));
    } else if (layer.type === 'seats') {
      inner.appendChild(buildSeats(layer, data));
    } else if (layer.type === 'evbar') {
      inner.appendChild(buildEvbar(layer, data));
    } else if (layer.type === 'results') {
      inner.appendChild(buildResults(layer, data));
    } else if (layer.type === 'donut') {
      inner.appendChild(buildDonut(layer, data));
    } else if (layer.type === 'shape') {
      inner.appendChild(buildShape(layer));
    } else if (layer.type === 'image') {
      inner.classList.add('fc-image');
      if (s.fit) inner.style.setProperty('--fc-fit', s.fit);
      inner.style.setProperty('--fc-radius', px(s.radius, 0));
      if (s.shadow) inner.style.setProperty('--fc-shadow', '0 6px 24px rgba(0,0,0,.35)');
      const img = document.createElement('img');
      const srcResolved = resolve(layer.src || s.src || '', data);
      if (srcResolved) {
        img.src = srcResolved;
        inner.appendChild(img); // image fills the animated inner box
      } else {
        inner.classList.add('fc-empty-img'); // friendly placeholder, never a broken icon
      }
    } else if (layer.type === 'clock') {
      inner.classList.add('fc-text');
      applyTextVars(inner, s);
      if (!s.align) inner.style.setProperty('--fc-halign', 'center');
      const c = {
        el: document.createElement('span'),
        format: s.format || '24h',
        seconds: !!s.seconds,
        tz: s.tz,
      };
      inner.appendChild(c.el);
      c.el.textContent = clockText(c);
      liveClocks.add(c);
      ensureClockTimer();
    } else if (layer.type === 'ticker') {
      inner.classList.add('fc-ticker');
      if (s.bg) inner.style.setProperty('--fc-bg', s.bg);
      inner.style.setProperty('--fc-radius', px(s.radius, 0));
      if (s.shadow) inner.style.setProperty('--fc-shadow', '0 6px 24px rgba(0,0,0,.35)');
      if (s.label) {
        const label = document.createElement('div');
        label.className = 'fc-ticker-label';
        label.style.color = s.labelColor || '#ffffff';
        label.style.background = s.labelBg || '#d21f2b';
        label.style.fontSize = px(s.labelSize || Math.round((g.h || 80) * 0.44), 34);
        label.style.borderRadius = px(s.radius, 0);
        label.textContent = resolve(s.label, data);
        inner.appendChild(label);
      }
      const track = document.createElement('div');
      track.className = 'fc-marquee';
      inner.style.setProperty('--fc-size', px(s.size, Math.round((g.h || 80) * 0.42)));
      inner.style.setProperty('--fc-color', s.textColor || '#0b2340');
      inner.style.setProperty('--fc-weight', String(s.weight || 600));
      inner.style.setProperty('--fc-gap', px(s.gap, 80));
      const { inner: mq } = buildMarquee(layer.text || s.text || '', s, data);
      el.__mq = mq; // live text patches re-text the marquee
      track.appendChild(mq);
      inner.appendChild(track);
    }
    return el;
  }

  function applyTextVars(inner, s) {
    if (s.color) inner.style.setProperty('--fc-color', s.color);
    if (s.bg) inner.style.setProperty('--fc-textbg', s.bg);
    inner.style.setProperty('--fc-size', px(s.size, 48));
    inner.style.setProperty('--fc-weight', String(s.weight || 700));
    if (s.font) inner.style.setProperty('--fc-font', s.font);
    inner.style.setProperty('--fc-lh', String(s.lineHeight || 1.2));
    inner.style.setProperty('--fc-ls', px(s.letterSpacing, 0));
    const align = s.align || 'left';
    inner.style.setProperty('--fc-halign',
      align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start');
    inner.style.setProperty('--fc-talign', align);
    const valign = s.valign || 'center';
    inner.style.setProperty('--fc-valign',
      valign === 'top' ? 'flex-start' : valign === 'bottom' ? 'flex-end' : 'center');
    inner.style.setProperty('--fc-pad',
      `${px(s.padY, 0)} ${px(s.padX, 0)}`);
    inner.style.setProperty('--fc-radius', px(s.radius, 0));
    inner.style.setProperty('--fc-transform', s.uppercase ? 'uppercase' : 'none');
    inner.style.setProperty('--fc-fstyle', s.italic ? 'italic' : 'normal');
    inner.style.setProperty('--fc-ws', s.nowrap ? 'nowrap' : 'pre-wrap');
    if (s.extrude) {
      // Broadcast-style 3D extruded text (layered text-shadow chain).
      const depth = Math.max(2, Math.min(24, Math.round(Number(s.extrudeDepth) || 10)));
      const col = s.extrudeColor || 'rgba(8,12,24,0.85)';
      const steps = [];
      for (let i = 1; i <= depth; i++) steps.push(`${i}px ${i}px 0 ${col}`);
      steps.push('0 2px 10px rgba(0,0,0,.45)');
      inner.style.setProperty('--fc-tshadow', steps.join(', '));
    } else if (s.shadow) {
      inner.style.setProperty('--fc-tshadow', '0 2px 10px rgba(0,0,0,.45)');
    }
  }

  /** Legacy full-width bottom ticker (kind="ticker" scenes). */
  function buildTicker(scene, data) {
    const t = scene.ticker || {};
    const root = document.createElement('div');
    root.className = 'fc-root';

    const bar = document.createElement('div');
    bar.className = 'fc-ticker';
    bar.style.position = 'absolute';
    bar.style.left = '0';
    bar.style.right = '0';
    bar.style.bottom = '0';
    bar.style.height = px(t.height, 84);
    bar.style.setProperty('--fc-bg', t.bg || '#f4f6f9');
    bar.style.setProperty('--fc-size', px(t.size, 40));
    bar.style.setProperty('--fc-color', t.textColor || '#0b2340');
    bar.style.setProperty('--fc-weight', String(t.weight || 600));

    if (t.label) {
      const label = document.createElement('div');
      label.className = 'fc-ticker-label';
      label.style.color = t.labelColor || '#ffffff';
      label.style.background = t.labelBg || '#d21f2b';
      label.style.fontSize = px(t.labelSize || Math.round((t.height || 84) * 0.42), 34);
      label.textContent = t.label;
      bar.appendChild(label);
    }

    const track = document.createElement('div');
    track.className = 'fc-marquee';
    const template = t.text || (scene.fields && scene.fields[0] ? `{{${scene.fields[0].key}}}` : '');
    const { inner: mq } = buildMarquee(template, { speed: t.speed, size: t.size || 40 }, data);
    track.appendChild(mq);
    bar.appendChild(track);
    root.appendChild(bar);
    return root;
  }

  function buildScene(scene, data) {
    if (scene.kind === 'ticker') return buildTicker(scene, data);
    const root = document.createElement('div');
    root.className = 'fc-root';
    const layers = Array.isArray(scene.layers) ? scene.layers : [];
    layers.forEach((l) => {
      const el = buildLayer(l, data);
      if (l && l.hidden) el.style.visibility = 'hidden';
      root.appendChild(el);
    });
    return root;
  }

  // ------------------------------------------------------------- animations

  function applyAnim(el, anim, phase) {
    if (!anim || !anim[phase] || !anim[phase].type || anim[phase].type === 'none') return 0;
    const a = anim[phase];
    const inner = el.querySelector(':scope > .fc-anim');
    const target = inner || el;
    const ms = Number(a.ms) || 400;
    target.style.setProperty('--fc-ms', ms + 'ms');
    const dir = a.dir || 'left';
    target.style.setProperty('--fc-dx', dir === 'left' ? '-160px' : dir === 'right' ? '160px' : '0px');
    target.style.setProperty('--fc-dy', dir === 'up' ? '-140px' : dir === 'down' ? '140px' : '0px');
    if (phase === 'in' && Number(a.delay) > 0) {
      target.style.animationDelay = `${Number(a.delay)}ms`;
    } else {
      target.style.animationDelay = '0ms';
    }
    target.classList.add(`fc-a-${phase}-${a.type}`);
    return (Number(a.delay) || 0) + ms;
  }

  // ---------------------------------------------------------------- playout

  /**
   * Merge operator data over the scene's field defaults, so a bare take
   * (API/WS without data) still shows what the designer proofed in the
   * Studio. Explicit data always wins.
   */
  function defaultsData(scene, data) {
    const out = { ...(data || {}) };
    ((scene && scene.fields) || []).forEach((f) => {
      if (f && f.key && out[f.key] === undefined && f.default !== undefined && f.default !== '') {
        out[f.key] = f.default;
      }
    });
    return out;
  }

  function take(scene, data) {
    if (!stage) mount();
    if (!scene || typeof scene !== 'object') return 0;
    removeCurrent(0); // hard replace: on-air reliability beats cross-fades
    const merged = defaultsData(scene, data);
    const root = buildScene(scene, merged);
    current = { scene, data: merged, root, layerEls: [...root.children] };
    stage.appendChild(root);
    let maxMs = 0;
    root.querySelectorAll('.fc-layer').forEach((el) => {
      maxMs = Math.max(maxMs, applyAnim(el, el.__anim, 'in'));
    });
    return maxMs;
  }

  /**
   * Live playout patch — nudge progress values or swap text on air without
   * re-taking. `sceneId` guards against stale patches from a previous scene.
   */
  function applyPatch(sceneId, patches) {
    if (!current || !current.scene) return;
    if (sceneId && current.scene.id && sceneId !== current.scene.id) return;
    (Array.isArray(patches) ? patches : []).forEach((p) => {
      if (!p || typeof p !== 'object') return;
      const i = Number(p.index);
      if (!Number.isInteger(i)) return;
      const layer = (current.scene.layers || [])[i];
      const el = current.layerEls[i];
      if (!layer || !el) return;
      if (p.value !== undefined && (layer.type === 'progress' || layer.type === 'donut')) {
        const v = clampPct(p.value);
        layer.value = v;
        if (layer.type === 'progress') {
          if (el.__fill) el.__fill.style.setProperty('--fc-val', v + '%');
          if (el.__pct) el.__pct.textContent = Math.round(v) + '%';
        } else if (el.__donut) {
          el.__donut.circle.setAttribute('stroke-dashoffset', (el.__donut.c * (1 - v / 100)).toFixed(1));
          el.__donut.pctEl.textContent = Math.round(v) + '%';
        }
      }
      if (typeof p.content === 'string' && layer.type === 'text') {
        layer.content = p.content;
        if (el.__txt) {
          el.__txt.textContent = p.content;
          fitText(el.__txt);
        }
      }
      if (typeof p.text === 'string' && layer.type === 'ticker') {
        layer.text = p.text;
        if (el.__mq && el.__mq.__t) {
          const t = el.__mq.__t;
          t.text = p.text;
          [...el.__mq.children].forEach((span) => { span.textContent = p.text; });
          measureTicker(t);
        }
      }
    });
  }

  function removeCurrent(mode) {
    const seq = ++clearSeq;
    const c = current;
    current = null;
    if (!c || !c.root) return;
    if (mode > 0) {
      let maxMs = 0;
      c.root.querySelectorAll('.fc-layer').forEach((el) => {
        maxMs = Math.max(maxMs, applyAnim(el, el.__anim, 'out'));
      });
      setTimeout(() => {
        if (seq === clearSeq) c.root.remove();
      }, maxMs + 60);
    } else {
      c.root.remove();
    }
  }

  /** Remove immediately (optionally with a fade if ms > 0). */
  function clear(ms) {
    removeCurrent(Number(ms) > 0 ? 1 : 0);
  }

  /** Play out-transition animations, then remove. */
  function out() {
    removeCurrent(1);
  }

  const ForgeCast = {
    mount, take, clear, out, buildScene, resolve, applyPatch,
    isOnAir: () => !!current,
    STAGE_W, STAGE_H,
  };
  window.ForgeCast = ForgeCast;

  // ------------------------------------------------------ overlay websocket

  function connect() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const open = () => {
      let ws;
      try {
        ws = new WebSocket(`${proto}://${location.host}/ws`);
      } catch {
        setTimeout(open, 1500);
        return;
      }
      ws.addEventListener('open', () => {
        ws.send(JSON.stringify({ type: 'hello', client: 'overlay' }));
      });
      ws.addEventListener('message', (e) => {
        let m;
        try { m = JSON.parse(e.data); } catch { return; }
        if (m.type === 'take') ForgeCast.take(m.scene, m.data);
        else if (m.type === 'out') ForgeCast.out();
        else if (m.type === 'clear') ForgeCast.clear(0);
        else if (m.type === 'patch') ForgeCast.applyPatch(m.sceneId, m.patches);
        else if (m.type === 'state' && m.state && m.state.status === 'on_air' && m.state.onAir) {
          // Late-joining browser source (OBS reconnect, page refresh):
          // restore whatever the engine currently has on air. The engine
          // includes the live-patched scene when it can.
          if (ForgeCast.isOnAir()) return;
          if (m.onAirScene) {
            ForgeCast.take(m.onAirScene, m.state.onAir.data || {});
            return;
          }
          fetch(`/api/scenes/${encodeURIComponent(m.state.onAir.sceneId)}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((scene) => {
              if (scene && !ForgeCast.isOnAir()) ForgeCast.take(scene, m.state.onAir.data || {});
            })
            .catch(() => { /* next state broadcast will retry */ });
        }
      });
      ws.addEventListener('close', () => setTimeout(open, 1500));
      ws.addEventListener('error', () => ws.close());
    };
    open();
  }

  if (window.FC_OVERLAY) {
    ForgeCast.mount(document.body);
    connect();
  }
})();
