/* The way: a board that shows how an exercise is worked, one move at a time, and the student makes every move.
 * Areas explain why a rule is true. This shows what to do with the exercise, and what a shortcut saves.
 *
 * Row: 'id|tex|colour|from ids ; ...'. No id: a sign that cannot be tapped. from: tokens of earlier rows that turn into this one.
 * w: 'mul' or 'add', the two ways of writing: a product, or a sum. tag: what this row is, when it is not one of these. den: what is under the fraction line.
 * Beat, one question and one kind of move:
 *   tap: { id: 'token' }   each tap writes a token in the next row. from: 'id' also draws an arrow. order: 1, only in this order.
 *   both: [ids]            tap all of them, then `then`. cross: 1, they are struck out.
 *   pick: [[text, ok, feedback]], then `then`.
 *   then: { row, w, den } a new row, or { set: { id: 'tex' } } fills blanks in the last one. */
(function (root) {
  'use strict';
  const { tex, fmt } = root.VzText;
  const NS = 'http://www.w3.org/2000/svg', WORLD = { mul: 'עולם הכפל', add: 'עולם החיבור' };
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const parse = r => r.split(';').map(q => { const [id, t, col, from] = q.trim().split('|').map(z => z.trim()); return { id, t, col, from: from ? from.split(',') : id ? [id] : [] }; });
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  function board(host) {
    const box = h('div', 'w-board'), svg = document.createElementNS(NS, 'svg'), rows = h('div', 'w-rows'); box.dir = 'ltr'; svg.setAttribute('class', 'w-arcs'); box.append(rows, svg); host.append(box);
    const arcs = []; let quick = false;
    const all = id => [...rows.querySelectorAll('.w-t')].filter(e => e.dataset.id === id), last = id => all(id).pop();
    const make = q => { const e = h('span', 'w-t' + (q.col ? ' c-' + q.col : ''), tex(q.t.replace(/^[+-]$/, '{}$&{}').replace(/^[+-](?=.)/, '{}$&'))); if (q.id) e.dataset.id = q.id; return e; };
    const fly = (e, src, delay = 0) => { if (quick || still() || !e.animate) return; const a = e.getBoundingClientRect(); if (!src) { e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 160, fill: 'backwards' }); return; } const b = src.getBoundingClientRect(); e.animate([{ transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top - a.top}px)`, opacity: .35 }, { transform: 'none', opacity: 1 }], { duration: 520, delay, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }); };
    const fit = () => {
      for (const r of rows.children) { const l = r.querySelector('.w-line'); l.style.fontSize = ''; const free = r.clientWidth - 12, need = l.scrollWidth; if (need > free) l.style.fontSize = Math.max(14, parseFloat(getComputedStyle(l).fontSize) * free / need) + 'px'; }
      draw();
    };
    function draw(fresh) {
      const R = box.getBoundingClientRect(); svg.replaceChildren(); if (!R.width) return;
      for (const q of arcs) {
        const a = last0(q.a).getBoundingClientRect(), b = last0(q.b).getBoundingClientRect(), up = q.up, y = r => (up ? r.top - 1 : r.bottom + 1) - R.top;
        const x1 = a.left + a.width / 2 - R.left, x2 = b.left + b.width / 2 - R.left, lift = 9 + Math.abs(x2 - x1) * .13, my = (y(a) + y(b)) / 2 + (up ? -1 : 1) * lift * 1.6;
        const p = document.createElementNS(NS, 'path'); p.setAttribute('d', `M${x1} ${y(a)}Q${(x1 + x2) / 2} ${my} ${x2} ${y(b)}`); p.setAttribute('class', 'arc s-' + q.col);
        const t = Math.atan2(y(b) - my, x2 - (x1 + x2) / 2), head = document.createElementNS(NS, 'path'), k = (d, o) => `${x2 + d * Math.cos(t + o)} ${y(b) + d * Math.sin(t + o)}`;
        head.setAttribute('d', `M${x2} ${y(b)}L${k(-9, .45)}L${k(-9, -.45)}Z`); head.setAttribute('class', 'tip f-' + q.col); svg.append(p, head);
        if (q === fresh && !quick && !still()) { const n = p.getTotalLength(); p.animate([{ strokeDasharray: n, strokeDashoffset: n }, { strokeDasharray: n, strokeDashoffset: 0 }], { duration: 380 }); head.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: 330, fill: 'backwards' }); }
      }
    }
    const last0 = id => all(id)[0];
    function row(r) {
      const el = h('div', 'w-row' + (r.arcs ? ' has-arcs' : '')); if (r.w) { el.dataset.w = r.w; } if (r.w || r.tag) { el.classList.add('tagged'); el.append(h('small', 'w-tag', r.tag || WORLD[r.w])); el.lastChild.dir = 'rtl'; }
      const line = h('div', 'w-line'); el.append(line); let toks = [];
      const put = (to, spec) => parse(spec).forEach(q => { const e = make(q), src = q.from.flatMap(i => last(i) || []); to.append(e); toks.push([e, src]); });
      if (r.den) { const f = h('div', 'w-frac'), u = h('div', 'w-up'), d = h('div', 'w-dn'); f.append(u, d); line.append(f); if (r.t) put(u, r.t); put(d, r.den); } else if (r.t) put(line, r.t);
      rows.querySelectorAll('.live').forEach(e => e.classList.remove('live')); el.classList.add('live'); rows.append(el); fit();
      toks.forEach(([e, src]) => { fly(e, src[0]); src.slice(1).forEach(s => { if (quick || still()) return; const g = s.cloneNode(true); g.classList.add('ghost'); const R = box.getBoundingClientRect(), a = s.getBoundingClientRect(), b = e.getBoundingClientRect(); Object.assign(g.style, { left: a.left - R.left + 'px', top: a.top - R.top + 'px', fontSize: getComputedStyle(s).fontSize }); box.append(g); g.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px)`, opacity: 0 }], { duration: 520, easing: 'ease-in-out' }).onfinish = () => g.remove(); }); });
      return el;
    }
    let out = null;
    const api = {
      row: r => { out = null; return row(r); },
      write(spec, src, w) { if (!out) { out = row({ t: '', w }); } const q = parse(spec)[0], e = make(q); out.querySelector('.w-line').append(e); fit(); fly(e, src); return e; },
      arc(a, b, col, up) { const q = { a, b, col, up }; arcs.push(q); draw(q); },
      set(map) { for (const id in map) { const e = last(id); const [t, col] = map[id].split('|'); e.innerHTML = tex(t.replace(/^[+-]/, '{}$&')); e.classList.remove('blank'); if (col) e.classList.add('c-' + col); if (!quick && !still()) e.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 320 }); } fit(); },
      last, last0, all, fit, box, rows, set quick(v) { quick = v; }
    };
    const ro = new ResizeObserver(fit); ro.observe(box); document.fonts?.ready.then(fit); api.destroy = () => ro.disconnect();
    return api;
  }

  const wide = o => o.some(q => q[0].replace(/[$\\{}]|[dt]?frac|cdot|circ/g, '').length > 9);
  function play(area, st, on) {
    const wrap = h('div', 'way'); area.append(wrap);
    let pic = null, k = 0; if (st.pic) { const c = h('div', 'w-pic'); wrap.append(c); pic = on.stage(c, st.pic); }
    /* what gives way on a small phone, in this order: air in the rows, the picture, the oldest rows */
    const room = () => {
      const c = wrap.querySelector('.w-pic'), R = [...b.rows.children], over = () => b.box.offsetTop + b.box.offsetHeight > wrap.offsetTop + wrap.clientHeight + 1;
      b.box.classList.remove('tight'); R.forEach(e => { e.hidden = false; }); if (c) c.hidden = false; b.fit();
      if (over() || (c && c.clientHeight < 90)) { b.box.classList.add('tight'); b.fit(); }
      if (c && c.clientHeight < (st.pic.min || 74)) c.hidden = true;
      for (let n = 0; n < R.length - 2 && over(); n++) R[n].hidden = true;
      b.fit();
    };
    const b = board(wrap), tray = h('div', 'w-tray'); area.append(tray); let i = -1, live = true;
    b.row(st.start);
    const tick = () => { k++; if (pic) { pic.p.k = k; pic.render(); } };
    const then = t => { if (!t) return; if (t.set) b.set(t.set); if (t.row) b.row({ ...t, t: t.row }); };
    const upTo = () => { wrap.querySelectorAll('.hot,.src,.sel').forEach(e => { e.classList.remove('hot', 'src', 'sel'); e.onclick = e.onkeydown = null; e.removeAttribute('role'); e.removeAttribute('tabindex'); }); tray.replaceChildren(); };
    const pass = q => { then(q.then); tick(); upTo(); i++; setTimeout(show, quickly ? 0 : q.pause || 380); if (quickly) return; if (i < st.beats.length) on.good(q.say); };
    let quickly = false;
    function end() { if (st.long) { const L = h('div', 'w-long'); L.append(h('b', '', st.long.t)); st.long.rows.forEach(r => L.append(h('div', 'w-lr', /[א-ת]/.test(r) ? fmt(r) : tex(r)))); area.append(L); } live = false; b.fit(); on.done(); requestAnimationFrame(() => { room(); requestAnimationFrame(room); }); }
    function hot(ids, fn, q) { const scope = q.from ? b.last0(q.from).closest('.w-row') : b.rows.lastElementChild; scope.querySelectorAll('.w-t[data-id]').forEach(e => { const go = () => { if (live) fn(e.dataset.id, e); }; e.classList.add('hot'); e.tabIndex = 0; e.setAttribute('role', 'button'); e.onclick = go; e.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }; }); }
    function show() {
      if (!live) return; if (i >= st.beats.length) return end();
      const q = st.beats[i]; on.ask(q, i, st.beats.length);
      if (q.pick) { const g = h('div', 'opts' + (wide(q.pick) ? ' long' : '')); g.dataset.n = q.pick.length; on.shuffle(q.pick).forEach(o => { const e = h('button', 'opt', fmt(o[0])); if (o[1]) e.dataset.ok = 1; e.onclick = () => { if (!live || e.disabled) return; if (o[1]) pass(q); else { e.classList.add('bad'); e.disabled = true; on.bad(o[2]); } }; g.append(e); }); tray.append(g); if ([...g.children].some(e => e.scrollWidth > e.clientWidth + 1 || e.offsetHeight > 84)) g.classList.add('long'); room(); return; }
      if (q.tap) {
        const left = Object.keys(q.tap); if (q.from) b.last0(q.from).classList.add('src');
        hot(left, (id, e) => { const at = left.indexOf(id); if (e.classList.contains('used')) return; if (at < 0 || (q.order && at > 0)) return on.bad(q.f?.[id] || q.miss); left.splice(at, 1); on.snap(); if (q.from) { const col = parse(q.tap[id])[0].col; b.arc(q.from, id, col, !q.under); } else e.classList.add('used'); b.write(q.tap[id], e, q.w); tick(); if (!left.length) { k--; wrap.querySelectorAll('.used').forEach(z => z.classList.remove('used')); pass(q); } }, q); return;
      }
      const left = q.both.slice(); hot(left, (id, e) => { const at = left.indexOf(id); if (e.classList.contains('sel')) return; if (at < 0) return on.bad(q.f?.[id] || q.miss); left.splice(at, 1); e.classList.add('sel'); on.snap(); if (!left.length) { if (q.cross) q.both.forEach(z => b.last(z).classList.add('crossed')); live = false; setTimeout(() => { live = true; pass(q); }, quickly ? 0 : 450); } }, q);
    }
    i = 0; show(); requestAnimationFrame(room);
    return { destroy: () => { live = false; b.destroy(); }, async auto(look) { quickly = true; b.quick = true; for (let n = 0; live && n < 60; n++) { const o = tray.querySelector('[data-ok]'), q = st.beats[i]; if (look) { await new Promise(r => setTimeout(r, 40)); look(i); } if (o) o.click(); else if (q?.tap) for (const id of Object.keys(q.tap)) [...wrap.querySelectorAll('.hot')].find(e => e.dataset.id === id).click(); else if (q?.both) for (const id of q.both) [...wrap.querySelectorAll('.hot')].find(e => e.dataset.id === id)?.click(); await new Promise(r => setTimeout(r, 8)); } } };
  }
  /* a finished board, for the opening and the summary */
  function mount(host, w) { host.classList.add('w-still'); const b = board(host); b.quick = true; w.rows.forEach(r => b.row(r)); (w.arcs || []).forEach(a => b.arc(...a)); b.rows.querySelector('.live')?.classList.remove('live'); return { destroy: b.destroy }; }
  root.VzWay = { play, mount };
})(window);
