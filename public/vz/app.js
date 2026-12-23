/* Vizy's shell: home, question from a book, class, teacher, settings. */
(function (root) {
  'use strict';
  const { fmt, esc } = root.VzText, store = root.VzStore, net = root.VzNet, S = root.VzStage, snd = root.VzSound, V = root.VzContent, T = root.VzTools;
  const app = document.getElementById('app'), byId = Object.fromEntries(V.lessons.map(l => [l.id, l]));
  const $ = (q, e = app) => e.querySelector(q), $$ = (q, e = app) => [...e.querySelectorAll(q)];
  let live = [], player = null, askDraft = { tags: [], image: '' };
  const done = () => store.get('done', {}), grade = () => store.get('grade', 0);
  const cls = () => store.get('class', null);
  const locked = id => { const c = cls(); return !!(c && Array.isArray(c.open) && c.grade === byId[id]?.grade && !c.open.includes(id)); };
  const list = g => V.lessons.filter(l => l.grade === (g || grade()));
  const status = l => { const d = done()[l.id]; return !d ? 'new' : d.f ? 'done' : 'mid'; };
  const nextFor = g => { const L = list(g).filter(l => !locked(l.id)); return L.find(l => status(l) === 'mid') || L.find(l => status(l) === 'new') || null; };
  const go = h => { location.hash = h; };
  const ICON = {
    home: '<path d="M4 11 12 4l8 7v9h-5.500v-5.500h-5V20H4z"/>', ask: '<path d="M5 4h11l3 3v13H5z"/><path d="M9.500 10a2.500 2.500 0 1 1 3.500 2.300c-.7.4-1 .8-1 1.700"/><path d="M12 17v.1"/>',
    class: '<circle cx="8.500" cy="9" r="3"/><circle cx="16" cy="10" r="2.500"/><path d="M3 19c0-3.500 2.500-5 5.500-5s5.500 1.500 5.500 5M15 15c3-.4 6 .8 6 4"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200"/>'
  };
  const ic = n => `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true">${ICON[n]}</svg>`;
  const PH = root.VzPhotos || {};
  const photo = k => PH[k] ? `<div class="ph" style="background-image:url(vz/photos/${k}.jpg)">${PH[k].svg ? `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${PH[k].svg}</svg>` : ''}</div>` : '';
  function toast(t) { let e = document.getElementById('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3600); }
  function clean() { live.forEach(m => m.destroy?.()); live = []; player?.destroy(); player = null; root.VzVoice.stop(); }
  const thumb = (el, sc) => { requestAnimationFrame(() => { if (el.isConnected) live.push(S.mount(el, sc, { mini: 1 })); }); };

  function frame(tab, html, cls2 = '') {
    clean(); app.className = 'page ' + cls2;
    app.innerHTML = `<div class="scroll">${html}</div><nav class="tabs" aria-label="ניווט">${[['', 'home', 'בית'], ['question', 'ask', 'שאלה מהספר'], ['class', 'class', 'הכיתה שלי']].map(([h, i, t]) => `<a href="#${h}" ${tab === i ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span></a>`).join('')}</nav>`;
  }
  const row = l => { const st = status(l), lk = locked(l.id), d = done()[l.id]; return `<button class="row ${st}${lk ? ' locked' : ''}" data-l="${l.id}" ${lk ? 'aria-disabled="true"' : ''}><span class="pic" data-th="${l.id}"></span><span class="r-t">${fmt(l.t)}</span><span class="r-s">${lk ? 'המורה עוד לא פתח/ה' : st === 'done' ? '<svg viewBox="0 0 30 24" class="tick" role="img" aria-label="הושלם"><path d="M3 13 11 21 27 3"/></svg>' : st === 'mid' ? `<span class="dots" role="img" aria-label="באמצע">${l.steps.map((_, i) => `<i class="${i < d.s ? 'on' : ''}"></i>`).join('')}</span>` : ''}</span></button>`; };
  const wireRows = () => { $$('[data-th]').forEach(e => thumb(e, { ...byId[e.dataset.th].s, read: null, drag: null })); $$('[data-l]').forEach(b => b.onclick = () => b.classList.contains('locked') ? toast('השיעור הזה ייפתח כשהמורה יפתח אותו.') : go('lesson/' + b.dataset.l)); };

  /* ---------- first visit ---------- */
  function welcome() {
    clean(); app.className = 'welcome';
    app.innerHTML = `<div class="w-v" id="wv"></div><h1>היי, אני ויזי</h1><p>אני עוזר להבין מתמטיקה בעזרת ציורים שאפשר להזיז באצבע. כל שיעור לוקח בערך חמש דקות.</p><h2>באיזו כיתה אתם?</h2>
      <div class="w-g"><button class="btn big" data-g="9">כיתה ט׳</button><button class="btn big" data-g="11">כיתה י״א<small>4 יחידות</small></button></div>
      <button class="sw" id="wm" role="switch" aria-checked="true"><i></i><span>מוזיקת רקע</span></button>`;
    const v = new root.Vizy($('#wv')); v.walk(true); setTimeout(() => { v.walk(false); v.mood('happy', 2200); }, 1300);
    $('#wm').onclick = e => { const b = e.currentTarget; b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); };
    $$('[data-g]').forEach(b => b.onclick = () => { store.set('grade', Number(b.dataset.g)); snd.set('music', $('#wm').getAttribute('aria-checked') === 'true'); go(''); route(); });
  }

  /* ---------- home ---------- */
  function home() {
    if (!grade()) return welcome(); const g = grade(), n = nextFor(g), units = Object.entries(V.units).filter(([, u]) => u.grade === g), all = list(g), fin = all.filter(l => status(l) === 'done').length;
    const c = cls();
    frame('home', `<header class="h-top"><b class="logo">ויזי</b><div class="seg" role="group" aria-label="כיתה">${[[9, 'ט׳'], [11, 'י״א']].map(([v, t]) => `<button data-g="${v}" aria-pressed="${v === g}">${t}</button>`).join('')}</div><a class="icon" href="#settings" aria-label="הגדרות">${ic('gear')}</a></header>
      <section class="hero"><div class="hv" id="hv"></div><p class="hsay">${!Object.keys(done()).length ? 'מתחילים כאן, בשיעור הראשון.' : fin === all.length ? 'סיימתם את כל השיעורים. אפשר לחזור לכל אחד מהם.' : `סיימתם ${fin} מתוך ${all.length} שיעורים.`}</p></section>
      ${n ? `<button class="now" data-go="${n.id}">${photo(n.cover || V.units[n.unit].cover)}<span class="now-b"><span class="now-p" id="np"></span><span class="now-t"><small>${status(n) === 'mid' ? 'השיעור שהתחלתם' : n === all[0] ? 'השיעור הראשון' : 'השיעור הבא'}</small><strong>${fmt(n.t)}</strong><span class="btn">${status(n) === 'mid' ? 'להמשיך בשיעור' : 'להתחיל את השיעור'}</span></span></span></button>` : ''}
      <a class="askrow" href="#question">${ic('ask')}<span><b>נתקעתם בשאלה מהספר?</b>בוחרים ספר ועמוד ומקבלים עזרה להתחיל</span></a>
      ${c && Array.isArray(c.open) && c.grade === g ? `<p class="note">${esc(c.name)}: פתוחים ${c.open.length} שיעורים</p>` : ''}
      <h2 class="h2">כל השיעורים</h2><p class="sub">כדאי ללמוד לפי הסדר, אבל אפשר להיכנס לכל שיעור.</p>${units.map(([k, u]) => { const L = all.filter(l => l.unit === k); return `<section class="unit"><header>${photo(u.cover)}<h2>${u.t}</h2><span>${L.filter(l => status(l) === 'done').length} מתוך ${L.length}</span></header>${L.map(row).join('')}</section>`; }).join('')}`, 'homep');
    const v = new root.Vizy($('#hv')); $('#hv').onclick = () => { v.mood('happy', 1200); snd.fx('tap'); };
    if (n) { thumb($('#np'), { ...n.s, read: null, drag: null }); $('[data-go]').onclick = () => go('lesson/' + n.id); }
    $$('.seg button').forEach(b => b.onclick = () => { store.set('grade', Number(b.dataset.g)); home(); }); wireRows();
  }

  /* ---------- lesson ---------- */
  function lesson(id) {
    const l = byId[id]; if (!l) return go(''); if (locked(id)) { toast('השיעור הזה ייפתח כשהמורה יפתח אותו.'); return go(''); }
    clean(); const box = document.createElement('div'); app.className = 'play'; app.replaceChildren(box); const d = done(), prev = d[id] || { s: 0, f: 0 };
    const put = x => { const a = done(); a[id] = { ...(a[id] || {}), ...x, n: l.steps.length }; store.set('done', a); };
    player = root.VzLesson.play(box, l, {
      resume: prev.f || prev.s >= l.steps.length ? 0 : prev.s, step(n) { if (!done()[id]?.f) put({ s: n }); }, finish(first) { put({ s: l.steps.length, f: Math.max(1, first, done()[id]?.f || 0) }); sync(); dispatchEvent(new CustomEvent('vizy:progress', { detail: { type: 'activity', lesson: id, id: 'done' } })); return root.VizyPlaytime?.getSeconds?.() || 0; },
      exit() { sync(); go(''); }, open(x) { go('lesson/' + x); }, nextLesson: () => { const L = list(l.grade), i = L.indexOf(l); return L.slice(i + 1).find(x => status(x) !== 'done' && !locked(x.id)) || null; }
    });
  }

  /* ---------- choosing a book: series, then part ---------- */
  const OTHER = '*';
  function bookField(value, grades) {
    const f = T.findBook(value), extra = [...new Set(store.get('bank', []).map(e => e.book))].filter(b => b && !T.findBook(b)), free = value && !f && !extra.includes(value), cur = f ? f.b.s : free ? OTHER : value;
    const opt = (v, t) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(t)}</option>`, books = T.BOOKS.filter(b => grades.includes(b.g) || (f && f.b === b));
    const groups = [...new Set([...grades, ...books.map(b => b.g)])];
    return `<div class="bookf"><label>ספר<select name="series"><option value="">בחירת ספר</option>${groups.map(g => `<optgroup label="${T.GROUPS[g]}">${books.filter(b => b.g === g).map(b => opt(b.s, b.s)).join('')}</optgroup>`).join('')}${extra.length ? `<optgroup label="ספרים נוספים במאגר">${extra.map(b => opt(b, b)).join('')}</optgroup>` : ''}${opt(OTHER, 'ספר אחר')}</select></label><div class="parts"></div><label class="other"${free ? '' : ' hidden'}>שם הספר והחלק<input name="other" value="${free ? esc(value) : ''}" autocomplete="off" maxlength="80"></label><input type="hidden" name="book" value="${esc(value || '')}"></div>`;
  }
  function wireBook(f, changed = () => {}) {
    const box = $('.parts', f), sel = f.series, other = $('.other', f), set = v => { f.book.value = v; f.book.refill?.(); changed(v); };
    const parts = () => {
      const b = T.BOOKS.find(b => b.s === sel.value); other.hidden = sel.value !== OTHER;
      box.innerHTML = b && b.p ? `<fieldset class="chips"><legend>${b.w || 'חלק'}</legend>${b.p.map(x => `<button type="button" class="chip" data-b="${esc(T.partName(b, x))}" aria-pressed="${f.book.value === T.partName(b, x)}">${x[0]}${x[1] ? `<small>${x[1]}</small>` : ''}</button>`).join('')}</fieldset>` : '';
      $$('[data-b]', box).forEach(c => c.onclick = () => { snd.fx('tap'); $$('[data-b]', box).forEach(o => o.setAttribute('aria-pressed', o === c)); set(c.dataset.b); });
    };
    sel.onchange = () => { set(sel.value === OTHER ? f.other.value.trim() : sel.value); parts(); if (sel.value === OTHER) f.other.focus(); };
    f.other.oninput = () => set(f.other.value.trim()); parts();
  }
  const placeField = (b, none = 'לא בטוח') => `<div class="two"><label>עמוד<select name="page" data-v="${esc(b.page)}"></select></label><label>שאלה<select name="num"><option value="">${none}</option>${nums(150, b.num)}</select></label></div><div class="known chips"></div>`;
  const nums = (n, v) => (v && !(Number(v) >= 1 && Number(v) <= n) ? `<option selected>${esc(v)}</option>` : '') + Array.from({ length: n }, (_, i) => `<option${String(i + 1) === String(v) ? ' selected' : ''}>${i + 1}</option>`).join('');
  function wirePlace(f, changed) {
    const fill = () => {
      const v = f.page.value || f.page.dataset.v || ''; f.page.innerHTML = '<option value="">בחירה</option>' + nums(T.pagesOf(f.book.value), v); f.page.dataset.v = '';
      const box = $('.known', f); if (!box || f.id !== 'bk') return;
      const L = store.get('bank', []).filter(e => e.book === f.book.value).sort((a, z) => a.page - z.page || a.num - z.num); box.innerHTML = L.length ? '<p class="sub">שאלות שכבר יש להן עזרה:</p>' + L.map((e, i) => `<button type="button" class="chip" data-e="${i}">עמ׳ ${esc(e.page)}${e.num ? ', שאלה ' + esc(e.num) : ''}</button>`).join('') : '';
      $$('[data-e]', box).forEach(b => b.onclick = () => { const e = L[b.dataset.e]; f.page.value = e.page; if (![...f.num.options].some(o => o.value === e.num)) f.num.add(new Option(e.num, e.num)); f.num.value = e.num; changed(); f.requestSubmit(); });
    };
    fill(); f.page.onchange = f.num.onchange = changed; f.book.refill = fill;
  }
  const partMissing = v => `בחרו גם ${T.findBook(v).b.w || 'חלק'}. בכל אחד מספרי העמודים אחרים.`;

  /* ---------- a question from a book ---------- */
  function question() {
    const g = grade() || 9, P = T.PHRASES.filter(p => p.g.includes(g)), cats = [...new Set(P.map(p => p.c))], b = store.get('book', { book: '', page: '', num: '' });
    frame('ask', `<header class="p-top"><h1>שאלה מהספר</h1><p>כאן לא מקבלים פתרון. מקבלים עזרה להבין את השאלה ולהתחיל לבד.</p></header>
      <h2 class="h2">1. מצאו את השאלה</h2>
      <form class="card" id="bk">${bookField(b.book, g === 11 ? [11, 10, 12] : [9])}
        ${placeField(b)}<button class="btn">חיפוש השאלה</button><div id="hit" role="status"></div></form>
      <h2 class="h2">2. לא מצאתם? מה כתוב בשאלה?</h2><p class="sub">סמנו את מה שמופיע בשאלה, ולמטה יופיעו הסבר ושיעורים מתאימים.</p>
      ${cats.map(c => `<fieldset class="chips"><legend>${c}</legend>${P.filter(p => p.c === c).map(p => `<button type="button" class="chip" data-p="${T.PHRASES.indexOf(p)}" aria-pressed="${askDraft.tags.includes(T.PHRASES.indexOf(p))}">${fmt(p.t)}</button>`).join('')}</fieldset>`).join('')}
      <div id="kit" aria-live="polite"></div>
      <h2 class="h2">3. עדיין תקועים? שלחו לחגי</h2><section class="card" id="send"><p class="sub">חגי הוא המורה שבנה את ויזי. צלמו רק את השאלה, בלי שמות ופנים. התשובה תופיע כאן, בעמוד הזה.</p><div id="prev"></div>
        <div class="two"><label class="btn ghost">צילום<input type="file" accept="image/*" capture="environment" hidden data-f></label><label class="btn ghost">מהגלריה<input type="file" accept="image/*" hidden data-f></label></div>
        <label>מה לא ברור?<textarea id="qt" rows="3" maxlength="1500" placeholder="למשל: לא הבנתי מה זה משיק">${esc(store.get('qt', ''))}</textarea></label><button class="btn" id="qs">שליחה לחגי</button><div id="mine"></div></section>`);
    const kit = () => {
      const chosen = askDraft.tags.map(i => T.PHRASES[i]).filter(p => p.g.includes(g)), score = {}; chosen.forEach(p => p.l.filter(id => byId[id].grade <= g).forEach((id, i) => score[id] = (score[id] || 0) + 3 - Math.min(2, i) + (byId[id].grade === g ? .5 : 0)));
      const best = Object.keys(score).sort((a, z) => score[z] - score[a]).slice(0, 3);
      $('#kit').innerHTML = chosen.length ? `<h2 class="h2">מה זה אומר</h2><ul class="means">${chosen.map(p => `<li><b>${fmt(p.t)}</b>${fmt(p.m)}</li>`).join('')}</ul><h2 class="h2">שיעורים שיעזרו</h2>${best.map(id => row(byId[id])).join('')}` : ''; wireRows();
    };
    $$('.chip').forEach(c => c.onclick = () => { const i = Number(c.dataset.p), on = askDraft.tags.includes(i); askDraft.tags = on ? askDraft.tags.filter(x => x !== i) : [...askDraft.tags, i]; c.setAttribute('aria-pressed', !on); snd.fx('tap'); kit(); }); kit();
    const f = $('#bk'), keep = () => store.set('book', { book: f.book.value.trim(), page: f.page.value.trim(), num: f.num.value.trim() }); wireBook(f, () => { $('#hit').innerHTML = ''; keep(); }); wirePlace(f, keep);
    f.onsubmit = async e => {
      e.preventDefault(); const q = store.get('book', {}), out = $('#hit'); if (!q.book || !q.page) { out.innerHTML = '<p>בחרו ספר וכתבו מספר עמוד.</p>'; return; } if (T.needsPart(q.book)) { out.innerHTML = `<p>${partMissing(q.book)}</p>`; return; } out.innerHTML = '<p>מחפשים…</p>';
      try { store.set('bank', (await net.call('bank')).items); } catch { }
      const norm = s => String(s || '').replace(/["'׳״\s]/g, ''), bank = store.get('bank', []).filter(x => norm(x.book) === norm(q.book) && norm(x.page) === norm(q.page)), hit = bank.find(x => norm(x.num) === norm(q.num)) || bank.find(x => !x.num);
      out.innerHTML = hit ? `<p class="hint">${fmt(esc(hit.hint || 'השיעורים האלה יעזרו לכם להתחיל:'))}</p>${hit.lessons.filter(i => byId[i]).map(i => row(byId[i])).join('')}` : '<p>השאלה הזאת עוד לא נמצאת אצלנו. המשיכו לשלב 2 וסמנו מה כתוב בה.</p>'; wireRows();
    };
    const prev = () => { $('#prev').innerHTML = askDraft.image ? '<div class="shot"><img alt="הצילום שיישלח" src="' + askDraft.image + '"><button class="icon" aria-label="הסרת הצילום">✕</button></div>' : ''; const x = $('#prev button'); if (x) x.onclick = () => { askDraft.image = ''; prev(); }; }; prev();
    $$('[data-f]').forEach(i => i.onchange = async () => { const file = i.files[0]; i.value = ''; if (!file) return; try { askDraft.image = await shrink(file); prev(); } catch { toast('לא הצלחנו לפתוח את התמונה הזאת.'); } });
    $('#qt').oninput = e => store.set('qt', e.target.value);
    $('#qs').onclick = async e => { const btn = e.currentTarget, q = store.get('book', {}); if (!$('#qt').value.trim() && !askDraft.image && !(q.book && q.page)) return toast('כתבו כמה מילים או צרפו צילום.'); btn.disabled = true; try { await net.call('ask', { ...dev(), grade: g, text: $('#qt').value, image: askDraft.image, ...q }); askDraft.image = ''; store.set('qt', ''); $('#qt').value = ''; prev(); toast('השאלה נשלחה. התשובה תופיע כאן.'); store.set('asked', true); mine(); } catch (x) { toast(net.message(x)); } btn.disabled = false; };
    net.call('bank').then(r => { store.set('bank', r.items); if (f.isConnected) f.book.refill?.(); }).catch(() => { });
    const mine = async () => { if (!store.get('asked', false)) return; try { const r = await net.call('mine', dev()); if ($('#mine')) { $('#mine').innerHTML = r.items.length ? '<h2>השאלות שלי</h2>' + r.items.map(q => `<article class="q"><p>${esc(q.text || (q.book ? q.book + ', עמוד ' + q.page : 'צילום'))}</p>${q.status === 'answered' ? `<p class="hint">${fmt(esc(q.note || ''))}</p>${(q.lessons || []).filter(i => byId[i]).map(i => row(byId[i])).join('')}` : '<small>מחכה לחגי</small>'}</article>`).join('') : ''; wireRows(); } } catch { } }; mine();
  }
  const dev = () => { const d = net.device(); return { device: d.id, key: d.key }; };
  async function shrink(file) {
    const url = URL.createObjectURL(file), im = new Image(); im.src = url; await im.decode(); let W = 1400, q = .72, out;
    do { const k = Math.min(1, W / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); W *= .8; q = Math.max(.5, q - .06); } while (out.length > 500000 && W > 300); URL.revokeObjectURL(url); return out;
  }

  /* ---------- class (student) ---------- */
  function classPage() {
    const c = cls();
    frame('class', c ? `<header class="p-top"><h1>${esc(c.name)}</h1><p>נכנסתם בתור ${esc(c.nick)}</p></header>${Array.isArray(c.open) ? (c.open.length ? c.open.filter(i => byId[i]).map(i => row(byId[i])).join('') : '<p class="note">המורה עוד לא פתח/ה שיעורים.</p>') : '<p class="note">כל השיעורים פתוחים. ההתקדמות נשלחת למורה.</p>' + (nextFor(c.grade) ? row(nextFor(c.grade)) : '')}<button class="link" id="leave">יציאה מהכיתה</button><a class="link" href="#teacher">אני מורה</a>`
      : `<header class="p-top"><h1>מצטרפים לכיתה</h1><p>קיבלתם קוד מהמורה? כתבו אותו כאן. אין לכם קוד? אפשר ללמוד הכול גם בלי כיתה.</p></header><form class="card" id="jn"><label>קוד כיתה<input name="code" class="code" dir="ltr" maxlength="6" autocapitalize="characters" autocomplete="off" required></label><label>כינוי שהמורה יזהה<input name="nick" maxlength="20" required autocomplete="off"></label><p class="sub">רק המורה רואה את הכינוי ואת ההתקדמות.</p><button class="btn">הצטרפות</button></form><a class="link" href="#teacher">אני מורה</a>`);
    wireRows();
    const f = $('#jn'); if (f) f.onsubmit = async e => { e.preventDefault(); const b = $('.btn', f); b.disabled = true; try { const r = await net.call('classJoin', { ...dev(), code: f.code.value, nick: f.nick.value }); store.set('class', { ...r, nick: f.nick.value.trim() }); store.set('grade', r.grade); await sync(); classPage(); } catch (x) { toast(net.message(x)); b.disabled = false; } };
    if (c) { $('#leave').onclick = async () => { try { await net.call('classLeave', { ...dev(), code: c.code }); } catch { } store.set('class', null); classPage(); }; }
  }
  async function sync() { const c = cls(); if (!c) return; try { const r = await net.call('classSync', { ...dev(), code: c.code, done: done() }), old = JSON.stringify(c.open); store.set('class', { ...c, ...r }); return old !== JSON.stringify(r.open); } catch (e) { if (e.message === 'no_class') { store.set('class', null); toast('הכיתה נסגרה.'); return true; } } }

  /* ---------- teacher ---------- */
  function teacher() {
    const mine = store.get('classes', []);
    frame('class', `<header class="p-top"><h1>אזור המורה</h1><p>פותחים כיתה, שולחים לתלמידים את הקוד, ורואים מי סיים איזה שיעור.</p></header>${mine.map((c, i) => `<button class="row plain" data-c="${i}"><span class="r-t">${esc(c.name)}</span><span class="r-s" dir="ltr">${esc(c.code)}</span></button>`).join('')}
      <form class="card" id="nc"><h2>כיתה חדשה</h2><label>שם הכיתה<input name="name" maxlength="40" required placeholder="למשל: י״א 3"></label><label>שכבה<select name="grade"><option value="9">ט׳</option><option value="11">י״א, 4 יחידות</option></select></label><button class="btn">יצירת קוד</button></form>
      <details class="card"><summary>פתיחת כיתה קיימת במכשיר הזה</summary><form id="oc"><label>קוד כיתה<input name="code" class="code" dir="ltr" maxlength="6" required></label><label>קוד מורה<input name="key" dir="ltr" required></label><button class="btn ghost">פתיחה</button></form></details><a class="link" href="#inbox">תיבת השאלות של חגי</a>`);
    $$('[data-c]').forEach(b => b.onclick = () => go('manage/' + mine[b.dataset.c].code));
    const add = c => { store.set('classes', [c, ...store.get('classes', []).filter(x => x.code !== c.code)]); go('manage/' + c.code); };
    $('#nc').onsubmit = async e => { e.preventDefault(); const f = e.target; try { add(await net.call('classCreate', { name: f.name.value, grade: f.elements.grade.value })); } catch (x) { toast(net.message(x)); } };
    $('#nc').elements.grade.value = grade() || 9;
    $('#oc').onsubmit = async e => { e.preventDefault(); const f = e.target, d = { code: f.code.value.toUpperCase(), teacherKey: f.key.value.trim() }; try { const r = await net.call('classView', d); add({ ...d, name: r.name }); } catch (x) { toast(net.message(x)); } };
  }
  async function manage(code) {
    const c = store.get('classes', []).find(x => x.code === code); if (!c) return go('teacher'); frame('class', `<header class="p-top"><h1>${esc(c.name)}</h1></header><p class="note">טוענים…</p>`);
    let r; try { r = await net.call('classView', c); } catch (x) { $('.note').textContent = net.message(x); return; }
    const L = list(r.grade), st = r.students.sort((a, b) => a.nick.localeCompare(b.nick, 'he'));
    frame('class', `<header class="p-top"><h1>${esc(r.name)}</h1></header><section class="card codebox"><p>הקוד לתלמידים</p><b dir="ltr">${esc(code)}</b><button class="btn ghost" id="sh">שיתוף הקוד</button><details><summary>קוד מורה, לשמירה</summary><p class="sub">מאפשר לנהל את הכיתה ממכשיר אחר. לא לתת לתלמידים.</p><code dir="ltr">${esc(c.teacherKey)}</code></details></section>
      <h2 class="h2">מה פתוח</h2><button class="sw" id="allo" role="switch" aria-checked="${r.open === null}"><i></i><span>כל השיעורים פתוחים</span></button><div id="ol" ${r.open === null ? 'hidden' : ''}>${L.map(l => `<button class="sw" role="switch" data-o="${l.id}" aria-checked="${r.open === null || r.open.includes(l.id)}"><i></i><span>${fmt(l.t)}</span></button>`).join('')}</div>
      <h2 class="h2">תלמידים (${st.length})</h2>${st.length ? st.map(s => { const k = L.filter(l => s.done?.[l.id]?.f).length, m = L.filter(l => s.done?.[l.id] && !s.done[l.id].f); return `<details class="stu"><summary><b>${esc(s.nick)}</b><span class="meter" role="img" aria-label="${k} מתוך ${L.length}"><i style="width:${k / L.length * 100}%"></i></span><span>${k}</span></summary><p>${k ? 'סיים/ה: ' + L.filter(l => s.done[l.id]?.f).map(l => fmt(l.t)).join(', ') : 'עוד לא סיים/ה שיעור.'}</p>${m.length ? `<p>באמצע: ${m.map(l => fmt(l.t)).join(', ')}</p>` : ''}<button class="link" data-rm="${s.id}">הסרה מהכיתה</button></details>`; }).join('') : '<p class="note">תלמידים יופיעו כאן אחרי שיקלידו את הקוד.</p>'}<button class="link danger" id="del">מחיקת הכיתה</button><a class="link" href="#teacher">חזרה</a>`);
    $('#sh').onclick = async () => { const t = `הצטרפו לכיתה "${r.name}" בוויזי. קוד: ${code}\nhttps://math-visual-app-pi.vercel.app/#class`; try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('הועתק.'); } } catch { } };
    const save = async open => { try { await net.call('classOpen', { ...c, open }); } catch (x) { toast(net.message(x)); manage(code); } };
    $('#allo').onclick = e => { const on = e.currentTarget.getAttribute('aria-checked') !== 'true'; e.currentTarget.setAttribute('aria-checked', on); $('#ol').hidden = on; if (!on) $$('[data-o]').forEach(b => b.setAttribute('aria-checked', false)); save(on ? null : []); };
    $$('[data-o]').forEach(b => b.onclick = () => { b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); save($$('[data-o]').filter(x => x.getAttribute('aria-checked') === 'true').map(x => x.dataset.o)); });
    $$('[data-rm]').forEach(b => twice(b, 'הקישו שוב להסרה', async () => { try { await net.call('classRemove', { ...c, student: b.dataset.rm }); manage(code); } catch (x) { toast(net.message(x)); } }));
    twice($('#del'), 'הקישו שוב למחיקה סופית', async () => { try { await net.call('classDelete', c); store.set('classes', store.get('classes', []).filter(x => x.code !== code)); go('teacher'); } catch (x) { toast(net.message(x)); } });
  }
  function twice(b, t, fn) { let n = 0; const o = b.textContent; b.onclick = () => { if (n++) return fn(); b.textContent = t; setTimeout(() => { n = 0; if (b.isConnected) b.textContent = o; }, 4000); }; }

  /* ---------- Haggai's inbox and book bank ---------- */
  const picker = (sel = []) => [9, 11].map(g => `<fieldset class="chips"><legend>${g === 9 ? 'ט׳' : 'י״א'}</legend>${list(g).map(l => `<button type="button" class="chip" data-k="${l.id}" aria-pressed="${sel.includes(l.id)}">${fmt(l.t)}</button>`).join('')}</fieldset>`).join('');
  const wirePick = e => $$('[data-k]', e).forEach(b => b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true')), picked = e => $$('[data-k][aria-pressed=true]', e).map(b => b.dataset.k);
  async function inbox() {
    const admin = store.get('admin', '');
    if (!admin) { frame('class', `<header class="p-top"><h1>תיבת השאלות</h1></header><form class="card" id="ad"><label>הקוד הסודי של חגי<input name="k" type="password" required autocomplete="current-password"></label><button class="btn">כניסה</button></form>`); $('#ad').onsubmit = async e => { e.preventDefault(); const k = e.target.k.value; try { await net.call('inbox', { admin: k }); store.set('admin', k); inbox(); } catch (x) { toast(net.message(x)); } }; return; }
    let r, bank; try { [r, bank] = await Promise.all([net.call('inbox', { admin }), net.call('bank')]); } catch (x) { if (x.message === 'bad_key') { store.set('admin', ''); return inbox(); } return frame('class', `<p class="note">${net.message(x)}</p>`); }
    store.set('bank', bank.items);
    frame('class', `<header class="p-top"><h1>תיבת השאלות</h1><p>${r.items.filter(q => q.status === 'new').length} מחכות לתשובה</p></header>${r.items.map((q, i) => `<details class="card inq" data-i="${i}"><summary><b>${q.status === 'new' ? 'חדשה' : 'נענתה'}</b> ${esc((q.book ? q.book + (q.page ? ', עמ׳ ' + q.page : '') + (q.num ? ', שאלה ' + q.num : '') + '. ' : '') + (q.text || 'צילום')).slice(0, 110)}</summary><p>${esc(q.text)}</p>${q.photo ? '<button class="btn ghost" data-ph>הצגת הצילום</button>' : ''}<label>רמז או הכוונה<textarea rows="3" maxlength="1500">${esc(q.note || '')}</textarea></label><p class="sub">אילו שיעורים יעזרו?</p>${picker(q.lessons)}<label class="ck"><input type="checkbox" ${q.book && q.page && !T.needsPart(q.book) ? 'checked' : 'disabled'}> להוסיף למאגר הספרים</label><button class="btn" data-an>שליחת תשובה</button><button class="link danger" data-qd>מחיקה</button></details>`).join('') || '<p class="note">אין שאלות.</p>'}
      <form class="card" id="bf"><h2>הוספת שאלה מספר</h2><p class="sub">תלמיד שיחפש את השאלה הזאת יקבל את הרמז ואת השיעורים שתבחרו.</p>${bookField(store.get('bankBook', ''), [9, 11, 10, 12])}${placeField({ page: store.get('bankPage', ''), num: '' }, 'כל העמוד')}<label>רמז<textarea name="hint" rows="2" maxlength="400"></textarea></label><p class="sub">אילו שיעורים יעזרו?</p>${picker()}<button class="btn">שמירה</button></form>
      <h2 class="h2">שאלות שכבר הוספתם (${bank.items.length})</h2>${bank.items.map((b, i) => `<div class="row plain"><span class="r-t">${esc(b.book)}, עמ׳ ${esc(b.page)}${b.num ? ', שאלה ' + esc(b.num) : ''}</span><button class="link danger" data-bd="${i}">מחיקה</button></div>`).join('')}<button class="link" id="out">יציאה</button>`);
    $$('.inq').forEach(e => { const q = r.items[e.dataset.i]; wirePick(e); const p = $('[data-ph]', e); if (p) p.onclick = async () => { try { const x = await net.call('photo', { admin, id: q.id }), im = new Image(); im.src = x.image; im.className = 'full'; im.alt = 'צילום השאלה'; p.replaceWith(im); } catch (x) { toast(net.message(x)); } };
      $('[data-an]', e).onclick = async () => { const lessons = picked(e), note = $('textarea', e).value; try { await net.call('answer', { admin, id: q.id, note, lessons }); if ($('input[type=checkbox]', e).checked && lessons.length) await net.call('bankSave', { admin, book: q.book, page: q.page, num: q.num, hint: note, lessons }); toast('התשובה נשלחה.'); inbox(); } catch (x) { toast(net.message(x)); } };
      twice($('[data-qd]', e), 'הקישו שוב למחיקה', async () => { try { await net.call('questionDelete', { admin, id: q.id }); inbox(); } catch (x) { toast(net.message(x)); } }); });
    const f = $('#bf'); wirePick(f); wireBook(f, v => store.set('bankBook', v)); wirePlace(f, () => store.set('bankPage', f.page.value)); f.onsubmit = async e => { e.preventDefault(); const lessons = picked(f); if (!f.book.value) return toast('בחרו ספר.'); if (!f.page.value) return toast('בחרו עמוד.'); if (T.needsPart(f.book.value)) return toast(partMissing(f.book.value)); if (!lessons.length) return toast('בחרו לפחות שיעור אחד.'); try { await net.call('bankSave', { admin, book: f.book.value, page: f.page.value, num: f.num.value, hint: f.hint.value, lessons }); toast('נשמר.'); inbox(); } catch (x) { toast(net.message(x)); } };
    $$('[data-bd]').forEach(b => twice(b, 'שוב?', async () => { try { await net.call('bankDelete', { admin, ...bank.items[b.dataset.bd] }); inbox(); } catch (x) { toast(net.message(x)); } })); $('#out').onclick = () => { store.set('admin', ''); go('teacher'); };
  }

  /* ---------- settings ---------- */
  function settings() {
    const sw = (k, t, s) => `<button class="sw" role="switch" data-s="${k}" aria-checked="${snd.on(k)}"><i></i><span>${t}<small>${s}</small></span></button>`;
    frame('', `<header class="p-top"><h1>הגדרות</h1></header><section class="card">${sw('music', 'מוזיקת רקע', 'שקטה, אפשר להמשיך לשמוע מוזיקה אחרת כשהיא כבויה')}${sw('fx', 'צלילים', 'כשמצליחים או טועים')}${sw('voice', 'ויזי מקריא', 'בקול העברי של הטלפון')}</section>
      <section class="card"><h2>פרטיות</h2><p>ההתקדמות נשמרת בטלפון. רק אם שולחים שאלה או מצטרפים לכיתה, משהו עולה לשרת.</p><a class="link" href="privacy.html">מדיניות הפרטיות</a><button class="link danger" id="wipe">מחיקת כל המידע שלי</button></section><section class="card"><h2>צילומים</h2><p class="sub">${Object.values(PH).map(p => esc(p.by || '')).filter(Boolean).join(' · ')}</p></section><p class="ver" id="ver"></p>`);
    $$('[data-s]').forEach(b => b.onclick = () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v); snd.set(b.dataset.s, v); if (b.dataset.s === 'voice' && v) root.VzVoice.say('היי, אני ויזי'); });
    twice($('#wipe'), 'הקישו שוב. זה מוחק הכול, גם מהשרת', async () => { if (store.get('asked', false) || cls()) { try { await net.call('forget', { ...dev(), code: cls()?.code }); } catch (x) { return toast('המידע בשרת לא נמחק: ' + net.message(x)); } } store.clear(); snd.music(); go(''); route(); toast('המידע נמחק.'); });
    fetch('version.json').then(r => r.json()).then(v => { if ($('#ver')) $('#ver').textContent = 'גרסה ' + v.app_version; }).catch(() => { });
  }

  function route() {
    const [p, a] = decodeURIComponent(location.hash.slice(1)).split('/'); if (!grade() && p !== 'lesson' && p !== 'class' && p !== 'teacher' && p !== 'inbox') return welcome();
    ({ '': home, lesson: () => lesson(a), question, requests: question, class: classPage, teacher, manage: () => manage(a), inbox, settings }[p] || home)(); if (p !== 'lesson') $('.scroll')?.scrollTo(0, 0);
  }
  addEventListener('hashchange', route); route(); sync().then(ch => { if (ch && !location.hash.startsWith('#lesson')) route(); });
  const Cap = root.Capacitor; if (Cap?.isNativePlatform?.()) { const A = Cap.Plugins?.App || Cap.registerPlugin?.('App'); A?.addListener?.('backButton', () => { if (location.hash.length > 1) go(''); else A.exitApp(); }); }
  else if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('service-worker.js').catch(() => { });
})(window);
