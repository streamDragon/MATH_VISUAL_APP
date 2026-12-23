/* The stage: one small SVG renderer for every picture in Vizy.
 * A scene is plain data plus a draw(p) function that returns primitives in
 * mathematical coordinates. Students change p with sliders or by dragging. */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const C = { ink: '#1b2a4a', blue: '#1d6fd1', red: '#dc3545', green: '#17875b', orange: '#d9730d', purple: '#7650b8', grey: '#8496ab', light: '#c9d8e6', yellow: '#ffd84d', white: '#ffffff' };
  const col = c => C[c] || c || C.ink;
  const el = (name, attrs, parent) => {
    const n = document.createElementNS(NS, name);
    for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
    if (parent) parent.append(n);
    return n;
  };
  let uid = 0;

  function mount(host, scene, opts = {}) {
    const mini = !!opts.mini;
    const p = {};
    for (const k in scene.params || {}) p[k] = scene.params[k].v;
    Object.assign(p, scene.state || {}, opts.p || {});
    host.classList.add('stage');
    if (scene.paper === false) host.classList.add('stage-plain');
    const svg = el('svg', { role: 'img', 'aria-label': scene.alt || 'ציור מתמטי' });
    host.append(svg);
    const id = 'st' + (++uid);
    let W = 340, H = 240, v = scene.view.slice(), sx, sy;
    const X = x => (x - v[0]) * sx, Y = y => (v[3] - y) * sy;

    function measure() {
      W = Math.max(60, host.clientWidth || 340);
      H = Math.max(40, host.clientHeight || W * 0.62);
      v = scene.view.slice();
      sx = W / (v[1] - v[0]); sy = H / (v[3] - v[2]);
      if (scene.square) {
        const s = Math.min(sx, sy);
        const w = W / s, h = H / s, cx = (v[0] + v[1]) / 2, cy = (v[2] + v[3]) / 2;
        v = [cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2]; sx = sy = s;
      }
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    }
    const fnPath = (f, a, b) => {
      const n = mini ? 60 : 220; let d = '', pen = false, last = null;
      const pad = (v[3] - v[2]) * 1.2;
      for (let i = 0; i <= n; i++) {
        const x = a + (b - a) * i / n, y = f(x);
        const ok = Number.isFinite(y) && y < v[3] + pad && y > v[2] - pad;
        if (!ok || (last !== null && Math.abs(y - last) > (v[3] - v[2]) * 1.4)) { pen = false; last = ok ? y : null; if (!ok) continue; }
        d += (pen ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(y).toFixed(1); pen = true; last = y;
      }
      return d;
    };
    /* digits upright, letters italic, as in a printed book */
    function write(t, str) {
      if (/[\u0590-\u05ff]/.test(str)) { t.textContent = str; return; }
      for (const part of String(str).split(/([0-9.,°%()]+)/)) if (part) { const u = el('tspan', /[0-9°%()]/.test(part) ? { class: 'st-d' } : {}, t); u.textContent = part.replace('-', '−'); }
    }
    function label(g, x, y, str, o = {}) {
      if (mini && !o.color && scene.axes === false) return;
      const size = (o.size || 15) * (mini ? 0.8 : 1);
      const t = el('text', { x: X(x) + (o.dx || 0), y: Y(y) + (o.dy || 0), fill: col(o.color), 'font-size': size, 'text-anchor': o.anchor || 'middle', 'dominant-baseline': 'middle', class: /[\u0590-\u05ff]/.test(str) ? 'st-he' : 'st-m', direction: /[\u0590-\u05ff]/.test(str) ? 'rtl' : 'ltr' }, g);
      write(t, str);
      return t;
    }
    const draw = {
      fn(g, f, c, o = {}) { el('path', { d: fnPath(f, o.from ?? v[0], o.to ?? v[1]), fill: 'none', stroke: col(c), 'stroke-width': (o.w || 3.2) * (mini ? .75 : 1), 'stroke-dasharray': o.dash ? '7 6' : null, 'stroke-linecap': 'round', opacity: o.op }, g); },
      line(g, x1, y1, x2, y2, c, o = {}) { el('line', { x1: X(x1), y1: Y(y1), x2: X(x2), y2: Y(y2), stroke: col(c), 'stroke-width': (o.w || 2.6) * (mini ? .75 : 1), 'stroke-dasharray': o.dash ? '6 6' : null, 'stroke-linecap': 'round', opacity: o.op }, g); },
      poly(g, pts, o = {}) { el('polygon', { points: pts.map(q => X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1)).join(' '), fill: o.fill ? col(o.fill) : 'none', 'fill-opacity': o.op ?? .18, stroke: o.stroke === 'none' ? 'none' : col(o.stroke), 'stroke-width': (o.w || 2.6) * (mini ? .75 : 1), 'stroke-linejoin': 'round' }, g); },
      circle(g, x, y, r, o = {}) { el('ellipse', { cx: X(x), cy: Y(y), rx: Math.abs(r * sx), ry: Math.abs(r * sy), fill: o.fill ? col(o.fill) : 'none', 'fill-opacity': o.op ?? .15, stroke: col(o.stroke), 'stroke-width': (o.w || 2.6) * (mini ? .75 : 1), 'stroke-dasharray': o.dash ? '6 6' : null }, g); },
      dot(g, x, y, c, o = {}) { el('circle', { cx: X(x), cy: Y(y), r: (o.r || 5.5) * (mini ? .65 : 1), fill: o.open ? C.white : col(c), stroke: col(c), 'stroke-width': 2.4 }, g); if (o.label) label(g, x, y, o.label, { color: c, dy: o.dy ?? -15, dx: o.dx || 0, size: o.size }); },
      text(g, x, y, s, o) { label(g, x, y, s, o); },
      area(g, f, a, b, c, o = {}) {
        const n = 90, low = o.g || (() => 0); let d = '';
        const cl = y => Math.max(v[2] - 1, Math.min(v[3] + 1, y));
        for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; d += (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(cl(f(x))).toFixed(1); }
        for (let i = n; i >= 0; i--) { const x = a + (b - a) * i / n; d += 'L' + X(x).toFixed(1) + ' ' + Y(cl(low(x))).toFixed(1); }
        el('path', { d: d + 'Z', fill: col(c), 'fill-opacity': o.op ?? .28, stroke: 'none' }, g);
      },
      angle(g, V, A, B, c, o = {}) {
        const r = (o.r || 24) * (mini ? .6 : 1), a1 = Math.atan2(Y(A[1]) - Y(V[1]), X(A[0]) - X(V[0])), a2 = Math.atan2(Y(B[1]) - Y(V[1]), X(B[0]) - X(V[0]));
        const cx = X(V[0]), cy = Y(V[1]); let dA = a2 - a1; while (dA > Math.PI) dA -= 2 * Math.PI; while (dA < -Math.PI) dA += 2 * Math.PI;
        if (o.right) { const s = r * .62, p1 = [cx + s * Math.cos(a1), cy + s * Math.sin(a1)], p2 = [cx + s * Math.cos(a2), cy + s * Math.sin(a2)]; el('path', { d: `M${p1}L${p1[0] + p2[0] - cx},${p1[1] + p2[1] - cy}L${p2}`, fill: 'none', stroke: col(c), 'stroke-width': 2.2 }, g); return; }
        const p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)], p2 = [cx + r * Math.cos(a2), cy + r * Math.sin(a2)];
        el('path', { d: `M${cx},${cy}L${p1}A${r},${r} 0 0 ${dA > 0 ? 1 : 0} ${p2}Z`, fill: col(c), 'fill-opacity': .25, stroke: col(c), 'stroke-width': 2 }, g);
        if (o.label) { const m = a1 + dA / 2, R = r + (o.gap || 15); const t = el('text', { x: cx + R * Math.cos(m), y: cy + R * Math.sin(m), fill: col(c), 'font-size': (o.size || 14) * (mini ? .8 : 1), 'text-anchor': 'middle', 'dominant-baseline': 'middle', class: 'st-m', direction: 'ltr' }, g); write(t, o.label); }
      },
      eq(g, x1, y1, x2, y2, n = 1, c = 'ink') {
        const mx = (X(x1) + X(x2)) / 2, my = (Y(y1) + Y(y2)) / 2, L = Math.hypot(X(x2) - X(x1), Y(y2) - Y(y1)) || 1, ux = (X(x2) - X(x1)) / L, uy = (Y(y2) - Y(y1)) / L;
        for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 5; el('line', { x1: mx + ux * o - uy * 6, y1: my + uy * o + ux * 6, x2: mx + ux * o + uy * 6, y2: my + uy * o - ux * 6, stroke: col(c), 'stroke-width': 2.2 }, g); }
      },
      arrow(g, x1, y1, x2, y2, c, o = {}) {
        draw.line(g, x1, y1, x2, y2, c, o); const a = Math.atan2(Y(y2) - Y(y1), X(x2) - X(x1)), s = 9;
        el('path', { d: `M${X(x2)},${Y(y2)}L${X(x2) - s * Math.cos(a - .45)},${Y(y2) - s * Math.sin(a - .45)}L${X(x2) - s * Math.cos(a + .45)},${Y(y2) - s * Math.sin(a + .45)}Z`, fill: col(c) }, g);
      }
    };
    function axes(g) {
      const step = scene.grid === undefined ? 1 : scene.grid;
      if (step && !mini) {
        for (let x = Math.ceil(v[0] / step) * step; x <= v[1]; x += step) el('line', { x1: X(x), x2: X(x), y1: 0, y2: H, stroke: '#dce8f2', 'stroke-width': 1 }, g);
        const ys = scene.gridY || step;
        for (let y = Math.ceil(v[2] / ys) * ys; y <= v[3]; y += ys) el('line', { y1: Y(y), y2: Y(y), x1: 0, x2: W, stroke: '#dce8f2', 'stroke-width': 1 }, g);
      }
      if (scene.axes === false) return;
      const ax = { stroke: '#5b6d86', 'stroke-width': mini ? 1.2 : 1.7 };
      if (v[2] <= 0 && v[3] >= 0) { el('line', { x1: 0, x2: W, y1: Y(0), y2: Y(0), ...ax }, g); }
      if (v[0] <= 0 && v[1] >= 0) { el('line', { y1: 0, y2: H, x1: X(0), x2: X(0), ...ax }, g); }
      if (mini) return;
      const nx = scene.names || ['x', 'y'];
      const he = s => /[\u0590-\u05ff]/.test(s);
      if (v[2] <= 0 && v[3] >= 0) { const t = el('text', { x: W - 8, y: Y(0) - 10, fill: '#5b6d86', 'font-size': 14, 'text-anchor': he(nx[0]) ? 'start' : 'end', direction: he(nx[0]) ? 'rtl' : 'ltr', class: he(nx[0]) ? 'st-he' : 'st-m' }, g); t.textContent = nx[0]; }
      if (v[0] <= 0 && v[1] >= 0) { const t = el('text', { x: X(0) + 8, y: 14, fill: '#5b6d86', 'font-size': 14, 'text-anchor': he(nx[1]) ? 'end' : 'start', direction: he(nx[1]) ? 'rtl' : 'ltr', class: he(nx[1]) ? 'st-he' : 'st-m' }, g); t.textContent = nx[1]; }
    }
    /* numbers on the axes, above the curves so that a line never hides them */
    function numbers(g) {
      if (mini || scene.axes === false) return;
      const auto = (size, unit) => { const base = unit || 1; return [1, 2, 5, 10, 20, 50].map(k => k * base).find(k => k * size >= 30) || base; };
      const range = (a, b, st) => { const L = []; for (let i = Math.ceil(a / st); i * st <= b; i++) L.push(i * st); return L; };
      const own = t => typeof t === 'function' ? t(p) : t, show = scene.grid !== 0, xs = own(scene.ticks) || (show ? range(v[0], v[1], auto(sx, scene.grid)) : []), ys = own(scene.ticksY) || (show ? range(v[2], v[3], auto(sy, scene.gridY || scene.grid)) : []);
      const put = (x, y, k, anchor) => { const t = el('text', { x, y, 'text-anchor': anchor, class: 'st-n', direction: 'ltr' }, g); t.textContent = String(k).replace('-', '−'); };
      if (v[2] <= 0 && v[3] >= 0) for (const k of xs) if (k && X(k) > 12 && X(k) < W - 22) put(X(k), Math.min(H - 5, Y(0) + 16), k, 'middle');
      if (v[0] <= 0 && v[1] >= 0) for (const k of ys) if (k && Y(k) > 24 && Y(k) < H - 10) put(Math.max(16, X(0) - 6), Y(k) + 4, k, 'end');
    }
    const base = el('g', {}, svg), layer = el('g', {}, svg), nums = el('g', {}, svg), handles = el('g', {}, svg);
    let photoReady = false;
    function render() {
      layer.replaceChildren();
      for (const q of scene.draw(p).filter(Boolean)) draw[q[0]](layer, ...q.slice(1));
      handles.replaceChildren();
      if (!mini && !opts.frozen) (scene.drag || []).forEach((h, i) => {
        const [x, y] = h.at(p), c = col(h.color || 'purple');
        el('circle', { cx: X(x), cy: Y(y), r: 19, fill: c, 'fill-opacity': .16, class: 'st-halo' }, handles);
        el('circle', { cx: X(x), cy: Y(y), r: 9.5, fill: c, stroke: '#fff', 'stroke-width': 3, 'data-handle': i }, handles);
      });
      if (readout) readout.innerHTML = root.VzText ? root.VzText.fmt(scene.read(p)) : scene.read(p);
    }
    function full() {
      measure(); base.replaceChildren(); nums.replaceChildren(); numbers(nums);
      if (scene.photo && !photoReady) { el('image', { href: scene.photo, x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'xMidYMid slice' }, base); }
      else if (scene.photo) el('image', { href: scene.photo, x: 0, y: 0, width: W, height: H, preserveAspectRatio: 'xMidYMid slice' }, base);
      if (!scene.photo) axes(base);
      render();
    }
    let readout = null;
    if (scene.read && !mini) { readout = document.createElement('div'); readout.className = 'stage-read'; (opts.readHost || host).append(readout); }
    const changed = kind => { render(); for (const k in inputs) { inputs[k].value = p[k]; paint(k); } opts.onChange?.(p, kind); };
    const inputs = {};
    function paint(k) {
      const d = scene.params[k], i = inputs[k];
      i.style.setProperty('--at', ((p[k] - d.min) / (d.max - d.min) * 100) + '%');
      i.parentNode.querySelector('output').innerHTML = root.VzText.fmt(d.show ? d.show(p[k], p) : '$' + (d.name || k) + '=' + root.VzText.num(p[k]) + '$');
    }
    if (!mini && opts.sliderHost) for (const k in scene.params || {}) {
      const d = scene.params[k]; if (d.hidden) continue;
      const row = document.createElement('label'); row.className = 'slider';
      const out = document.createElement('output');
      const i = document.createElement('input'); i.type = 'range'; i.min = d.min; i.max = d.max; i.step = d.step || 1; i.value = p[k]; i.dir = 'ltr';
      i.setAttribute('aria-label', d.aria || d.name || k);
      row.append(out, i); opts.sliderHost.append(row); inputs[k] = i; paint(k);
      i.addEventListener('input', () => { p[k] = Number(i.value); paint(k); render(); opts.onChange?.(p, 'move'); });
      i.addEventListener('change', () => opts.onChange?.(p, 'end'));
    }
    if (!mini && !opts.frozen && scene.drag) {
      svg.style.touchAction = 'none'; let on = null;
      const pt = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
      const move = e => { const [px, py] = pt(e); on.move(v[0] + px / sx, v[3] - py / sy, p); changed('move'); };
      svg.addEventListener('pointerdown', e => {
        const [px, py] = pt(e); let best = 60;
        for (const h of scene.drag) { const [x, y] = h.at(p), d = Math.hypot(X(x) - px, Y(y) - py); if (d < best) { best = d; on = h; } }
        if (on) { try { svg.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); host.classList.add('dragging'); }
      });
      svg.addEventListener('pointermove', e => { if (on) move(e); });
      const up = () => { if (!on) return; on = null; host.classList.remove('dragging'); opts.onChange?.(p, 'end'); };
      svg.addEventListener('pointerup', e => { if (on) move(e); up(); }); svg.addEventListener('pointercancel', up);
    }
    if (opts.spots) {
      const layerS = el('g', {}, svg);
      const put = () => { layerS.replaceChildren(); opts.spots.forEach((s, i) => { const c = el('circle', { cx: X(s.x), cy: Y(s.y), r: 17, class: 'st-spot' + (s.state ? ' ' + s.state : ''), tabindex: 0, role: 'button', 'aria-label': s.name || 'נקודה ' + (i + 1) }, layerS); const go = () => { opts.onSpot(s, i); put(); }; c.addEventListener('click', go); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(); }); }); };
      full(); put(); opts.refreshSpots = put;
    }
    full();
    const ro = 'ResizeObserver' in root ? new ResizeObserver(() => { if (host.isConnected && (Math.abs(host.clientWidth - W) > 1 || Math.abs(host.clientHeight - H) > 1)) { full(); opts.refreshSpots?.(); } }) : null;
    ro?.observe(host);
    return { p, svg, render: () => changed('set'), set(q) { Object.assign(p, q); changed('set'); }, animate(q, ms = 700) {
      const from = { ...p }, t0 = performance.now(); return new Promise(done => { const f = t => { const k = Math.min(1, (t - t0) / ms), e = k * k * (3 - 2 * k); for (const n in q) p[n] = from[n] + (q[n] - from[n]) * e; render(); if (k < 1 && host.isConnected) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
    }, destroy() { ro?.disconnect(); host.replaceChildren(); } };
  }
  root.VzStage = { mount, colors: C };
})(window);
