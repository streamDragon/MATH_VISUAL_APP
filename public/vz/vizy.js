/* Vizy himself: Haggai's blue character, redrawn as a rigged vector so he can
 * blink, talk, walk and react without video files. */
(function (root) {
  'use strict';
  let n = 0;
  const MOUTH = {
    smile: 'M88 121 Q100 131 112 121', talk: 'M88 117 Q100 113 112 117 Q113 136 100 136 Q87 136 88 117Z',
    happy: 'M82 116 Q100 121 118 116 Q117 141 100 141 Q83 141 82 116Z', think: 'M92 125 Q101 121 110 126', oops: 'M94 122 a6 7 0 1 0 12 0 a6 7 0 1 0 -12 0Z'
  };
  function svg(id) {
    return `<svg viewBox="0 0 200 250" class="vz" aria-hidden="true"><defs>
<radialGradient id="${id}s" cx=".42" cy=".3" r=".8"><stop offset="0" stop-color="#a9dcfb"/><stop offset=".6" stop-color="#74c0f4"/><stop offset="1" stop-color="#4b98e0"/></radialGradient>
<radialGradient id="${id}b" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#f0b5fb"/><stop offset="1" stop-color="#b25ad0"/></radialGradient>
<linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a685dc"/><stop offset="1" stop-color="#8159bd"/></linearGradient>
<radialGradient id="${id}e" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#5673ad"/><stop offset=".55" stop-color="#1c2748"/><stop offset="1" stop-color="#121a33"/></radialGradient></defs>
<ellipse class="vz-shadow" cx="100" cy="243" rx="46" ry="5" fill="#1b2a4a" opacity=".13"/>
<g class="vz-all" stroke="#2c5da6" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
<g class="vz-leg vz-leg-l"><path d="M74 212 h22 v22 q0 7 -8 7 h-12 q-9 0 -8 -9z" fill="url(#${id}s)"/></g>
<g class="vz-leg vz-leg-r"><path d="M104 212 h22 l6 20 q1 9 -8 9 h-12 q-8 0 -8 -7z" fill="url(#${id}s)"/></g>
<g class="vz-arm vz-arm-l"><path d="M66 160 Q46 170 41 192 L58 200 Q66 188 74 180Z" fill="url(#${id}h)" stroke="#5a3b92"/><circle cx="48" cy="200" r="10" fill="url(#${id}s)"/></g>
<g class="vz-arm vz-arm-r"><path d="M134 160 Q154 170 159 192 L142 200 Q134 188 126 180Z" fill="url(#${id}h)" stroke="#5a3b92"/><circle cx="152" cy="200" r="10" fill="url(#${id}s)"/></g>
<path d="M68 156 Q100 146 132 156 L136 211 Q136 221 126 221 H74 Q64 221 64 211Z" fill="url(#${id}h)" stroke="#5a3b92"/>
<path d="M80 221 l5 -20 h30 l5 20" fill="none" stroke="#6a479f" stroke-width="1.8"/>
<path d="M62 152 Q100 136 138 152 Q138 168 122 168 Q100 180 78 168 Q62 168 62 152Z" fill="#9674cf" stroke="#5a3b92"/>
<path d="M82 168 v17 M118 168 v14" stroke="#fff" stroke-width="4"/>
<path d="M80 167 Q100 186 120 167" fill="none" stroke="#9c6a35" stroke-width="2"/>
<path d="M100 180 l-12 24 q12 5 24 0z M100 189 l-5 9 h10z" fill="#eef3fa" fill-rule="evenodd" stroke="#8a9ab3" stroke-width="1.6"/>
<text x="124" y="190" font-size="17" font-weight="700" fill="#ffd84d" stroke="none" font-family="KaTeX_Main,serif">Σ</text>
<g class="vz-head">
<g class="vz-ant vz-ant-l"><path d="M62 44 L54 18 L61 15 L74 38Z" fill="#74c0f4"/><circle cx="55" cy="13" r="11.5" fill="url(#${id}b)" stroke="#8a3fae"/><circle cx="51" cy="9" r="3" fill="#fff" opacity=".75" stroke="none"/></g>
<g class="vz-ant vz-ant-r"><path d="M138 44 L146 18 L139 15 L126 38Z" fill="#74c0f4"/><circle cx="145" cy="13" r="11.5" fill="url(#${id}b)" stroke="#8a3fae"/><circle cx="141" cy="9" r="3" fill="#fff" opacity=".75" stroke="none"/></g>
<path d="M36 82 Q12 72 11 94 Q12 116 38 112Z" fill="url(#${id}s)"/><path d="M164 82 Q188 72 189 94 Q188 116 162 112Z" fill="url(#${id}s)"/>
<path d="M32 90 Q20 87 20 97 Q22 107 34 104Z" fill="#5a9fe0" stroke="none"/><path d="M168 90 Q180 87 180 97 Q178 107 166 104Z" fill="#5a9fe0" stroke="none"/>
<path d="M100 33 C146 33 170 62 170 96 C170 134 140 152 100 152 C60 152 30 134 30 96 C30 62 54 33 100 33Z" fill="url(#${id}s)"/>
<path d="M82 37 Q90 28 100 33 Q92 20 104 21 Q117 24 122 36 Q102 45 82 37Z" fill="#8fcff8"/>
<g class="vz-brow" fill="none" stroke="#2c5da6"><path d="M56 63 Q65 56 75 61"/><path d="M125 61 Q135 56 144 63"/></g>
<g class="vz-eyes"><ellipse cx="68" cy="92" rx="20" ry="22" fill="#fff"/><ellipse cx="132" cy="92" rx="20" ry="22" fill="#fff"/>
<g class="vz-look" stroke="none"><circle cx="70" cy="94" r="15" fill="url(#${id}e)"/><circle cx="130" cy="94" r="15" fill="url(#${id}e)"/><circle cx="75" cy="87" r="4.6" fill="#fff"/><circle cx="135" cy="87" r="4.6" fill="#fff"/><circle cx="65" cy="99" r="2" fill="#fff" opacity=".7"/><circle cx="125" cy="99" r="2" fill="#fff" opacity=".7"/></g></g>
<ellipse cx="50" cy="117" rx="9" ry="5.5" fill="#ff8fa8" opacity=".75" stroke="none"/><ellipse cx="150" cy="117" rx="9" ry="5.5" fill="#ff8fa8" opacity=".75" stroke="none"/>
<path class="vz-mouth" d="${MOUTH.smile}" fill="none"/>
</g></g></svg>`;
  }
  class Vizy {
    constructor(host) { this.host = host; host.classList.add('vizy'); host.innerHTML = svg('v' + (++n)); this.mood('smile'); }
    mouth(m) { const e = this.host.querySelector('.vz-mouth'); if (!e) return; e.setAttribute('d', MOUTH[m] || MOUTH.smile); e.setAttribute('fill', /talk|happy|oops/.test(m) ? '#a8324a' : 'none'); }
    mood(m, ms) { this.now = m; this.host.dataset.mood = m; this.mouth(m); clearTimeout(this.t); if (ms) this.t = setTimeout(() => this.mood('smile'), ms); }
    talk(on) { clearInterval(this.k); this.host.classList.toggle('talking', !!on); if (!on) return this.mouth(this.now); let i = 0; this.k = setInterval(() => { if (!this.host.isConnected) return clearInterval(this.k); this.mouth(['talk', 'smile', 'oops', 'talk', 'think'][i++ % 5]); }, 130); }
    walk(on) { this.host.classList.toggle('walking', !!on); }
  }
  root.Vizy = Vizy;
})(window);
