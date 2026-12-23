/* Text, storage, sound, speech and network helpers shared by every screen. */
(function (root) {
  'use strict';
  /* ---------- text: "$...$" is maths, always left to right ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const cache = new Map();
  function tex(t) {
    if (cache.has(t)) return cache.get(t);
    let h; try { h = root.katex.renderToString(t, { throwOnError: false, output: 'html' }); } catch { h = esc(t); }
    h = '<bdi class="m" dir="ltr">' + h + '</bdi>'; if (cache.size > 900) cache.clear(); cache.set(t, h); return h;
  }
/* a prefix such as "ה־" and the full stop after a formula stay on its line */
  const fmt = s => String(s).replace(/([^\s$>]*־)?\$([^$]*)\$([.,:?!]*)/g, (_, pre, t, post) => pre || post ? '<span class="nb">' + (pre || '') + tex(t) + post + '</span>' : tex(t));
  const num = x => { const r = Math.round(x * 100) / 100; return String(Object.is(r, -0) ? 0 : r); };
  /* signed term: s(3) -> "+3", s(-3) -> "-3", s(0) -> "" ; c(1,'x') -> "x" */
  const s = (x, u = '') => { const r = Math.round(x * 100) / 100; if (!r) return ''; const a = Math.abs(r); return (r > 0 ? '+' : '-') + (a === 1 && u ? '' : a) + u; };
  const c = (x, u = '') => { const r = Math.round(x * 100) / 100; if (r === 1 && u) return u; if (r === -1 && u) return '-' + u; return r + u; };

  /* what a maths string sounds like in Hebrew */
  function spoken(str) {
    return String(str).split('$').map((x, i) => {
      if (!(i % 2)) return x.replace(/<[^>]+>/g, ' ').replace(/[״"]/g, '');
      return x.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, ' $1 חלקי $2 ').replace(/\\sqrt\{([^{}]*)\}/g, ' שורש $1 ')
        .replace(/f''/g, 'אף שתי תג ').replace(/f'/g, 'אף תג ').replace(/\bf\b/g, 'אף ').replace(/\bg\b/g, 'ג׳י ')
        .replace(/\^\{?2\}?/g, ' בריבוע ').replace(/\^\{?3\}?/g, ' בשלישית ').replace(/\\cdot|\\times/g, ' כפול ')
        .replace(/\\neq|\\ne/g, ' שונה מ ').replace(/\\leq?|≤/g, ' קטן או שווה ').replace(/\\geq?|≥/g, ' גדול או שווה ')
        .replace(/</g, ' קטן מ ').replace(/>/g, ' גדול מ ').replace(/=/g, ' שווה ').replace(/[-−]/g, ' מינוס ').replace(/\+/g, ' ועוד ')
        .replace(/x/g, ' איקס ').replace(/y/g, ' וואי ').replace(/\\sin/g, ' סינוס ').replace(/\\alpha/g, ' אלפא ').replace(/\\beta/g, ' בטא ').replace(/\\sigma/g, ' סיגמה ')
        .replace(/\\int/g, ' אינטגרל ').replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}_\\^]/g, ' ');
    }).join(' ').replace(/\s+/g, ' ').trim();
  }
  root.VzText = { esc, fmt, tex, num, s, c, spoken };

  /* ---------- storage ---------- */
  const KEY = 'vizy2_';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(KEY + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { } },
    clear() { try { Object.keys(localStorage).filter(k => k.startsWith(KEY)).forEach(k => localStorage.removeItem(k)); } catch { } }
  };
  root.VzStore = store;

  /* ---------- sound ---------- */
  let ctx = null, music = null;
  const AC = root.AudioContext || root.webkitAudioContext;
  const audio = () => { if (!AC) return null; ctx ||= new AC(); if (ctx.state === 'suspended') ctx.resume().catch(() => { }); return ctx; };
  function note(f, t, d, g = .06, type = 'triangle') {
    const a = audio(); if (!a) return; const o = a.createOscillator(), v = a.createGain(), at = a.currentTime + t;
    o.type = type; o.frequency.value = f; v.gain.setValueAtTime(.0001, at); v.gain.exponentialRampToValueAtTime(g, at + .012); v.gain.exponentialRampToValueAtTime(.0001, at + d); o.connect(v).connect(a.destination); o.start(at); o.stop(at + d + .02);
  }
  const FX = {
    tap: () => note(620, 0, .06, .03), right: () => { note(659, 0, .16); note(988, .09, .28); },
    no: () => { note(233, 0, .16, .05, 'sine'); }, snap: () => note(880, 0, .05, .035),
    win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * .1, .42, .055))
  };
  const sound = {
    on: k => store.get(k, { fx: true, music: false, voice: false }[k]),
    set(k, v) { store.set(k, v); if (k === 'music') sound.music(); if (k === 'voice' && !v) voice.stop(); },
    fx(n) { if (sound.on('fx')) try { FX[n]?.(); } catch { } if (n === 'right' || n === 'win') try { navigator.vibrate?.(n === 'win' ? [25, 40, 25] : 18); } catch { } },
    music() {
      if (sound.on('music') && !document.hidden) {
        if (!music) { music = new Audio('vz/music.mp3'); music.loop = true; music.volume = .22; }
        music.play().catch(() => { });
      } else music?.pause();
    }
  };
  document.addEventListener('visibilitychange', () => { sound.music(); if (document.hidden) voice.stop(); });
  document.addEventListener('pointerdown', () => sound.music(), { once: true });
  root.VzSound = sound;

  /* ---------- speech: the phone's own Hebrew voice ---------- */
  let turn = 0;
  const native = () => { const C = root.Capacitor; if (!C?.isNativePlatform?.()) return null; return C.Plugins?.TextToSpeech || (native.p ??= C.registerPlugin?.('TextToSpeech')); };
  const voice = {
    async say(text, vizy) {
      if (!sound.on('voice')) return; voice.stop(); const me = ++turn, words = spoken(text); if (!words) return;
      if (music) music.volume = .08;
      const end = () => { if (me !== turn) return; vizy?.talk(false); if (music) music.volume = .22; };
      try {
        if (native()) { vizy?.talk(true); await native().speak({ text: words, lang: 'he-IL', rate: 1, pitch: 1.15 }); end(); return; }
        if (!root.speechSynthesis) return end();
        const u = new SpeechSynthesisUtterance(words); u.lang = 'he-IL'; u.pitch = 1.15;
        const v = speechSynthesis.getVoices().find(x => /^(he|iw)/i.test(x.lang)); if (v) u.voice = v;
        u.onstart = () => { if (me === turn) vizy?.talk(true); }; u.onend = u.onerror = end; speechSynthesis.speak(u);
      } catch { end(); }
    },
    stop() { turn++; document.querySelectorAll('.vizy.talking').forEach(v => v.classList.remove('talking')); try { native() ? native().stop() : root.speechSynthesis?.cancel(); } catch { } if (music) music.volume = .22; }
  };
  root.VzVoice = voice;

  /* ---------- network: one endpoint, no accounts ---------- */
  const ORIGIN = 'https://math-visual-app-pi.vercel.app';
  const rnd = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
  const net = {
    device() { let d = store.get('device', null); if (!d) { d = { id: rnd(8), key: rnd(16) }; store.set('device', d); } return d; },
    async call(action, data = {}) {
      const base = root.Capacitor?.isNativePlatform?.() ? ORIGIN : '';
      let r; try { r = await fetch(base + '/api/vizy', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...data }), signal: AbortSignal.timeout(15000) }); } catch { throw Error('offline'); }
      let j = null; try { j = await r.json(); } catch { }
      if (!r.ok) throw Error(j?.error || (r.status === 404 ? 'not_ready' : 'server')); return j;
    },
    message(e) {
      return ({ offline: 'אין חיבור לרשת כרגע. נסו שוב כשהחיבור חוזר.', not_ready: 'השירות הזה עוד לא הופעל.', no_class: 'לא מצאנו כיתה עם הקוד הזה. בדקו אותו עם המורה.', bad_key: 'הקוד הסודי לא נכון.', too_many: 'נשלחו הרבה בקשות בזמן קצר. נסו שוב בעוד כמה דקות.', too_big: 'התמונה גדולה מדי. נסו לצלם מקרוב רק את השאלה.', empty: 'כתבו כמה מילים או צרפו צילום.' })[e.message] || 'משהו לא עבד. נסו שוב בעוד רגע.';
    }
  };
  root.VzNet = net;

  /* ---------- fireworks ---------- */
  root.VzParty = function (big) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.createElement('canvas'); cv.className = 'party'; document.body.append(cv);
    const dpr = Math.min(2, devicePixelRatio || 1), W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr, g = cv.getContext('2d');
    const cols = ['#ffd84d', '#7650b8', '#6ec1f5', '#dc3545', '#17875b', '#e58bf5'], P = [];
    const burst = (x, y, k) => { for (let i = 0; i < k; i++) { const a = Math.random() * 6.283, s = (2 + Math.random() * 9) * dpr; P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 3 * dpr, r: (3 + Math.random() * 4) * dpr, c: cols[i % 6], a: Math.random() * 6, l: 1 }); } };
    burst(W * .5, H * .4, big ? 70 : 34); if (big) { setTimeout(() => burst(W * .22, H * .3, 50), 260); setTimeout(() => burst(W * .8, H * .27, 50), 520); }
    const t0 = performance.now(); (function f(t) { g.clearRect(0, 0, W, H); for (const p of P) { p.x += p.vx; p.y += p.vy; p.vx *= .97; p.vy = p.vy * .97 + .22 * dpr; p.a += .12; p.l -= .011; if (p.l <= 0) continue; g.save(); g.globalAlpha = Math.min(1, p.l * 2); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); g.restore(); } if (t - t0 < (big ? 2300 : 1500)) requestAnimationFrame(f); else cv.remove(); })(t0);
  };
})(window);
