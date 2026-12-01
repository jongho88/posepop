/* 포즈팝 — 크리스마스 소품 추가 4종 (산타 수염, 엘프 모자·귀, 체크 목도리, 핫초코)
 * props-xmas.js 고급판과 같은 스타일: 흰 스티커 테두리 + 진한 외곽선 + 그라데이션·광택.
 */
(function () {
  const INK = '#4a3f55';
  const r1 = (n) => Math.round(n * 10) / 10;

  function hq(w, h, { defs = '', parts, details = '', halo = 8, line = 4.5, ox = 0, oy = 0 }) {
    const geo = parts.map(([el]) => el + '/>').join('');
    const fills = parts.map(([el, fill, extra = '']) => `${el} fill="${fill}" ${extra}/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-ox} ${-oy} ${w} ${h}" width="${w * 2}" height="${h * 2}"><defs>${defs}</defs>` +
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
  function ellPts(cx, cy, rx, ry, n, jitter = 0) {
    return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2, j = 1 + (i % 2 ? -jitter : jitter); return [cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]; });
  }
  const glint = (x, y, s, o = 0.95) =>
    `<path d="M${x} ${y - s} C${x + s * .15} ${y - s * .15} ${x + s * .15} ${y - s * .15} ${x + s} ${y} C${x + s * .15} ${y + s * .15} ${x + s * .15} ${y + s * .15} ${x} ${y + s} C${x - s * .15} ${y + s * .15} ${x - s * .15} ${y + s * .15} ${x - s} ${y} C${x - s * .15} ${y - s * .15} ${x - s * .15} ${y - s * .15} ${x} ${y - s}Z" fill="#fff" opacity="${o}"/>`;
  const lin = (id, x1, y1, x2, y2, stops) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
  const rad = (id, cx, cy, r, stops) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
  const FUR = (id) => rad(id, '.4', '.3', '.85', [[0, '#ffffff'], [.6, '#f6f8fc'], [1, '#d9e2ef']]);
  const curls = (list, color = '#c9d4e3') => list.map(([x, y, rot, s = 1]) => `<path d="M${x - 6 * s} ${y} q${6 * s} ${-6 * s} ${12 * s} 0" transform="rotate(${rot} ${x} ${y})" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>`).join('');

  const PROPS = {
    // ---------- 산타 수염 (위로 말린 콧수염 + 몽실한 턱수염) ----------
    santaBeard: { w: 244, h: 222, svg: () => {
      const beard = cloud([[22, 20], [40, 50], [66, 70], [96, 78], [124, 78], [154, 70], [180, 50], [198, 20], [212, 62], [208, 106], [192, 144], [166, 174], [134, 192], [110, 196], [86, 192], [54, 174], [28, 144], [12, 106], [8, 62]], 0.6);
      const mL = cloud(ellPts(82, 68, 34, 13, 9, 0.05), 0.64), mR = cloud(ellPts(138, 68, 34, 13, 9, 0.05), 0.64);
      const curl = 'M54 74 C36 80 20 72 20 58 C20 48 30 44 36 50 C32 54 34 62 42 62 C48 62 52 66 54 74 Z';
      const mir = (d) => `<path d="${d}" transform="translate(220,0) scale(-1,1)"`;
      return hq(244, 222, { ox: 12, oy: 6,
        defs: rad('b1', '.42', '.25', '.9', [[0, '#ffffff'], [.55, '#f4f7fb'], [1, '#cfd9e8']]) +
          rad('b2', '.4', '.3', '.8', [[0, '#ffffff'], [.7, '#eef2f8'], [1, '#c8d3e3']]) +
          lin('bShade', '0', '0', '0', '1', [[0, '#fff', 0], [.55, '#fff', 0], [1, '#98a9c2', .55]]) +
          lin('bSide', '0', '0', '1', '0', [[0, '#8ea0bb', .3], [.25, '#fff', 0], [.75, '#fff', 0], [1, '#8ea0bb', .3]]) +
          rad('under', '.5', '.5', '.5', [[0, '#7d8fa9', .45], [1, '#7d8fa9', 0]]),
        parts: [[`<path d="${beard}"`, 'url(#b1)'], [`<path d="${curl}"`, 'url(#b2)'], [mir(curl), 'url(#b2)'], [`<path d="${mL}"`, 'url(#b2)'], [`<path d="${mR}"`, 'url(#b2)']],
        details:
          `<path d="${beard}" fill="url(#bShade)"/><path d="${beard}" fill="url(#bSide)"/>` +
          '<ellipse cx="110" cy="92" rx="70" ry="14" fill="url(#under)"/>' +
          curls([[34, 100, -24], [56, 124, 8], [86, 112, -6], [110, 122, 4], [134, 112, 6], [164, 124, -8], [186, 100, 24], [70, 152, 6], [96, 146, -4], [124, 146, 4], [150, 152, -6], [92, 176, 2], [128, 176, -2], [26, 64, -50], [194, 64, 50], [42, 134, -10], [178, 134, 10]], '#c3cede') +
          curls([[46, 112, -12, .7], [120, 132, 6, .7], [80, 134, -8, .7], [160, 110, 14, .7], [108, 160, 0, .7]], '#dde5f0') +
          `<path d="${curl}" fill="url(#b2)" stroke="${INK}" stroke-width="3.2"/>${mir(curl)} fill="url(#b2)" stroke="${INK}" stroke-width="3.2"/>` +
          `<path d="${mL}" fill="url(#b2)" stroke="${INK}" stroke-width="3.5"/><path d="${mR}" fill="url(#b2)" stroke="${INK}" stroke-width="3.5"/>` +
          '<path d="M110 60 V78" stroke="#b6c3d6" stroke-width="2.5" stroke-linecap="round"/>' +
          curls([[66, 66, -6, .7], [94, 70, 8, .7], [126, 70, -8, .7], [154, 66, 6, .7]], '#c3cede') +
          '<path d="M60 62 C68 58 78 58 86 60 M134 60 C142 58 152 58 160 62" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>' +
          '<path d="M28 96 C34 128 52 156 80 172" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".95"/>' +
          '<path d="M24 52 C26 44 32 42 36 46" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
          glint(186, 132, 7) + glint(48, 186, 5, .85),
      });
    } },

    // ---------- 엘프 모자 ----------
    elfHat: { w: 230, h: 180, svg: () => {
      let zig = 'M18 120 H212 V146';
      for (let x = 212, up = false; x > 18; x -= 16, up = !up) zig += ` L${Math.max(18, x - 16)} ${up ? 146 : 160}`;
      zig += ' Z';
      return hq(230, 180, {
        defs: lin('elf', '0', '0', '1', '1', [[0, '#7fe0a2'], [.5, '#2fae66'], [1, '#17683d']]) +
          lin('elfShade', '0', '0', '1', '0', [[0, '#000', 0], [.65, '#000', 0], [1, '#0a3b20', .35]]) +
          lin('band', '0', '0', '0', '1', [[0, '#ff7b74'], [1, '#b8232f']]) +
          rad('bell', '.35', '.3', '.8', [[0, '#fff3b0'], [.45, '#f4c443'], [1, '#b7801c']]),
        parts: [
          ['<path d="M30 128 C46 82 86 40 142 28 C172 22 198 36 200 62 C182 50 160 50 144 56 C154 82 172 108 196 128 Z"', 'url(#elf)'],
          [`<path d="${zig}"`, 'url(#band)'],
          ['<circle cx="200" cy="74" r="14"', 'url(#bell)'],
        ],
        details:
          '<path d="M30 128 C46 82 86 40 142 28 C172 22 198 36 200 62 C182 50 160 50 144 56 C154 82 172 108 196 128 Z" fill="url(#elfShade)"/>' +
          '<path d="M56 108 C66 80 92 56 126 44" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".35"/>' +
          '<path d="M96 66 C110 86 120 104 126 122" fill="none" stroke="#156036" stroke-width="3" stroke-linecap="round" opacity=".5"/>' +
          '<path d="M24 128 H206" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>' +
          [34, 66, 98, 130, 162, 194].map((x) => `<circle cx="${x}" cy="138" r="4" fill="#ffe48a" stroke="${INK}" stroke-width="2"/>`).join('') +
          '<path d="M190 80 Q200 86 210 80" fill="none" stroke="#8a5a14" stroke-width="2.5" stroke-linecap="round"/><circle cx="200" cy="84" r="2.5" fill="#6b4410"/>' +
          '<ellipse cx="195" cy="68" rx="4" ry="2.6" fill="#fff" opacity=".85"/>' +
          glint(118, 24, 7) + glint(30, 96, 5, .8),
      });
    } },

    // ---------- 엘프 귀 (얼굴 양옆) ----------
    elfEars: { w: 320, h: 130, svg: () => {
      const ear = 'M84 108 C64 104 34 78 6 22 C46 38 78 56 96 74 C102 88 96 102 84 108 Z';
      const inner = 'M80 98 C64 92 42 70 24 40 C52 54 72 66 86 80 C90 88 88 96 80 98 Z';
      const fold = 'M28 42 C50 58 66 72 76 88';
      const mir = (d) => `<path d="${d}" transform="translate(320,0) scale(-1,1)"`;
      const one = (m) => {
        const p = m ? mir : (d) => `<path d="${d}"`;
        return `${p(inner)} fill="url(#earIn)"/>` + `${p(ear)} fill="url(#earBase)"/>` +
          `${p(fold)} fill="none" stroke="#c97f68" stroke-width="3" stroke-linecap="round" opacity=".7"/>` +
          `${p('M14 30 C40 44 70 60 90 76')} fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/>` +
          `${p('M58 92 C66 98 74 100 80 100')} fill="none" stroke="#b86f5a" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>`;
      };
      return hq(320, 130, {
        defs: lin('skin', '0', '0', '1', '1', [[0, '#ffeadc'], [.55, '#f8cfb5'], [1, '#e0a083']]) +
          lin('earIn', '0', '0', '1', '1', [[0, '#f9c1b4'], [1, '#e48c82']]) +
          lin('earBase', '0', '0', '1', '1', [[0, '#000', 0], [.6, '#000', 0], [1, '#8a4a35', .3]]),
        parts: [[`<path d="${ear}"`, 'url(#skin)'], [mir(ear), 'url(#skin)']],
        details: one(false) + one(true) +
          '<ellipse cx="66" cy="80" rx="10" ry="6" fill="#ff9fb0" opacity=".35" transform="rotate(35 66 80)"/>' +
          '<ellipse cx="254" cy="80" rx="10" ry="6" fill="#ff9fb0" opacity=".35" transform="rotate(-35 254 80)"/>' +
          glint(18, 14, 6) + glint(304, 16, 4, .8),
        halo: 7,
      });
    } },

    // ---------- 체크무늬 니트 목도리 ----------
    scarf: { w: 300, h: 170, svg: () => {
      const band = 'M12 26 Q150 92 288 26 L292 70 Q150 136 8 70 Z';
      const tailA = 'M70 84 L108 86 L114 148 L72 150 Z';
      const tailB = 'M100 88 L132 88 L152 140 L118 146 Z';
      const knot = 'M70 70 C80 62 114 62 124 72 L128 102 C114 112 84 112 72 104 Z';
      const plaid = (id, rot, base) => `<pattern id="${id}" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot})"><rect width="26" height="26" fill="${base}"/><rect y="9" width="26" height="8" fill="#1f7a4d" opacity=".75"/><rect x="9" width="8" height="26" fill="#1f7a4d" opacity=".55"/><rect x="11" y="11" width="4" height="4" fill="#0f4a2c" opacity=".5"/><path d="M0 13 H26 M13 0 V26" stroke="#ffe9a8" stroke-width="1.4" opacity=".7"/></pattern>`;
      const knit = (id, rot) => `<pattern id="${id}" width="9" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot})"><path d="M0 0 L4.5 5 L9 0 M0 5 L4.5 10 L9 5" fill="none" stroke="#3a0a10" stroke-width="1.3" opacity=".22"/><path d="M1 1 L4.5 4" stroke="#fff" stroke-width="1" opacity=".18"/></pattern>`;
      const fringe = (pts, col) => pts.map(([x, y, dx]) => `<path d="M${x} ${y} l${dx} 12" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M${x} ${y} l${dx} 12" stroke="${col}" stroke-width="3.6" stroke-linecap="round"/>`).join('');
      return hq(300, 170, {
        defs: plaid('plaid', 0, '#d9363e') + plaid('plaid2', 6, '#c92f37') + plaid('plaid3', -8, '#d23239') + knit('knit', 0) + knit('knit2', 6) +
          lin('sShade', '0', '0', '0', '1', [[0, '#fff', .22], [.4, '#fff', 0], [1, '#3a0a10', .4]]) +
          lin('tShade', '0', '0', '1', '0', [[0, '#3a0a10', .35], [.45, '#000', 0], [1, '#3a0a10', .3]]) +
          lin('kShade', '0', '0', '0', '1', [[0, '#fff', .25], [.35, '#fff', 0], [1, '#3a0a10', .45]]),
        parts: [[`<path d="${tailB}"`, 'url(#plaid2)'], [`<path d="${tailA}"`, 'url(#plaid2)'], [`<path d="${band}"`, 'url(#plaid)'], [`<path d="${knot}"`, 'url(#plaid3)']],
        details:
          fringe([[120, 146, 0], [128, 145, 1], [136, 143, 2], [144, 142, 2], [150, 140, 3]], '#c92f37') +
          `<path d="${tailB}" fill="url(#plaid2)"/><path d="${tailB}" fill="url(#knit2)"/><path d="${tailB}" fill="url(#tShade)"/>` +
          fringe([[74, 150, -2], [82, 150, -1], [90, 150, 0], [98, 149, 1], [106, 149, 1], [112, 148, 2]], '#d9363e') +
          `<path d="${tailA}" fill="url(#plaid2)" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="${tailA}" fill="url(#knit2)"/><path d="${tailA}" fill="url(#tShade)"/>` +
          `<path d="${band}" fill="url(#knit)"/><path d="${band}" fill="url(#sShade)"/>` +
          '<path d="M22 34 Q150 98 278 34" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".35"/>' +
          '<path d="M14 66 Q150 130 286 66" fill="none" stroke="#3a0a10" stroke-width="3" stroke-linecap="round" opacity=".25"/>' +
          `<path d="${knot}" fill="url(#plaid3)" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="${knot}" fill="url(#knit)"/><path d="${knot}" fill="url(#kShade)"/>` +
          '<path d="M76 74 C90 80 108 80 122 76 M76 96 C90 102 108 102 124 96" fill="none" stroke="#5e1018" stroke-width="2.8" stroke-linecap="round" opacity=".55"/>' +
          '<path d="M80 70 C92 66 106 66 116 70" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".6"/>' +
          glint(262, 22, 7) + glint(52, 118, 5, .85),
      });
    } },

    // ---------- 핫초코 머그 ----------
    hotCocoa: { w: 210, h: 220, svg: () => {
      const body = 'M33 104 L41 196 C43 206 53 212 65 212 L121 212 C133 212 143 206 145 196 L153 104 Z';
      const handle = 'M148 120 C194 114 200 186 146 184 L146 166 C176 168 174 132 148 138 Z';
      const mm = [['<rect x="52" y="80" width="28" height="26" rx="8" transform="rotate(-14 66 93)"', 'url(#mm)'],
        ['<rect x="84" y="72" width="28" height="26" rx="8" transform="rotate(9 98 85)"', 'url(#mm)'],
        ['<rect x="108" y="86" width="26" height="22" rx="7" transform="rotate(-6 121 97)"', 'url(#mm2)']];
      const steam = 'M70 62 C60 50 78 42 68 28 M98 54 C88 40 108 32 96 14 M126 62 C118 50 134 42 126 30';
      return hq(210, 220, {
        defs: lin('mug', '0', '0', '1', '0', [[0, '#ff8a83'], [.3, '#ef4a48'], [.75, '#c42f36'], [1, '#8e1b27']]) +
          lin('mugV', '0', '0', '0', '1', [[0, '#000', 0], [.7, '#000', 0], [1, '#4a0a14', .3]]) +
          lin('hdl', '0', '0', '1', '1', [[0, '#f05a55'], [1, '#9b2030']]) +
          lin('lip', '0', '0', '0', '1', [[0, '#ff9c95'], [1, '#d23a3d']]) +
          lin('wall', '0', '0', '0', '1', [[0, '#7c1622'], [1, '#b0303a']]) +
          lin('mm', '0', '0', '0', '1', [[0, '#ffffff'], [.7, '#f6eef2'], [1, '#e2d0da']]) + lin('mm2', '0', '0', '0', '1', [[0, '#fff0f5'], [.7, '#fbc9da'], [1, '#ee9fbc']]) +
          rad('choc', '.4', '.35', '.75', [[0, '#b07a55'], [.6, '#7a4a2e'], [1, '#4a2816']]),
        parts: [[`<path d="${handle}"`, 'url(#hdl)'], [`<path d="${body}"`, 'url(#mug)'], ['<ellipse cx="93" cy="104" rx="60" ry="15"', 'url(#lip)'], ...mm],
        details:
          `<path d="${body}" fill="url(#mugV)"/>` +
          '<path d="M152 128 C182 126 186 172 150 174" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".4"/>' +
          '<path d="M38 140 Q93 154 148 140 L147 158 Q93 172 39 158 Z" fill="#fff8f4"/>' +
          '<path d="M39 156 Q93 170 147 156" fill="none" stroke="#d8c9c4" stroke-width="2.5"/>' +
          [52, 76, 100, 124].map((x, i) => `<path d="M${x + 6} ${144 + (i % 3 ? 4 : 2)} l6 6 l-6 6 l-6 -6 Z" fill="#2fae66" stroke="#1d7a45" stroke-width="1"/>`).join('') +
          `<ellipse cx="93" cy="104" rx="60" ry="15" fill="url(#lip)" stroke="${INK}" stroke-width="3.5"/>` +
          '<ellipse cx="93" cy="105" rx="52" ry="11" fill="url(#wall)"/>' +
          '<ellipse cx="93" cy="108" rx="50" ry="8.5" fill="url(#choc)"/>' +
          '<path d="M60 106 C72 102 90 102 104 104" fill="none" stroke="#e0b38e" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>' +
          '<path d="M44 98 C60 92 80 90 100 90" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>' +
          mm.map(([el, f]) => `${el} fill="${f}" stroke="${INK}" stroke-width="3"/>`).join('') +
          '<path d="M60 86 l11 -3 M90 78 l11 2 M114 90 l9 -1" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>' +
          '<path d="M58 102 q8 3 16 -2 M88 96 q9 3 18 0" fill="none" stroke="#c99a7a" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>' +
          '<path d="M50 120 C48 150 52 176 60 198" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".35"/>' +
          '<path d="M60 124 C60 136 61 146 62 152" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>' +
          `<path d="${steam}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>` +
          `<path d="${steam}" fill="none" stroke="#c3cfdf" stroke-width="2.5" stroke-linecap="round"/>` +
          glint(176, 112, 7) + glint(26, 92, 5, .85),
      });
    } },

  };

  Object.assign(window.PosePopArt.PROPS, PROPS);
})();
