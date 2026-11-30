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
 * Every layer supports in/out animations (none/fade/slide/pop) with an
 * optional entrance delay for staggered builds, plus rotation.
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
    } else if (layer.type === 'image') {
      inner.classList.add('fc-image');
      if (s.fit) inner.style.setProperty('--fc-fit', s.fit);
      inner.style.setProperty('--fc-radius', px(s.radius, 0));
      if (s.shadow) inner.style.setProperty('--fc-shadow', '0 6px 24px rgba(0,0,0,.35)');
      const img = document.createElement('img');
      img.src = resolve(layer.src || s.src || '', data);
      img.alt = '';
      inner.appendChild(img); // image fills the animated inner box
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
    if (s.shadow) {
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

  function take(scene, data) {
    if (!stage) mount();
    if (!scene || typeof scene !== 'object') return 0;
    removeCurrent(0); // hard replace: on-air reliability beats cross-fades
    const root = buildScene(scene, data || {});
    current = { scene, data: data || {}, root, layerEls: [...root.children] };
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
      if (p.value !== undefined && layer.type === 'progress') {
        const v = clampPct(p.value);
        layer.value = v;
        if (el.__fill) el.__fill.style.setProperty('--fc-val', v + '%');
        if (el.__pct) el.__pct.textContent = Math.round(v) + '%';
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
