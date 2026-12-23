/* The lesson player: one question on screen, one thing to do, no scrolling. */
(function (root) {
  'use strict';
  const { fmt } = root.VzText, S = root.VzStage;
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const PRAISE = ['בדיוק.', 'ראיתם את זה.', 'יפה.', 'נכון.', 'זהו.'];
  const content = x => typeof x === 'string' ? fmt(x) : '';
  const VERD = [['must', 'חייב להיות', 'נובע מהנתונים'], ['maybe', 'תלוי', 'אפשר כך ואפשר אחרת'], ['no', 'לא יכול להיות', 'סותר את הנתונים']];
  const ROLE = { g: 'נתון', a: 'מה מחפשים' };

  function play(host, L, api) {
    let at = Math.min(api.resume || 0, L.steps.length - 1), vz = null, firstTry = 0, stages = [];
    const trail = [];
    host.className = 'lesson'; host.innerHTML = '';
    const top = h('header', 'l-top'), body = h('main', 'l-body'), foot = h('footer', 'l-foot');
    host.append(top, body, foot);
    const x = h('button', 'icon', '✕'); x.setAttribute('aria-label', 'יציאה מהשיעור'); x.onclick = () => api.exit(at);
    const bar = h('div', 'l-bar'); bar.setAttribute('role', 'progressbar'); bar.setAttribute('aria-valuemax', L.steps.length);
    L.steps.forEach(() => bar.append(h('i')));
    const spk = h('button', 'icon', '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9q3 3 0 6M18.5 6.500q5.500 5.500 0 11"/></svg>'); spk.setAttribute('aria-label', 'הקראת השאלה');
    spk.onclick = () => { root.VzSound.set('voice', true); say(L.steps[at]); };
    top.append(x, bar, spk);
    const vzHost = h('div', 'l-vizy'), bubble = h('div', 'l-say'), next = h('button', 'btn', 'ממשיכים');
    bubble.setAttribute('role', 'status'); bubble.setAttribute('aria-live', 'polite');
    vz = new root.Vizy(vzHost);
    const say = st => root.VzVoice.say((st.given ? st.given + '. ' : '') + st.q, vz);
    const tell = (t, mood, ms) => { bubble.innerHTML = fmt(t); vz.mood(mood || 'smile', ms); };

    function done(st, text) {
      host.classList.add('solved'); root.VzSound.fx('right'); root.VzParty(false);
      tell(text || PRAISE[at % PRAISE.length], 'happy'); if (st.n) trail.push(st.n);
      bar.children[at].className = 'on'; api.step(at + 1);
      next.hidden = false; next.focus({ preventScroll: true });
      root.VzVoice.say(text || PRAISE[at % PRAISE.length], vz);
    }
    const wrong = (f, st) => { root.VzSound.fx('no'); st._miss = (st._miss || 0) + 1; tell(f || 'עוד לא. הסתכלו שוב בציור.', 'think'); root.VzVoice.say(f || 'עוד לא. הסתכלו שוב.', vz); };

    function stage(parent, scene, opts = {}) {
      const box = h('div', 'l-stage'); parent.append(box);
      const canvas = h('div', 'l-canvas'); box.append(canvas);
      if (scene.read) { opts.readHost = box; }
      const sl = h('div', 'l-sliders'); if (Object.values(scene.params || {}).some(d => !d.hidden)) box.append(sl);
      opts.sliderHost = sl; const m = S.mount(canvas, scene, opts); stages.push(m); return m;
    }

    const KIND = {
      pick(st, area) {
        if (st.s) stage(area, st.s);
        const pics = st.o.some(o => o[0].s), long = st.o.some(o => typeof o[0] === 'string' && o[0].replace(/\$[^$]*\$/g, 'xxxxxx').length > 13);
        const g = h('div', 'opts' + (pics ? ' pics' : long ? ' long' : '')); g.dataset.n = st.o.length;
        shuffle(st.o).forEach(o => {
          const b = h('button', 'opt'); if (o[0].s) { const c = h('div', 'thumb'); b.append(c); b.setAttribute('aria-label', 'ציור'); requestAnimationFrame(() => stages.push(S.mount(c, o[0].s, { mini: 1 }))); } else b.innerHTML = content(o[0]);
          b.onclick = () => { if (host.classList.contains('solved') || b.disabled) return; if (o[1]) { b.classList.add('ok'); if (!st._miss) firstTry++; done(st, st.done); } else { b.classList.add('bad'); b.disabled = true; wrong(o[2], st); } };
          g.append(b);
        });
        area.append(g);
        if (!pics && [...g.children].some(b => b.scrollWidth > b.clientWidth + 1 || b.offsetHeight > 84)) g.classList.add('long');
      },
      do(st, area) {
        let t; const hint = () => { t = setTimeout(() => { if (!host.classList.contains('solved')) tell(st.hint, 'think'); }, 14000); }; hint();
        const m = stage(area, st.s, { onChange: (p, kind) => { clearTimeout(t); if (host.classList.contains('solved')) return; if (st.goal(p) && kind === 'end') { firstTry++; done(st, st.done); } else hint(); } });
        area.classList.add('hands'); if (m.p.seen) m.render();
        root.__vzStage = m; root.__vzStep = st;
      },
      tap(st, area) {
        const need = st.spots.filter(q => q.ok).length; let got = 0;
        stage(area, st.s, { spots: st.spots.map(q => ({ ...q })), onSpot: q => { if (q.state || host.classList.contains('solved')) return; if (q.ok) { q.state = 'ok'; got++; root.VzSound.fx('snap'); if (got === need) { if (!st._miss) firstTry++; done(st, st.done || 'מצאתם את כולן.'); } else tell('יש עוד.', 'happy'); } else { q.state = 'bad'; wrong(q.f, st); } } });
      },
      words(st, area) {
        const tgt = st.target || 'g', need = st.w.filter(w => w[1] === tgt).length; let got = 0;
        const p = h('p', 'words'), out = h('ul', 'found');
        st.w.forEach(w => { if (!w[1]) { p.append(...h('span', '', fmt(w[0])).childNodes); return; } const b = h('span', 'phrase', fmt(w[0])); b.tabIndex = 0; b.setAttribute('role', 'button'); b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } }; b.onclick = () => { if (b.classList.contains('hit')) return; if (w[1] === tgt) { b.classList.add('hit', 'r-' + w[1]); out.append(h('li', '', fmt(w[0]) + ' <b>' + fmt(w[2]) + '</b>')); root.VzSound.fx('snap'); if (++got === need) { if (!st._miss) firstTry++; done(st, 'תרגמתם מילים למתמטיקה. זה חצי מהדרך.'); } } else wrong('זה ' + ROLE[w[1]] + '. חפשו משהו אחר.', st); }; p.append(b); });
        area.append(p, out);
      },
      match(st, area) {
        const wrap = h('div', 'match'), A = h('div', 'col'), B = h('div', 'col'); let sel = null, left = st.p.length;
        const mk = (c, i, side) => { const b = h('button', 'opt m-item'); if (c.s) { b.classList.add('has-pic'); const q = h('div', 'thumb'); b.append(q); b.setAttribute('aria-label', 'ציור ' + (i + 1)); requestAnimationFrame(() => stages.push(S.mount(q, c.s, { mini: 1 }))); } else b.innerHTML = content(c); b.dataset.i = i; b.dataset.side = side; b.onclick = () => tap(b); return b; };
        const tap = b => { if (b.disabled) return; if (!sel || sel.dataset.side === b.dataset.side) { sel?.classList.remove('sel'); sel = b; b.classList.add('sel'); root.VzSound.fx('tap'); return; } if (sel.dataset.i === b.dataset.i) { const n = st.p.length - left + 1; [sel, b].forEach(e => { e.classList.remove('sel'); e.classList.add('ok', 'pair' + n); e.disabled = true; }); sel = null; root.VzSound.fx('snap'); if (!--left) { if (!st._miss) firstTry++; done(st, st.done || 'כל הזוגות נפגשו.'); } } else { const s0 = sel; s0.classList.remove('sel'); [s0, b].forEach(e => { e.classList.add('shake'); setTimeout(() => e.classList.remove('shake'), 400); }); sel = null; wrong(st.f || 'שני אלה לא מספרים את אותו סיפור. בדקו פרט אחד בכל פעם.', st); } };
        st.p.forEach((q, i) => A.append(mk(q[0], i, 'a'))); shuffle(st.p.map((q, i) => [q[1], i])).forEach(q => B.append(mk(q[0], q[1], 'b')));
        wrap.append(A, B); wrap.dataset.n = st.p.length; area.append(wrap);
      },
      verdict(st, area) {
        let i = 0; const claim = h('div', 'claim'), g = h('div', 'verdicts'); area.append(claim, g);
        const show = () => { claim.innerHTML = '<small>' + (i + 1) + ' מתוך ' + st.c.length + '</small>' + '<div>' + fmt(st.c[i][0]) + '</div>'; g.replaceChildren(...VERD.map(([k, t, sub]) => { const b = h('button', 'opt v-' + k, '<b>' + t + '</b><span>' + sub + '</span>'); b.onclick = () => { if (host.classList.contains('solved')) return; if (k === st.c[i][1]) { root.VzSound.fx('snap'); if (++i === st.c.length) { b.classList.add('ok'); if (!st._miss) firstTry++; done(st, 'הבחנתם בין מה שחייב לבין מה שרק אפשרי.'); } else { tell(PRAISE[i % 5] + ' ומה עם זה?', 'happy', 900); show(); } } else { b.classList.add('bad'); b.disabled = true; wrong(st.c[i][2], st); } }; return b; })); };
        show();
      }
    };

    function render() {
      stages.forEach(m => m.destroy()); stages = []; root.VzVoice.stop();
      const st = L.steps[at]; st._miss = 0; st.q ||= 'מה אפשר להסיק?'; host.classList.remove('solved'); next.hidden = true; host.dataset.kind = st.k;
      [...bar.children].forEach((b, i) => b.className = i < at ? 'on' : i === at ? 'now' : ''); bar.setAttribute('aria-valuenow', at);
      body.replaceChildren(); body.className = 'l-body';
      if (st.given) body.append(h('div', 'given' + (st.exam ? ' exam' : ''), fmt(st.given)));
      const q = h('h1', 'l-q', fmt(st.q)); body.append(q);
      const area = h('div', 'l-area'); body.append(area); KIND[st.k](st, area);
      tell(at === 0 ? L.hook : st.exam ? 'שאלה כמו במבחן. לא פותרים, רק רואים.' : { do: 'הידיים קודם. גררו ונסו.', tap: 'הקישו על הציור.', match: 'הקישו על שניים שמתאימים.', words: 'קראו לאט. הקישו על מילים.', verdict: 'חייב? תלוי? לא יכול?' }[st.k] || 'מה אתם רואים?', 'smile');
      say(st); body.scrollTop = 0;
      if (at === 0) { vz.walk(true); setTimeout(() => vz.walk(false), 1100); }
    }
    function finish() {
      stages.forEach(m => m.destroy()); stages = []; root.VzSound.fx('win'); root.VzParty(true);
      host.classList.remove('solved'); host.dataset.kind = 'end'; body.className = 'l-body end'; body.replaceChildren();
      body.append(h('h1', 'end-t', 'עכשיו זה שלכם'), h('p', 'end-s', L.t));
      const card = h('section', 'triad'); card.setAttribute('aria-label', 'אותו רעיון בשלוש דרכים');
      const pic = h('div', 't-pic'); card.append(h('p', 't-words', fmt(L.card.w)), pic, h('p', 't-alg', fmt(L.card.a))); body.append(card);
      requestAnimationFrame(() => stages.push(S.mount(pic, { ...L.card.s, drag: null, read: null }, { frozen: 1 })));
      if (trail.length) { const u = h('ul', 'trail'); trail.forEach(t => u.append(h('li', '', fmt(t)))); body.append(h('h2', '', 'מה גיליתם בדרך'), u); }
      const secs = api.finish(firstTry);
      if (secs > 0) { const a = h('a', 'link', 'הרווחתם דקת משחק: גולשים על גרף'); a.href = 'play.html?return=/learn.html'; body.append(a); }
      if (L.more) { const a = h('a', 'link', L.more[1]); a.href = L.more[0]; body.append(a); }
      tell(firstTry >= L.steps.length - 1 ? 'כמעט הכול בניסיון ראשון!' : 'עוד תמונה אחת בראש.', 'happy');
      const nx = api.nextLesson?.(); next.hidden = false; next.textContent = nx ? 'לשיעור הבא: ' + nx.t : 'למסך הבית';
      next.onclick = () => nx ? api.open(nx.id) : api.exit(0);
    }
    next.onclick = () => { if (at === L.steps.length - 1) finish(); else { at++; render(); } };
    foot.append(vzHost, bubble, next); render();
    return { destroy() { stages.forEach(m => m.destroy()); root.VzVoice.stop(); host.className = ''; host.innerHTML = ''; } };
  }
  root.VzLesson = { play };
})(window);
