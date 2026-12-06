/* 포즈팝 — 생일·동물·엽기·교회·발렌타인 소품 추가 20종 (테마마다 4개씩 → 8개)
 * 기존 고급판과 같은 스타일: 흰 스티커 테두리 + 진한 외곽선 + 그라데이션·광택·질감.
 */
(function () {
  const INK = '#4a3f55';
  const { FONT } = window.PosePopArt;
  const r1 = (n) => Math.round(n * 10) / 10;

  // 흰 테두리 → 진한 외곽선(모든 조각을 굵게) → 색 채우기 순서라 바깥 윤곽만 남는다
  function hq(w, h, { defs = '', parts, details = '', halo = 8, line = 4.5, pre = '' }) {
    const geo = parts.map(([el]) => el + '/>').join('');
    const fills = parts.map(([el, fill, extra = '']) => `${el} fill="${fill}" ${extra}/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}"><defs>${defs}</defs>` + pre +
      `<g fill="#fff" stroke="#fff" stroke-width="${(halo + line) * 2}" stroke-linejoin="round" stroke-linecap="round">${geo}</g>` +
      `<g fill="${INK}" stroke="${INK}" stroke-width="${line * 2}" stroke-linejoin="round" stroke-linecap="round">${geo}</g>` +
      fills + details + `</svg>`;
  }
  function cloud(pts, k = 0.62) {
    let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], rr = r1(Math.hypot(b[0] - a[0], b[1] - a[1]) * k);
      d += `A${rr} ${rr} 0 0 1 ${r1(b[0])} ${r1(b[1])}`;
    }
    return d + 'Z';
  }
  const ellPts = (cx, cy, rx, ry, n, jit = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2, j = 1 + (i % 2 ? -jit : jit); return [cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]; });
  const glint = (x, y, s, o = 0.95) =>
    `<path d="M${x} ${y - s} C${x + s * .15} ${y - s * .15} ${x + s * .15} ${y - s * .15} ${x + s} ${y} C${x + s * .15} ${y + s * .15} ${x + s * .15} ${y + s * .15} ${x} ${y + s} C${x - s * .15} ${y + s * .15} ${x - s * .15} ${y + s * .15} ${x - s} ${y} C${x - s * .15} ${y - s * .15} ${x - s * .15} ${y - s * .15} ${x} ${y - s}Z" fill="#fff" opacity="${o}"/>`;
  const stops = (s) => s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  const lin = (id, x1, y1, x2, y2, s) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`;
  const rad = (id, cx, cy, r, s) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`;
  const GOLD = (id) => lin(id, '0', '0', '0', '1', [[0, '#fff1a8'], [.45, '#f4c443'], [1, '#c48a1c']]);
  const heartD = (cx, cy, s) => { const h = s * 0.9; return `M${r1(cx)} ${r1(cy + h * .45)} C${r1(cx - s * .7)} ${r1(cy - h * .05)} ${r1(cx - s * .42)} ${r1(cy - h * .62)} ${r1(cx)} ${r1(cy - h * .25)} C${r1(cx + s * .42)} ${r1(cy - h * .62)} ${r1(cx + s * .7)} ${r1(cy - h * .05)} ${r1(cx)} ${r1(cy + h * .45)}Z`; };
  const starD = (cx, cy, R, rot = 0) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2 + rot, rr = i % 2 ? R * 0.45 : R; return `${r1(cx + Math.cos(a) * rr)} ${r1(cy + Math.sin(a) * rr)}`; }).join(' L') + 'Z';
  const flowerD = (cx, cy, r) => cloud(ellPts(cx, cy, r, r, 5), 0.78);
  const txt = (x, y, size, fill, s, extra = '') => `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="900" text-anchor="middle" dominant-baseline="middle" fill="${fill}" stroke="${INK}" stroke-width="${size * 0.16}" paint-order="stroke" stroke-linejoin="round" ${extra}>${s}</text>`;

  const PROPS = {
    // ===================== 생일 =====================
    tiara: { w: 240, h: 132, svg: () => {
      const spikes = 'M24 112 L46 64 L72 96 L96 44 L120 18 L144 44 L168 96 L194 64 L216 112 Q120 94 24 112Z';
      const band = 'M16 110 Q120 88 224 110 L220 127 Q120 105 20 127Z';
      const pearls = [36, 56, 76, 96, 120, 144, 164, 184, 204].map((x) => { const t = (x - 120) / 104, y = 120 - 17 * (1 - t * t); return `<circle cx="${x}" cy="${r1(y)}" r="4.2" fill="#fffaf2" stroke="#c9b8a8" stroke-width="1.4"/><circle cx="${x - 1.3}" cy="${r1(y - 1.3)}" r="1.4" fill="#fff"/>`; }).join('');
      return hq(240, 132, {
        defs: GOLD('tg') + lin('tg2', '0', '0', '0', '1', [[0, '#ffe58a'], [1, '#b98118']]) +
          rad('pg', '.35', '.3', '.8', [[0, '#ffd1e4'], [.5, '#f0609a'], [1, '#a8245a']]) + rad('bg', '.35', '.3', '.8', [[0, '#d9f1ff'], [.5, '#5bb6ee'], [1, '#2a6fb0']]),
        parts: [[`<path d="${spikes}"`, 'url(#tg)'], [`<path d="${band}"`, 'url(#tg2)']],
        details:
          '<path d="M46 64 L60 92 M96 44 L110 84 M144 44 L130 84 M194 64 L180 92" stroke="#fff6c8" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>' +
          '<path d="M120 46 L134 62 L120 80 L106 62 Z" fill="url(#pg)" stroke="#4a3f55" stroke-width="3" stroke-linejoin="round"/><path d="M112 58 L120 50 L126 58" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>' +
          '<ellipse cx="72" cy="90" rx="7" ry="8" fill="url(#bg)" stroke="#4a3f55" stroke-width="2.5"/><ellipse cx="168" cy="90" rx="7" ry="8" fill="url(#bg)" stroke="#4a3f55" stroke-width="2.5"/>' +
          '<circle cx="120" cy="18" r="8" fill="url(#pg)" stroke="#4a3f55" stroke-width="2.5"/><circle cx="46" cy="64" r="5" fill="#fffaf2" stroke="#4a3f55" stroke-width="2"/><circle cx="194" cy="64" r="5" fill="#fffaf2" stroke="#4a3f55" stroke-width="2"/>' +
          pearls + glint(150, 30, 7) + glint(36, 86, 5, .85),
      });
    } },

    partyBlower: { w: 260, h: 122, svg: () => hq(260, 122, {
      defs: '<pattern id="pbS" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)"><rect width="22" height="22" fill="#ff7fa6"/><rect width="11" height="22" fill="#ffd95a"/></pattern>' +
        lin('pbShade', '0', '0', '0', '1', [[0, '#fff', .35], [.5, '#fff', 0], [1, '#5a1830', .25]]) + GOLD('pbB') + lin('pbM', '0', '0', '0', '1', [[0, '#b9ecff'], [1, '#3e9fd6']]),
      parts: [
        ['<path d="M34 52 L34 70 L206 106 L206 16 Z"', 'url(#pbS)'],
        ['<ellipse cx="210" cy="61" rx="15" ry="47"', 'url(#pbB)'],
        ['<rect x="10" y="49" width="30" height="24" rx="9"', 'url(#pbM)'],
      ],
      details: '<path d="M34 52 L34 70 L206 106 L206 16 Z" fill="url(#pbShade)"/>' +
        '<ellipse cx="210" cy="61" rx="8" ry="36" fill="#a86b12" opacity=".55"/>' +
        '<path d="M40 54 L198 24" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>' +
        '<path d="M16 55 H34" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/>' +
        '<circle cx="238" cy="20" r="5" fill="#7fd4a8" stroke="#4a3f55" stroke-width="2"/><rect x="236" y="94" width="10" height="10" rx="2" fill="#c9a5f5" stroke="#4a3f55" stroke-width="2" transform="rotate(20 241 99)"/><circle cx="248" cy="58" r="4" fill="#ff9a8a" stroke="#4a3f55" stroke-width="2"/>' +
        glint(196, 30, 6),
    }) },

    birthdaySash: { w: 300, h: 172, svg: (lang) => {
      const band = 'M18 36 L52 12 L290 138 L258 162 Z';
      return hq(300, 172, {
        defs: lin('sb', '0', '0', '1', '1', [[0, '#ff9cc0'], [.5, '#f05b92'], [1, '#c2346b']]) + GOLD('sg') + rad('rs', '.4', '.35', '.8', [[0, '#fff3b8'], [.5, '#f6c445'], [1, '#c88a1a']]),
        parts: [
          [`<path d="${band}"`, 'url(#sb)'],
          ['<path d="M28 44 L18 92 L34 82 L44 98 L52 54 Z"', '#f05b92'],
          ['<path d="M48 46 L62 92 L70 76 L86 82 L66 40 Z"', '#c2346b'],
          [`<path d="${cloud(ellPts(44, 34, 30, 30, 12), 0.7)}"`, 'url(#rs)'],
        ],
        details:
          '<path d="M26 34 L270 152 M46 20 L282 140" stroke="#ffe48a" stroke-width="3.5" stroke-linecap="round"/>' +
          `<g transform="translate(166 88) rotate(27.9)">${txt(0, 1, 25, '#fff', lang === 'ko' ? '생일 주인공' : 'BIRTHDAY STAR')}</g>` +
          `<circle cx="44" cy="34" r="17" fill="#fff8e0" stroke="#c88a1a" stroke-width="2.5"/>` + `<path d="${starD(44, 34, 11)}" fill="#f05b92"/>` +
          glint(120, 70, 6) + glint(250, 128, 5, .8),
      });
    } },

    presents: { w: 220, h: 214, svg: () => hq(220, 214, {
      defs: lin('pk', '0', '0', '1', '1', [[0, '#ffb3cb'], [1, '#e2578a']]) + lin('pkL', '0', '0', '0', '1', [[0, '#ffc6d8'], [1, '#ef6f9b']]) +
        lin('mt', '0', '0', '1', '1', [[0, '#a8ecd2'], [1, '#3fb48a']]) + lin('mtL', '0', '0', '0', '1', [[0, '#c2f4e1'], [1, '#56c49a']]) +
        GOLD('rb') + lin('rbV', '0', '0', '1', '0', [[0, '#c88a1a'], [.4, '#ffe48a'], [1, '#c88a1a']]) +
        '<pattern id="pd" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="3.2" fill="#fff" opacity=".5"/><circle cx="17" cy="17" r="3.2" fill="#fff" opacity=".5"/></pattern>',
      parts: [
        ['<rect x="30" y="114" width="150" height="90" rx="8"', 'url(#pk)'],
        ['<rect x="22" y="96" width="166" height="26" rx="7"', 'url(#pkL)'],
        ['<rect transform="rotate(-9 116 70)" x="68" y="58" width="96" height="58" rx="6"', 'url(#mt)'],
        ['<rect transform="rotate(-9 116 70)" x="62" y="44" width="108" height="20" rx="6"', 'url(#mtL)'],
        [`<path d="${cloud(ellPts(92, 30, 20, 13, 8), .65)}"`, 'url(#rb)'],
        [`<path d="${cloud(ellPts(128, 24, 20, 13, 8), .65)}"`, 'url(#rb)'],
      ],
      details:
        '<rect x="30" y="122" width="150" height="82" fill="url(#pd)"/><rect x="22" y="96" width="166" height="26" rx="7" fill="url(#pd)"/>' +
        '<rect x="94" y="96" width="22" height="108" fill="url(#rbV)" stroke="#4a3f55" stroke-width="2.5"/>' +
        '<rect x="30" y="122" width="150" height="8" fill="#9a2a55" opacity=".25"/>' +
        '<g transform="rotate(-9 116 70)"><rect x="108" y="44" width="16" height="72" fill="url(#rbV)" stroke="#4a3f55" stroke-width="2.5"/></g>' +
        '<circle cx="110" cy="34" r="8" fill="url(#rb)" stroke="#4a3f55" stroke-width="2.5"/>' +
        '<path d="M28 104 H92" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>' +
        glint(46, 150, 6) + glint(196, 60, 7),
    }) },

    // ===================== 동물 =====================
    foxEars: { w: 300, h: 160, svg: () => {
      const ear = 'M40 142 C32 96 38 50 62 16 C88 38 114 76 126 122 Z';
      const inner = 'M58 124 C55 96 59 66 68 44 C84 62 98 86 106 112 Z';
      const tip = 'M62 16 C70 24 78 32 84 40 C74 38 64 40 56 46 C57 34 59 24 62 16Z';
      const m = (d) => `<path d="${d}" transform="translate(300 0) scale(-1 1)"`;
      return hq(300, 160, {
        defs: lin('fx', '0', '0', '1', '1', [[0, '#ffb35c'], [.6, '#f07a26'], [1, '#c4561a']]) + lin('fxIn', '0', '0', '0', '1', [[0, '#fff6ea'], [1, '#ffd9b8']]) + lin('fxB', '0', '0', '0', '1', [[0, '#a8603a'], [1, '#6e3a22']]),
        parts: [['<path d="M30 152 Q150 96 270 152 L270 140 Q150 84 30 140Z"', 'url(#fxB)'], [`<path d="${ear}"`, 'url(#fx)'], [m(ear), 'url(#fx)']],
        details:
          `<path d="${inner}" fill="url(#fxIn)"/>${m(inner)} fill="url(#fxIn)"/>` +
          `<path d="${tip}" fill="#5a3324"/>${m(tip)} fill="#5a3324"/>` +
          '<path d="M66 100 l6 -10 l4 12 l6 -9 l3 12" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round" opacity=".8"/>' +
          '<path d="M234 100 l-6 -10 l-4 12 l-6 -9 l-3 12" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round" opacity=".8"/>' +
          '<path d="M48 120 C46 90 52 60 64 38" fill="none" stroke="#ffe2b8" stroke-width="4" stroke-linecap="round" opacity=".7"/>' +
          '<path d="M60 136 Q150 92 240 136" fill="none" stroke="#fff" stroke-width="2.5" opacity=".3"/>' +
          glint(112, 52, 6) + glint(250, 40, 5, .8),
      });
    } },

    pigNose: { w: 110, h: 92, svg: () => hq(110, 92, {
      defs: rad('pn', '.4', '.35', '.75', [[0, '#ffd6e2'], [.6, '#fb9fbd'], [1, '#e07096']]),
      parts: [['<ellipse cx="55" cy="46" rx="42" ry="33"', 'url(#pn)']],
      details: '<ellipse cx="40" cy="48" rx="7.5" ry="11.5" fill="#b84a72"/><ellipse cx="70" cy="48" rx="7.5" ry="11.5" fill="#b84a72"/>' +
        '<ellipse cx="38" cy="45" rx="3" ry="5" fill="#7d2a4c"/><ellipse cx="68" cy="45" rx="3" ry="5" fill="#7d2a4c"/>' +
        '<ellipse cx="38" cy="26" rx="14" ry="6" fill="#fff" opacity=".75" transform="rotate(-18 38 26)"/>' + glint(84, 22, 5),
      halo: 6, line: 3.5,
    }) },

    catWhiskers: { w: 320, h: 112, svg: () => {
      const wL = [[128, 52, 18, 26, -1], [128, 58, 14, 58, 0], [128, 64, 22, 90, 1]];
      const w = wL.map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1 - 2.2} L${x2} ${y2 - 1.2} L${x2} ${y2 + 1.2} L${x1} ${y1 + 2.2} Z"`)
        .concat(wL.map(([x1, y1, x2, y2]) => `<path d="M${320 - x1} ${y1 - 2.2} L${320 - x2} ${y2 - 1.2} L${320 - x2} ${y2 + 1.2} L${320 - x1} ${y1 + 2.2} Z"`));
      return hq(320, 112, {
        defs: rad('cn', '.4', '.3', '.8', [[0, '#ffd3df'], [.6, '#f590ae'], [1, '#d6668a']]),
        parts: w.map((el) => [el, INK]).concat([['<path d="M160 40 Q176 40 174 50 L160 64 L146 50 Q144 40 160 40Z"', 'url(#cn)']]),
        details: '<path d="M160 64 V72 M160 72 Q150 84 140 74 M160 72 Q170 84 180 74" fill="none" stroke="#4a3f55" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<ellipse cx="154" cy="46" rx="5" ry="2.6" fill="#fff" opacity=".85"/>' +
          '<ellipse cx="104" cy="80" rx="16" ry="8" fill="#ff9fb4" opacity=".45"/><ellipse cx="216" cy="80" rx="16" ry="8" fill="#ff9fb4" opacity=".45"/>',
        halo: 5, line: 2.5,
      });
    } },

    catPeek: { w: 240, h: 176, svg: () => {
      const head = 'M30 176 C26 116 50 66 120 62 C190 66 214 116 210 176 Z';
      const earL = 'M50 94 L58 24 L106 66 Z', earR = 'M190 94 L182 24 L134 66 Z';
      return hq(240, 176, {
        defs: lin('ct', '0', '0', '0', '1', [[0, '#ffc77d'], [1, '#e8913e']]) + lin('ctE', '0', '0', '0', '1', [[0, '#ffc77d'], [1, '#f0a24e']]),
        parts: [[`<path d="${earL}"`, 'url(#ctE)'], [`<path d="${earR}"`, 'url(#ctE)'], [`<path d="${head}"`, 'url(#ct)'],
          ['<ellipse cx="66" cy="168" rx="26" ry="16"', '#ffd79e'], ['<ellipse cx="174" cy="168" rx="26" ry="16"', '#ffd79e']],
        details:
          '<path d="M62 82 L66 42 L94 68 Z" fill="#ffb3c4"/><path d="M178 82 L174 42 L146 68 Z" fill="#ffb3c4"/>' +
          '<path d="M104 70 l4 18 M120 66 v20 M136 70 l-4 18" stroke="#c46a26" stroke-width="5" stroke-linecap="round"/>' +
          '<ellipse cx="88" cy="118" rx="14" ry="17" fill="#3a2f45"/><ellipse cx="152" cy="118" rx="14" ry="17" fill="#3a2f45"/>' +
          '<circle cx="83" cy="111" r="5.5" fill="#fff"/><circle cx="147" cy="111" r="5.5" fill="#fff"/><circle cx="92" cy="124" r="2.5" fill="#fff"/><circle cx="156" cy="124" r="2.5" fill="#fff"/>' +
          '<path d="M114 136 h12 l-6 7 z" fill="#f58aa6" stroke="#4a3f55" stroke-width="2" stroke-linejoin="round"/>' +
          '<path d="M120 143 q-7 9 -14 3 M120 143 q7 9 14 3" fill="none" stroke="#4a3f55" stroke-width="3" stroke-linecap="round"/>' +
          '<ellipse cx="66" cy="140" rx="12" ry="6" fill="#ff9fb4" opacity=".5"/><ellipse cx="174" cy="140" rx="12" ry="6" fill="#ff9fb4" opacity=".5"/>' +
          '<path d="M56 162 v10 M66 160 v12 M76 162 v10 M164 162 v10 M174 160 v12 M184 162 v10" stroke="#c98a4a" stroke-width="2.5" stroke-linecap="round"/>' +
          '<path d="M50 140 C50 104 70 80 100 74" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".4"/>' + glint(206, 40, 7),
      });
    } },

    // ===================== 엽기 =====================
    pixelShades: { w: 320, h: 92, svg: () => hq(320, 92, {
      parts: [
        ['<rect x="8" y="12" width="304" height="14"', '#1d1a22'],
        ['<path d="M28 20 H142 V60 H132 V70 H112 V80 H58 V70 H38 V60 H28Z"', '#1d1a22'],
        ['<path d="M178 20 H292 V60 H282 V70 H262 V80 H208 V70 H188 V60 H178Z"', '#1d1a22'],
      ],
      details: '<rect x="44" y="32" width="12" height="12" fill="#fff"/><rect x="56" y="44" width="12" height="12" fill="#fff"/><rect x="194" y="32" width="12" height="12" fill="#fff"/><rect x="206" y="44" width="12" height="12" fill="#fff"/>' +
        '<rect x="112" y="32" width="10" height="10" fill="#4a4456"/><rect x="262" y="32" width="10" height="10" fill="#4a4456"/>' +
        '<rect x="20" y="15" width="40" height="4" fill="#5c556a"/>',
      halo: 7, line: 3.5,
    }) },

    buckTeeth: { w: 92, h: 72, svg: () => hq(92, 72, {
      defs: lin('tt', '0', '0', '0', '1', [[0, '#ffffff'], [.7, '#f6f1ea'], [1, '#e3d8cc']]) + lin('gm', '0', '0', '0', '1', [[0, '#ff9fb4'], [1, '#e2708c']]),
      parts: [['<path d="M19 12 H45 V50 Q45 62 33 62 H31 Q19 62 19 50Z"', 'url(#tt)'], ['<path d="M47 12 H73 V50 Q73 62 61 62 H59 Q47 62 47 50Z"', 'url(#tt)'],
        ['<path d="M4 16 Q18 2 34 8 Q46 12 58 8 Q74 2 88 16 Q70 22 46 18 Q22 22 4 16Z"', 'url(#gm)']],
      details: '<path d="M25 22 V44 M53 22 V44" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/><path d="M46 18 V60" stroke="#4a3f55" stroke-width="3"/>' +
        '<path d="M16 10 Q26 6 34 10" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>',
      halo: 6, line: 3.5,
    }) },

    unicornHorn: { w: 112, h: 176, svg: () => hq(112, 176, {
      defs: lin('uh', '0', '0', '1', '1', [[0, '#ffd6f0'], [.35, '#d9c6ff'], [.7, '#bfe8ff'], [1, '#fff1b8']]),
      parts: [['<path d="M56 6 L86 140 Q56 154 26 140 Z"', 'url(#uh)'],
        [`<path d="${flowerD(28, 150, 15)}"`, '#ffb3cf'], [`<path d="${flowerD(84, 150, 15)}"`, '#c9b6f2'], [`<path d="${flowerD(56, 160, 13)}"`, '#fff3b0']],
      details: '<path d="M42 50 Q58 58 66 46 M36 80 Q58 92 74 76 M31 110 Q58 124 80 106 M28 134 Q56 148 84 132" fill="none" stroke="#9a86c9" stroke-width="3" stroke-linecap="round" opacity=".8"/>' +
        '<path d="M50 30 L38 120" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".65"/>' +
        '<circle cx="28" cy="150" r="5" fill="#ffe07a"/><circle cx="84" cy="150" r="5" fill="#ffe07a"/><circle cx="56" cy="160" r="4.5" fill="#ff9ab8"/>' +
        glint(86, 30, 7) + glint(18, 70, 5, .85),
    }) },

    dizzyStars: { w: 300, h: 142, svg: () => {
      const ring = '<path fill-rule="evenodd" d="M16 78 A134 42 0 1 0 284 78 A134 42 0 1 0 16 78 Z M36 78 A114 24 0 1 0 264 78 A114 24 0 1 0 36 78 Z"';
      return hq(300, 142, {
        defs: lin('rg', '0', '0', '1', '0', [[0, '#a98be8'], [.5, '#f08fc4'], [1, '#7cc4f2']]) + rad('sy', '.4', '.35', '.8', [[0, '#fff6c0'], [.6, '#ffd84a'], [1, '#e8a91c']]),
        parts: [[ring, 'url(#rg)'], [`<path d="${starD(40, 66, 22, -.2)}"`, 'url(#sy)'], [`<path d="${starD(150, 114, 25, .1)}"`, 'url(#sy)'],
          [`<path d="${starD(262, 90, 20, .25)}"`, 'url(#sy)'], [`<path d="${starD(196, 40, 16, -.1)}"`, 'url(#sy)']],
        details: [[40, 68, 22], [150, 116, 25], [262, 92, 20]].map(([x, y, s]) =>
          `<path d="M${x - s * .3} ${y - s * .12} l${s * .14} ${s * .1} M${x - s * .3} ${y + s * .02} l${s * .14} -${s * .1} M${x + s * .3} ${y - s * .12} l-${s * .14} ${s * .1} M${x + s * .3} ${y + s * .02} l-${s * .14} -${s * .1}" stroke="#4a3f55" stroke-width="2.4" stroke-linecap="round"/>` +
          `<path d="M${x - s * .12} ${y + s * .26} q${s * .12} -${s * .12} ${s * .24} 0" fill="none" stroke="#4a3f55" stroke-width="2.2" stroke-linecap="round"/>`).join('') +
          '<path d="M60 56 Q150 36 240 56" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>' + glint(110, 36, 6) + glint(230, 120, 5, .85),
      });
    } },

    // ===================== 교회·가족 =====================
    flowerCrown: { w: 300, h: 132, svg: () => {
      const arcY = (x) => { const t = (x - 150) / 128; return 112 - 44 * (1 - t * t); };
      const leaves = [];
      for (let x = 26; x <= 274; x += 22) {
        const y = arcY(x), a = Math.atan2(arcY(x + 1) - y, 1) * 180 / Math.PI;
        leaves.push([`<ellipse cx="${x}" cy="${r1(y - 8)}" rx="17" ry="8" transform="rotate(${r1(a - 28)} ${x} ${r1(y - 8)})"`, 'url(#lf)']);
        leaves.push([`<ellipse cx="${x + 9}" cy="${r1(y + 7)}" rx="15" ry="7" transform="rotate(${r1(a + 26)} ${x + 9} ${r1(y + 7)})"`, 'url(#lf2)']);
      }
      const fl = [[44, '#ffb3cf', 17], [92, '#fff4dc', 19], [150, '#ff8fb1', 23], [208, '#d9c6ff', 19], [256, '#ffd08a', 17], [120, '#c9e7ff', 13], [180, '#fff4dc', 13]]
        .map(([x, c, r]) => [x, arcY(x) - 2, c, r]);
      return hq(300, 132, {
        defs: lin('lf', '0', '0', '1', '1', [[0, '#9fe0a8'], [1, '#3f9a5c']]) + lin('lf2', '0', '0', '1', '1', [[0, '#b8ecb8'], [1, '#56ad6c']]),
        parts: leaves.concat(fl.map(([x, y, c, r]) => [`<path d="${flowerD(x, y, r)}"`, c])),
        details: fl.map(([x, y, , r]) => `<circle cx="${x}" cy="${r1(y)}" r="${r1(r * .34)}" fill="#ffd84a" stroke="#c88a1a" stroke-width="1.8"/><circle cx="${x - r * .1}" cy="${r1(y - r * .1)}" r="${r1(r * .1)}" fill="#fff"/>`).join('') +
          [[68, 1], [232, 1], [134, 1]].map(([x]) => `<circle cx="${x}" cy="${r1(arcY(x) + 14)}" r="4" fill="#e85d75" stroke="#4a3f55" stroke-width="1.6"/>`).join('') +
          glint(150, 50, 6) + glint(36, 66, 5, .85),
      });
    } },

    crossNecklace: { w: 140, h: 192, svg: () => {
      const beads = [];
      for (let t = 0; t <= 1.0001; t += 1 / 13) { beads.push([14 + (70 - 14) * t, 8 + (118 - 8) * t]); beads.push([126 - (126 - 70) * t, 8 + (118 - 8) * t]); }
      const cross = 'M62 122 H78 V138 H94 V154 H78 V186 H62 V154 H46 V138 H62Z';
      return hq(140, 192, {
        defs: GOLD('cg') + lin('cgv', '0', '0', '1', '1', [[0, '#fff1a8'], [.5, '#f4c443'], [1, '#b67b14']]) + rad('cgm', '.35', '.3', '.8', [[0, '#e3f4ff'], [.5, '#6fbdf0'], [1, '#2a6fb0']]),
        parts: beads.map(([x, y]) => [`<circle cx="${r1(x)}" cy="${r1(y)}" r="3.4"`, 'url(#cg)']).concat([['<circle cx="70" cy="119" r="6"', 'url(#cg)'], [`<path d="${cross}"`, 'url(#cgv)']]),
        details: '<circle cx="70" cy="146" r="6" fill="url(#cgm)" stroke="#4a3f55" stroke-width="2"/><circle cx="68" cy="144" r="1.8" fill="#fff"/>' +
          '<path d="M66 126 V136 M50 142 H60 M66 158 V180" stroke="#fff6c8" stroke-width="2.8" stroke-linecap="round" opacity=".9"/>' + glint(100, 132, 7),
        halo: 6, line: 3,
      });
    } },

    bibleBook: { w: 222, h: 214, svg: (lang) => hq(222, 214, {
      defs: lin('lb', '0', '0', '1', '1', [[0, '#7a4a3a'], [.6, '#5a3226'], [1, '#3c2018']]) + lin('pg2', '0', '0', '1', '0', [[0, '#fffaf0'], [1, '#e9dcc6']]) + GOLD('bg2'),
      parts: [['<path d="M184 26 H196 Q202 26 202 32 V176 Q202 182 196 182 H184Z"', 'url(#pg2)'],
        ['<path d="M36 30 Q36 20 46 20 H178 Q188 20 188 30 V178 Q188 188 178 188 H46 Q36 188 36 178Z"', 'url(#lb)'],
        ['<path d="M120 184 H134 V210 L127 203 L120 210Z"', '#e2405a']],
      details:
        '<path d="M190 40 H200 M190 60 H200 M190 80 H200 M190 100 H200 M190 120 H200 M190 140 H200 M190 160 H200" stroke="#d8c8ad" stroke-width="1.6"/>' +
        '<rect x="36" y="20" width="12" height="168" fill="#2c160f" opacity=".45"/>' +
        '<rect x="54" y="32" width="122" height="144" rx="6" fill="none" stroke="#d9a63a" stroke-width="2.5" stroke-dasharray="1 5" stroke-linecap="round"/>' +
        '<path d="M106 54 H122 V74 H140 V90 H122 V136 H106 V90 H88 V74 H106Z" fill="url(#bg2)" stroke="#8a5a10" stroke-width="2"/>' +
        `<text x="114" y="160" font-family="${FONT}" font-size="${lang === 'ko' ? 20 : 15}" font-weight="800" text-anchor="middle" fill="#f4c443" letter-spacing="${lang === 'ko' ? 4 : 2}">${lang === 'ko' ? '성 경' : 'HOLY BIBLE'}</text>` +
        '<path d="M56 30 C52 70 52 130 56 176" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".18"/>' +
        glint(170, 40, 7) + glint(48, 196, 5, .8),
    }) },

    candle: { w: 124, h: 224, svg: () => hq(124, 224, {
      defs: rad('glow', '.5', '.5', '.5', [[0, '#fff3b0', .9], [.5, '#ffd36a', .35], [1, '#ffd36a', 0]]) + rad('fl', '.5', '.65', '.7', [[0, '#fffbe0'], [.45, '#ffd84a'], [1, '#ff8a2a']]) +
        lin('wx', '0', '0', '1', '0', [[0, '#f3e6cf'], [.4, '#fffaf0'], [1, '#e2cfb0']]) + GOLD('br'),
      pre: '<circle cx="62" cy="46" r="44" fill="url(#glow)"/>',
      parts: [['<path d="M62 12 C76 30 78 48 70 60 C66 66 58 66 54 60 C46 48 50 30 62 12Z"', 'url(#fl)'],
        ['<path d="M40 74 Q40 70 44 70 H80 Q84 70 84 74 V196 H40Z"', 'url(#wx)'],
        ['<ellipse cx="62" cy="202" rx="52" ry="14"', 'url(#br)']],
      details: '<path d="M62 30 C68 40 68 50 62 56 C56 50 56 40 62 30Z" fill="#fff" opacity=".75"/>' +
        '<path d="M62 66 V72" stroke="#4a3f55" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M44 70 H80 V80 Q76 92 72 80 Q66 98 60 80 Q54 88 50 80 Q46 86 44 80Z" fill="#fffaf0" stroke="#d9c4a2" stroke-width="1.5"/>' +
        '<path d="M50 90 V186" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>' +
        '<ellipse cx="62" cy="198" rx="40" ry="7" fill="#b67b14" opacity=".45"/>' + glint(98, 26, 6) + glint(22, 70, 5, .85),
    }) },

    // ===================== 발렌타인 =====================
    roseBouquet: { w: 204, h: 244, svg: () => {
      const rose = (x, y, r) => `<path d="${cloud(ellPts(x, y, r, r * .92, 9), .66)}"`;
      return hq(204, 244, {
        defs: lin('wr', '0', '0', '1', '0', [[0, '#f9d6e0'], [.5, '#fff1f4'], [1, '#efb8c8']]) + rad('rr', '.4', '.35', '.8', [[0, '#ff8aa0'], [.6, '#e2304e'], [1, '#a5122c']]) +
          rad('rp', '.4', '.35', '.8', [[0, '#ffd0dc'], [.6, '#ff7fa0'], [1, '#d84a72']]) + lin('lv', '0', '0', '1', '1', [[0, '#9fe0a8'], [1, '#3f9a5c']]),
        parts: [['<ellipse cx="46" cy="104" rx="26" ry="11" transform="rotate(-35 46 104)"', 'url(#lv)'], ['<ellipse cx="158" cy="104" rx="26" ry="11" transform="rotate(35 158 104)"', 'url(#lv)'],
          [rose(70, 84, 27), 'url(#rr)'], [rose(134, 84, 27), 'url(#rp)'], [rose(102, 60, 29), 'url(#rr)'],
          ['<path d="M102 234 L34 104 Q102 84 170 104 Z"', 'url(#wr)']],
        details:
          [[70, 84, 27], [134, 84, 27], [102, 60, 29]].map(([x, y, r]) => `<path d="M${x - r * .35} ${y} q${r * .35} -${r * .45} ${r * .6} -${r * .05} q-${r * .1} ${r * .45} -${r * .5} ${r * .3} q-${r * .25} -${r * .2} 0 -${r * .5}" fill="none" stroke="#7d0f24" stroke-width="2.5" stroke-linecap="round" opacity=".65"/>`).join('') +
          '<path d="M102 234 L66 112 M102 234 L140 112" stroke="#e6a5b8" stroke-width="2.5"/>' +
          '<path d="M44 110 L96 220" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>' +
          '<path d="M102 176 C84 160 70 170 78 182 C84 190 96 184 102 176 C108 184 120 190 126 182 C134 170 120 160 102 176Z" fill="#f05b92" stroke="#4a3f55" stroke-width="2.5"/>' +
          '<path d="M98 180 L88 206 L96 202 L100 210 L104 182 M106 180 L116 206 L108 202 L104 210" fill="#f05b92" stroke="#4a3f55" stroke-width="2" stroke-linejoin="round"/>' +
          glint(124, 46, 7) + glint(40, 150, 5, .85),
      });
    } },

    heartBalloons: { w: 184, h: 264, svg: () => hq(184, 264, {
      defs: rad('hb1', '.35', '.3', '.85', [[0, '#ffb3c8'], [.6, '#f0507e'], [1, '#b8204c']]) + rad('hb2', '.35', '.3', '.85', [[0, '#ffd6e2'], [.6, '#ff8fb1'], [1, '#d8588a']]) + rad('hb3', '.35', '.3', '.85', [[0, '#ffe0ea'], [.6, '#c9a5f5'], [1, '#8a6fd6']]),
      pre: '<path d="M54 110 Q70 170 92 246 M126 104 Q110 170 92 246 M92 154 Q96 200 92 246" fill="none" stroke="#4a3f55" stroke-width="2.2"/>',
      parts: [[`<path d="${heartD(54, 72, 86)}"`, 'url(#hb2)'], [`<path d="${heartD(128, 64, 92)}"`, 'url(#hb1)'], [`<path d="${heartD(92, 124, 64)}"`, 'url(#hb3)']],
      details: '<path d="M34 54 q8 -14 22 -12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/><path d="M106 42 q9 -15 24 -13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/><path d="M76 110 q6 -10 16 -9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/>' +
        '<path d="M50 114 l4 -6 l4 6z M124 108 l4 -6 l4 6z M88 156 l4 -6 l4 6z" fill="#4a3f55"/>' +
        '<path d="M84 240 C74 232 72 250 84 248 C92 246 92 236 92 244 C92 236 100 246 104 248 C112 250 110 232 100 240" fill="#f0507e" stroke="#4a3f55" stroke-width="2"/>' +
        glint(160, 30, 7) + glint(20, 120, 5, .85),
    }) },

    cheekHearts: { w: 300, h: 82, svg: () => hq(300, 82, {
      defs: rad('ch', '.4', '.35', '.8', [[0, '#ffd0dc'], [.6, '#ff7fa0'], [1, '#e2507a']]),
      parts: [[`<path d="${heartD(58, 44, 54)}"`, 'url(#ch)'], [`<path d="${heartD(242, 44, 54)}"`, 'url(#ch)']],
      details: [58, 242].map((x) => `<path d="M${x - 14} ${44} l6 -8 M${x - 3} ${46} l6 -8 M${x + 8} ${44} l6 -8" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".85"/><path d="M${x - 16} ${28} q6 -8 14 -6" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>`).join(''),
      halo: 6, line: 3.5,
    }) },

    loveBubble: { w: 244, h: 152, svg: (lang) => hq(244, 152, {
      defs: lin('lvb', '0', '0', '1', '1', [[0, '#ffc2d4'], [1, '#f0628e']]),
      parts: [['<path d="M34 18 H210 Q232 18 232 40 V94 Q232 116 210 116 H104 L66 144 L74 116 H34 Q12 116 12 94 V40 Q12 18 34 18Z"', 'url(#lvb)']],
      details: txt(122, 66, lang === 'ko' ? 42 : 34, '#fff', lang === 'ko' ? '사랑해♥' : 'LOVE YOU♥') +
        '<path d="M30 36 Q30 28 40 28 H120" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".65"/>' +
        `<path d="${heartD(222, 20, 26)}" fill="#ff4d7e" stroke="#4a3f55" stroke-width="2.5"/>` + glint(26, 120, 5, .85),
    }) },
  };

  Object.assign(window.PosePopArt.PROPS, PROPS);

  // ---------- 테마마다 소품 묶음 8개: 촬영할 때마다 4개를 무작위로 (머리 위 소품은 최대 2개) ----------
  const POOLS = {
    birthday: [
      { slot: 'head', cut: [{ p: 'partyHat', x: 0.5, y: 0.15, w: 0.18, r: 10 }] },
      { slot: 'side', cut: [{ p: 'cake', x: 0.5, y: 0.82, w: 0.3 }] },
      { slot: 'side', cut: [{ p: 'balloons', x: 0.86, y: 0.36, w: 0.22, r: 6 }, { p: 'balloons', x: 0.14, y: 0.38, w: 0.2, r: -8, flip: true }] },
      { slot: 'head', cut: [{ p: 'crown', x: 0.5, y: 0.17, w: 0.28 }] },
      { slot: 'head', cut: [{ p: 'tiara', x: 0.5, y: 0.21, w: 0.34 }] },
      { slot: 'face', cut: [{ p: 'partyBlower', x: 0.63, y: 0.6, w: 0.3, r: 8 }] },
      { slot: 'neck', cut: [{ p: 'birthdaySash', x: 0.5, y: 0.86, w: 0.46 }] },
      { slot: 'side', cut: [{ p: 'presents', x: 0.17, y: 0.76, w: 0.25, r: -6 }] },
    ],
    animals: [
      { slot: 'head', cut: [{ p: 'catEars', x: 0.5, y: 0.16, w: 0.46 }] },
      { slot: 'head', cut: [{ p: 'dogEars', x: 0.5, y: 0.34, w: 0.6 }, { p: 'dogNose', x: 0.5, y: 0.52, w: 0.1 }] },
      { slot: 'head', cut: [{ p: 'bunnyEars', x: 0.5, y: 0.13, w: 0.3 }] },
      { slot: 'head', cut: [{ p: 'bearEars', x: 0.5, y: 0.14, w: 0.46 }, { p: 'bearPaw', x: 0.2, y: 0.8, w: 0.18, r: -12 }, { p: 'bearPaw', x: 0.8, y: 0.8, w: 0.18, r: 12, flip: true }] },
      { slot: 'head', cut: [{ p: 'foxEars', x: 0.5, y: 0.17, w: 0.5 }] },
      { slot: 'face', cut: [{ p: 'pigNose', x: 0.5, y: 0.535, w: 0.13 }] },
      { slot: 'face', cut: [{ p: 'catWhiskers', x: 0.5, y: 0.55, w: 0.44 }] },
      { slot: 'side', cut: [{ p: 'catPeek', x: 0.82, y: 0.86, w: 0.3 }] },
    ],
    silly: [
      { slot: 'face', cut: [{ p: 'mustache', x: 0.5, y: 0.6, w: 0.2 }] },
      { slot: 'face', cut: [{ p: 'bigGlasses', x: 0.5, y: 0.44, w: 0.38 }] },
      { slot: 'head', cut: [{ p: 'afro', x: 0.5, y: 0.18, w: 0.56 }] },
      { slot: 'side', cut: [{ p: 'lolBubble', x: 0.79, y: 0.2, w: 0.3, r: 4 }] },
      { slot: 'face', cut: [{ p: 'pixelShades', x: 0.5, y: 0.45, w: 0.38 }] },
      { slot: 'face', cut: [{ p: 'buckTeeth', x: 0.5, y: 0.625, w: 0.12 }] },
      { slot: 'head', cut: [{ p: 'unicornHorn', x: 0.5, y: 0.16, w: 0.15 }] },
      { slot: 'head', cut: [{ p: 'dizzyStars', x: 0.5, y: 0.22, w: 0.42 }] },
    ],
    church: [
      { slot: 'head', cut: [{ p: 'wing', x: 0.83, y: 0.55, w: 0.26 }, { p: 'wing', x: 0.17, y: 0.55, w: 0.26, flip: true }, { p: 'halo', x: 0.5, y: 0.1, w: 0.24 }] },
      { slot: 'side', cut: [{ p: 'hallelujah', x: 0.77, y: 0.2, w: 0.38, r: 4 }] },
      { slot: 'side', cut: [{ p: 'dove', x: 0.82, y: 0.2, w: 0.22, flip: true }] },
      { slot: 'side', cut: [{ p: 'familyHeart', x: 0.5, y: 0.84, w: 0.22 }, { p: 'smallHeart', x: 0.15, y: 0.2, w: 0.07, r: -15 }, { p: 'smallHeart', x: 0.86, y: 0.26, w: 0.06, r: 12 }] },
      { slot: 'head', cut: [{ p: 'flowerCrown', x: 0.5, y: 0.25, w: 0.44 }] },
      { slot: 'neck', cut: [{ p: 'crossNecklace', x: 0.5, y: 0.8, w: 0.18 }] },
      { slot: 'side', cut: [{ p: 'bibleBook', x: 0.82, y: 0.76, w: 0.24, r: -6 }] },
      { slot: 'side', cut: [{ p: 'candle', x: 0.15, y: 0.7, w: 0.16 }] },
    ],
    valentine: [
      { slot: 'head', cut: [{ p: 'heartBoppers', x: 0.5, y: 0.19, w: 0.38 }] },
      { slot: 'face', cut: [{ p: 'heartGlasses', x: 0.5, y: 0.445, w: 0.4 }] },
      { slot: 'side', cut: [{ p: 'cupidBow', x: 0.82, y: 0.58, w: 0.27, r: -10 }] },
      { slot: 'side', cut: [{ p: 'loveLetter', x: 0.8, y: 0.8, w: 0.28, r: 8 }, { p: 'kissLips', x: 0.585, y: 0.55, w: 0.1, r: -16 }] },
      { slot: 'side', cut: [{ p: 'roseBouquet', x: 0.83, y: 0.74, w: 0.25, r: 8 }] },
      { slot: 'side', cut: [{ p: 'heartBalloons', x: 0.16, y: 0.42, w: 0.22, r: -6 }] },
      { slot: 'face', cut: [{ p: 'cheekHearts', x: 0.5, y: 0.565, w: 0.36 }] },
      { slot: 'side', cut: [{ p: 'loveBubble', x: 0.78, y: 0.2, w: 0.32, r: 4 }] },
    ],
  };
  for (const th of window.PosePopArt.THEMES) if (POOLS[th.id] && !th.pool) th.pool = POOLS[th.id];
})();
