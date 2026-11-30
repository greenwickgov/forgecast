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
 *   - Studio preview: included by the designer app, mounted into a preview
 *     panel and driven directly through the same take/clear API.
 *
 * Layer model (see docs/scene-format.md):
 *   rect  — a positioned box (backgrounds, bars, frames)
 *   text  — a text block with {{field}} placeholders
 *   image — a fitted image from a URL (may itself be a {{field}})
 * Every layer supports in/out animations: none, fade, slide, pop.
 */
(() => {
  'use strict';

  const STAGE_W = 1920;
  const STAGE_H = 1080;

  const CSS = `
.fc-stage{position:absolute;left:50%;top:50%;width:${STAGE_W}px;height:${STAGE_H}px;transform-origin:center center;overflow:hidden;}
.fc-root{position:absolute;inset:0;}
.fc-layer{position:absolute;box-sizing:border-box;}
.fc-rect{background:var(--fc-bg,#0f172a);border-radius:var(--fc-radius,0);opacity:var(--fc-opacity,1);}
.fc-text{display:flex;align-items:center;justify-content:var(--fc-halign,flex-start);font-family:var(--fc-font,'Inter','Segoe UI','Helvetica Neue',Arial,sans-serif);font-size:var(--fc-size,48px);font-weight:var(--fc-weight,700);color:var(--fc-color,#ffffff);line-height:var(--fc-lh,1.2);text-align:var(--fc-talign,left);white-space:pre-wrap;}
.fc-image{overflow:hidden;}
.fc-image img{width:100%;height:100%;object-fit:var(--fc-fit,cover);display:block;}
.fc-ticker{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;overflow:hidden;}
.fc-ticker-label{flex:none;padding:0 30px;font-family:'Inter','Segoe UI',Arial,sans-serif;font-weight:800;letter-spacing:2px;}
.fc-ticker-track{flex:1;overflow:hidden;position:relative;height:100%;}
.fc-ticker-text{position:absolute;left:0;top:50%;white-space:nowrap;font-family:'Inter','Segoe UI',Arial,sans-serif;font-weight:600;will-change:transform;animation:fc-marquee var(--fc-speed,60s) linear infinite;}
@keyframes fc-marquee{from{transform:translate(0,-50%)}to{transform:translate(-100%,-50%)}}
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
  let current = null;    // { scene, data, root }
  let clearSeq = 0;      // guards late removal against newer takes

  // ------------------------------------------------------------------ mount

  function mount(container) {
    if (!document.getElementById('forgecast-styles')) {
      const style = document.createElement('style');
      style.id = 'forgecast-styles';
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    host = container || document.body;
    if (host === document.body) {
      host.style.position = 'fixed';
    } else {
      host.style.position = 'relative';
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
    return stage;
  }

  function fit() {
    if (!stage || !host) return;
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    const scale = Math.min(w / STAGE_W, h / STAGE_H) || 1;
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  }

  // ----------------------------------------------------------------- layers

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

    const s = layer.style || {};
    if (layer.type === 'rect') {
      el.classList.add('fc-rect');
      if (s.bg) el.style.setProperty('--fc-bg', s.bg);
      el.style.setProperty('--fc-radius', px(s.radius, 0));
      if (s.opacity !== undefined) el.style.setProperty('--fc-opacity', String(s.opacity));
    } else if (layer.type === 'text') {
      el.classList.add('fc-text');
      if (s.color) el.style.setProperty('--fc-color', s.color);
      el.style.setProperty('--fc-size', px(s.size, 48));
      el.style.setProperty('--fc-weight', String(s.weight || 700));
      if (s.font) el.style.setProperty('--fc-font', s.font);
      el.style.setProperty('--fc-lh', String(s.lineHeight || 1.2));
      const align = s.align || 'left';
      el.style.setProperty('--fc-halign', align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start');
      el.style.setProperty('--fc-talign', align);
      el.textContent = resolve(layer.content || '', data);
    } else if (layer.type === 'image') {
      el.classList.add('fc-image');
      if (s.fit) el.style.setProperty('--fc-fit', s.fit);
      const img = document.createElement('img');
      img.src = resolve(layer.src || s.src || '', data);
      img.alt = '';
      el.appendChild(img);
    }
    return el;
  }

  function buildTicker(scene, data) {
    const t = scene.ticker || {};
    const root = document.createElement('div');
    root.className = 'fc-root';

    const bar = document.createElement('div');
    bar.className = 'fc-ticker';
    bar.style.height = px(t.height, 84);
    bar.style.background = t.bg || '#b91c1c';

    if (t.label) {
      const label = document.createElement('div');
      label.className = 'fc-ticker-label';
      label.style.color = t.labelColor || '#ffffff';
      label.style.fontSize = px(t.labelSize || Math.round((t.height || 84) * 0.42), 34);
      label.textContent = t.label;
      bar.appendChild(label);
    }

    const track = document.createElement('div');
    track.className = 'fc-ticker-track';
    const text = document.createElement('div');
    text.className = 'fc-ticker-text';
    text.style.color = t.textColor || '#ffffff';
    text.style.fontSize = px(t.size, 40);
    text.style.setProperty('--fc-speed', (Number(t.speed) || 60) + 's');
    const template = t.text || (scene.fields && scene.fields[0] ? `{{${scene.fields[0].key}}}` : '');
    text.textContent = resolve(template, data);
    track.appendChild(text);
    bar.appendChild(track);
    root.appendChild(bar);
    return root;
  }

  function buildScene(scene, data) {
    if (scene.kind === 'ticker') return buildTicker(scene, data);
    const root = document.createElement('div');
    root.className = 'fc-root';
    const layers = Array.isArray(scene.layers) ? scene.layers : [];
    layers.forEach((l) => root.appendChild(buildLayer(l, data)));
    return root;
  }

  // ------------------------------------------------------------- animations

  function applyAnim(el, anim, phase) {
    if (!anim || !anim.type || anim.type === 'none') return 0;
    const ms = Number(anim.ms) || 400;
    el.style.setProperty('--fc-ms', ms + 'ms');
    const dir = anim.dir || 'left';
    el.style.setProperty('--fc-dx', dir === 'left' ? '-140px' : dir === 'right' ? '140px' : '0px');
    el.style.setProperty('--fc-dy', dir === 'up' ? '-140px' : dir === 'down' ? '140px' : '0px');
    el.classList.add(`fc-a-${phase}-${anim.type}`);
    return ms;
  }

  // ---------------------------------------------------------------- playout

  function take(scene, data) {
    if (!stage) mount();
    if (!scene || typeof scene !== 'object') return 0;
    removeCurrent(0); // hard replace: on-air reliability beats cross-fades
    const root = buildScene(scene, data || {});
    current = { scene, data: data || {}, root };
    stage.appendChild(root);
    let maxMs = 0;
    root.querySelectorAll('.fc-layer').forEach((el) => {
      maxMs = Math.max(maxMs, applyAnim(el, el.__anim, 'in'));
    });
    return maxMs;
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

  const ForgeCast = { mount, take, clear, out, buildScene, resolve, STAGE_W, STAGE_H };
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
