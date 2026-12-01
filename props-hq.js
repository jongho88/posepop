/* 포즈팝 — 생일·동물·엽기·교회 소품과 공용 장식 고급판
 * 기존 소품과 같은 이름·같은 크기(w,h)라서 배치는 그대로 두고 그림만 바꿔 끼운다.
 * 스타일: 흰 스티커 테두리 + 진한 외곽선 + 그라데이션·광택·질감 (크리스마스·발렌타인 고급판과 같은 방식)
 */
(function () {
  const INK = '#4a3f55';
  const FONT = "'Pretendard Variable','Pretendard','Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',system-ui,sans-serif";
  const r1 = (n) => Math.round(n * 10) / 10;

  // 조각마다 흰 테두리 → 진한 외곽선 → 색. 선 조각(세 번째 값 = 선 굵기)도 같은 처리. pre는 맨 뒤에 깔리는 그림.
  function art(w, h, { defs = '', pre = '', parts, details = '', halo = 8, line = 4.5 }) {
    const H = (halo + line) * 2;
    const layer = (mode) => parts.map(([el, paint, sw]) => {
      if (sw) {
        const width = mode === 'halo' ? sw + H : mode === 'ink' ? sw + line * 2 : sw;
        const col = mode === 'halo' ? '#fff' : mode === 'ink' ? INK : paint;
        return `${el} fill="none" stroke="${col}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      if (mode === 'halo') return `${el} fill="#fff" stroke="#fff" stroke-width="${H}" stroke-linejoin="round"/>`;
      if (mode === 'ink') return `${el} fill="${INK}" stroke="${INK}" stroke-width="${line * 2}" stroke-linejoin="round"/>`;
      return `${el} fill="${paint}"/>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}"><defs>${defs}</defs>` +
      pre + layer('halo') + layer('ink') + layer('color') + details + `</svg>`;
  }
  function cloud(pts, k = 0.62) {
    let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], rr = r1(Math.hypot(b[0] - a[0], b[1] - a[1]) * k);
      d += `A${rr} ${rr} 0 0 1 ${r1(b[0])} ${r1(b[1])}`;
    }
    return d + 'Z';
  }
  const ellPts = (cx, cy, rx, ry, n, jitter = 0) => Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2 - Math.PI / 2, j = 1 + (i % 2 ? -jitter : jitter); return [cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j];
  });
  const heart = (cx, cy, s) => `M${r1(cx)} ${r1(cy + .9 * s)} C${r1(cx - 1.3 * s)} ${r1(cy + .05 * s)} ${r1(cx - 1.1 * s)} ${r1(cy - 1.05 * s)} ${r1(cx)} ${r1(cy - .42 * s)} C${r1(cx + 1.1 * s)} ${r1(cy - 1.05 * s)} ${r1(cx + 1.3 * s)} ${r1(cy + .05 * s)} ${r1(cx)} ${r1(cy + .9 * s)} Z`;
  const glint = (x, y, s, o = 0.95) =>
    `<path d="M${x} ${y - s} C${x + s * .15} ${y - s * .15} ${x + s * .15} ${y - s * .15} ${x + s} ${y} C${x + s * .15} ${y + s * .15} ${x + s * .15} ${y + s * .15} ${x} ${y + s} C${x - s * .15} ${y + s * .15} ${x - s * .15} ${y + s * .15} ${x - s} ${y} C${x - s * .15} ${y - s * .15} ${x - s * .15} ${y - s * .15} ${x} ${y - s}Z" fill="#fff" opacity="${o}"/>`;
  const stops = (s) => s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  const lin = (id, x1, y1, x2, y2, s) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`;
  const rad = (id, cx, cy, r, s) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`;
  const shadeR = (id, c = '#2a1a3a', a = .3) => lin(id, '0', '0', '1', '0', [[0, c, 0], [.55, c, 0], [1, c, a]]);
  const shadeB = (id, c = '#2a1a3a', a = .3) => lin(id, '0', '0', '0', '1', [[0, '#fff', .25], [.4, '#fff', 0], [1, c, a]]);
  const mir = (w, el) => `${el} transform="translate(${w},0) scale(-1,1)"`;
  const mirG = (w, inner) => `<g transform="translate(${w},0) scale(-1,1)">${inner}</g>`;
  // 글씨: 흰 테두리 → 진한 테두리 → 색
  const tx = (x, y, size, fill, s, edge) => {
    const base = `x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="900" text-anchor="middle"`;
    if (edge) return `<text ${base} fill="none" stroke="${edge}" stroke-width="${r1(size * .16)}" stroke-linejoin="round">${s}</text><text ${base} fill="${fill}">${s}</text>`;
    return `<text ${base} fill="none" stroke="#fff" stroke-width="${r1(size * .28)}" stroke-linejoin="round">${s}</text>` +
      `<text ${base} fill="none" stroke="${INK}" stroke-width="${r1(size * .12)}" stroke-linejoin="round">${s}</text>` +
      `<text ${base} fill="${fill}">${s}</text>`;
  };
  const strokes = (list, color, w = 2.4) => list.map(([x, y, rot, s = 1]) => `<path d="M${x - 6 * s} ${y} q${6 * s} ${-6 * s} ${12 * s} 0" transform="rotate(${rot} ${x} ${y})" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`).join('');
  const hair = (list, color, w = 2.4, o = .8) => list.map((d) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`).join('');

  const PROPS = {
    // ================= 생일 파티 =================
    partyHat: { w: 160, h: 200, svg: () => {
      const cone = 'M80 22 L144 170 Q80 190 16 170 Z';
      const ruff = 'M12 162 Q80 182 148 162 L151 175 Q80 198 9 175 Z';
      const pom = cloud(ellPts(80, 21, 17, 17, 10, .07), .66);
      return art(160, 200, {
        defs: lin('hat', '0', '0', '1', '1', [[0, '#b5e2ff'], [.5, '#78b6f2'], [1, '#5a6fd6']]) + shadeR('sh', '#1d2a6b', .35) +
          '<pattern id="st" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)"><rect width="9" height="24" fill="#fff" opacity=".32"/></pattern>' +
          lin('ruf', '0', '0', '0', '1', [[0, '#ffc6dc'], [1, '#f07aa6']]) + rad('pom', '.38', '.32', '.8', [[0, '#fff8d0'], [.55, '#ffd35a'], [1, '#e7a42a']]) +
          '<pattern id="rd" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2.2" fill="#fff" opacity=".75"/></pattern>',
        parts: [[`<path d="${cone}"`, 'url(#hat)'], [`<path d="${ruff}"`, 'url(#ruf)'], [`<path d="${pom}"`, 'url(#pom)']],
        details:
          `<path d="${cone}" fill="url(#st)"/><path d="${cone}" fill="url(#sh)"/>` +
          [[70, 78, '#ffe48a'], [98, 110, '#ff9fc0'], [56, 136, '#ffe48a'], [112, 150, '#d6c4ff'], [84, 150, '#ff9fc0'], [78, 108, '#fff']].map(([x, y, c]) =>
            `<circle cx="${x}" cy="${y}" r="6.5" fill="${c}" stroke="${INK}" stroke-width="2.2"/><circle cx="${x - 2}" cy="${y - 2}" r="1.8" fill="#fff" opacity=".9"/>`).join('') +
          '<path d="M72 44 L36 150" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".45"/>' +
          `<path d="${ruff}" fill="url(#rd)"/>` + hair(['M30 168 q2 6 0 12', 'M56 174 q2 6 0 12', 'M80 177 q2 6 0 12', 'M104 174 q2 6 0 12', 'M130 168 q2 6 0 12'], '#d9578a', 2.4, .7) +
          `<path d="${pom}" fill="url(#pom)" stroke="${INK}" stroke-width="4"/>` +
          strokes([[74, 16, -20, .7], [88, 26, 20, .7], [72, 30, 10, .6]], '#c98a1c', 2) +
          '<ellipse cx="73" cy="14" rx="5" ry="3" fill="#fff" opacity=".85" transform="rotate(-30 73 14)"/>' +
          glint(130, 60, 7) + glint(24, 110, 5, .85),
      });
    } },

    cake: { w: 220, h: 200, svg: () => {
      const flame = (x) => `M${x} 4 C${x + 9} 14 ${x + 10} 24 ${x} 30 C${x - 10} 24 ${x - 9} 14 ${x} 4 Z`;
      const drip = 'M44 76 L44 72 Q44 62 56 62 L164 62 Q176 62 176 72 L176 80 Q172 94 166 82 Q160 98 152 82 Q144 92 136 82 Q128 102 120 82 Q112 92 104 82 Q96 98 88 82 Q80 92 72 82 Q64 100 56 82 Q48 92 44 80 Z';
      return art(220, 200, {
        defs: lin('plate', '0', '0', '0', '1', [[0, '#eaf4ff'], [1, '#a8c9ea']]) + lin('t1', '0', '0', '1', '0', [[0, '#ffd2e2'], [.5, '#ffb3cc'], [1, '#e88aac']]) +
          lin('t2', '0', '0', '1', '0', [[0, '#fffaf0'], [.6, '#fbeed8'], [1, '#e8d3b6']]) + lin('icing', '0', '0', '0', '1', [[0, '#ff9fc0'], [1, '#e9668f']]) +
          lin('c1', '0', '0', '1', '0', [[0, '#bfe3ff'], [1, '#6fa8e6']]) + lin('c2', '0', '0', '1', '0', [[0, '#e6dcff'], [1, '#a88ce6']]) +
          rad('fl', '.5', '.65', '.6', [[0, '#fffbe0'], [.45, '#ffd35a'], [1, '#ff8a3d']]) + rad('glow', '.5', '.5', '.5', [[0, '#ffe48a', .6], [1, '#ffe48a', 0]]),
        parts: [['<ellipse cx="110" cy="184" rx="98" ry="10"', 'url(#plate)'], ['<rect x="18" y="112" width="184" height="68" rx="14"', 'url(#t1)'],
          ['<rect x="44" y="62" width="132" height="56" rx="12"', 'url(#t2)'], ['<rect x="80" y="32" width="12" height="34" rx="4"', 'url(#c1)'],
          ['<rect x="128" y="32" width="12" height="34" rx="4"', 'url(#c2)'], [`<path d="${flame(86)}"`, 'url(#fl)'], [`<path d="${flame(134)}"`, 'url(#fl)']],
        details:
          '<circle cx="86" cy="18" r="18" fill="url(#glow)"/><circle cx="134" cy="18" r="18" fill="url(#glow)"/>' +
          '<path d="M86 14 C90 19 90 24 86 27 C82 24 82 19 86 14 Z M134 14 C138 19 138 24 134 27 C130 24 130 19 134 14 Z" fill="#fff" opacity=".85"/>' +
          hair(['M80 42 L92 36', 'M80 52 L92 46', 'M80 62 L92 56', 'M128 42 L140 36', 'M128 52 L140 46', 'M128 62 L140 56'], '#fff', 3, .75) +
          `<path d="${drip}" fill="url(#icing)" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>` +
          '<path d="M54 68 H120" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>' +
          '<path d="M18 138 Q33 150 48 138 Q63 150 78 138 Q93 150 108 138 Q123 150 138 138 Q153 150 168 138 Q183 150 202 138 L202 150 Q183 162 168 150 Q153 162 138 150 Q123 162 108 150 Q93 162 78 150 Q63 162 48 150 Q33 162 18 150 Z" fill="#fff7ee" opacity=".95"/>' +
          [[34, 124, 30, '#ffe48a'], [62, 128, -20, '#9fd6ff'], [150, 126, 40, '#ffe48a'], [184, 124, -30, '#b7f0c8'], [44, 166, 10, '#9fd6ff'], [92, 170, -40, '#ffe48a'], [128, 166, 25, '#d6c4ff'], [172, 168, -15, '#fff']].map(([x, y, r, c]) =>
            `<rect x="${x - 5}" y="${y - 2}" width="10" height="4" rx="2" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join('') +
          '<path d="M26 120 V172" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".4"/><path d="M52 92 V112" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>' +
          '<path d="M24 184 Q110 196 196 184" fill="none" stroke="#fff" stroke-width="2.5" opacity=".6"/>' +
          glint(196, 100, 7) + glint(30, 96, 5, .85),
      });
    } },

    balloons: { w: 200, h: 260, svg: () => {
      const strings = ['M70 140 C84 170 64 196 104 238', 'M136 126 C120 160 140 196 104 238', 'M106 174 C96 196 112 214 104 238'];
      const bow = 'M104 236 C92 226 84 238 92 244 C96 246 100 242 104 236 Z M104 236 C116 226 124 238 116 244 C112 246 108 242 104 236 Z';
      const bal = (id, a, b, c) => rad(id, '.34', '.28', '.9', [[0, a], [.45, b], [1, c]]);
      const shine = (cx, cy, rx, ry) => `<ellipse cx="${cx - rx * .38}" cy="${cy - ry * .4}" rx="${r1(rx * .22)}" ry="${r1(ry * .3)}" fill="#fff" opacity=".7" transform="rotate(-25 ${cx - rx * .38} ${cy - ry * .4})"/>` +
        `<circle cx="${r1(cx - rx * .12)}" cy="${r1(cy - ry * .68)}" r="${r1(rx * .07)}" fill="#fff" opacity=".85"/>` +
        `<path d="M${r1(cx + rx * .55)} ${r1(cy + ry * .1)} Q${r1(cx + rx * .5)} ${r1(cy + ry * .6)} ${r1(cx + rx * .1)} ${r1(cy + ry * .82)}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>`;
      return art(200, 260, {
        defs: bal('b1', '#ffd0cb', '#f4877f', '#c94a45') + bal('b2', '#e3f3ff', '#8ec5ee', '#4f86cc') + bal('b3', '#fff8d2', '#ffd35a', '#d9981f') + lin('bow', '0', '0', '0', '1', [[0, '#ffc6dc'], [1, '#e9668f']]),
        pre: strings.map((d) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`).join('') +
          strings.map((d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`).join(''),
        parts: [['<ellipse cx="70" cy="84" rx="44" ry="52"', 'url(#b1)'], ['<path d="M63 142 L70 133 L77 142 Z"', '#c94a45'],
          ['<ellipse cx="136" cy="70" rx="42" ry="50"', 'url(#b2)'], ['<path d="M129 127 L136 118 L143 127 Z"', '#4f86cc'],
          ['<ellipse cx="106" cy="122" rx="40" ry="48"', 'url(#b3)'], ['<path d="M99 176 L106 168 L113 176 Z"', '#d9981f'],
          [`<path d="${bow}"`, 'url(#bow)']],
        details: shine(70, 84, 44, 52) + shine(136, 70, 42, 50) + shine(106, 122, 40, 48) +
          '<circle cx="104" cy="237" r="3.5" fill="#e9668f" stroke="#4a3f55" stroke-width="2"/>' + glint(178, 30, 7) + glint(24, 160, 5, .85),
      });
    } },

    crown: { w: 220, h: 160, svg: () => {
      const body = 'M20 140 L28 44 L72 92 L110 28 L148 92 L192 44 L200 140 Z';
      return art(220, 160, {
        defs: lin('gold', '0', '0', '1', '1', [[0, '#fff3b0'], [.35, '#ffd35a'], [.7, '#f0b52f'], [1, '#c48a1c']]) + lin('band', '0', '0', '0', '1', [[0, '#ffe07a'], [1, '#c98a1c']]) +
          rad('pearl', '.35', '.3', '.8', [[0, '#ffffff'], [.6, '#ffe3ee'], [1, '#e7a7c2']]) +
          rad('ruby', '.35', '.3', '.8', [[0, '#ffb0b8'], [.5, '#e8334a'], [1, '#8e0b25']]) + rad('sap', '.35', '.3', '.8', [[0, '#cfe9ff'], [.5, '#3f8fe0'], [1, '#1d4f9a']]) +
          rad('emr', '.35', '.3', '.8', [[0, '#d2ffe3'], [.5, '#2fb36a'], [1, '#126b3d']]),
        parts: [[`<path d="${body}"`, 'url(#gold)'], ['<rect x="16" y="116" width="188" height="30" rx="8"', 'url(#band)'],
          ['<circle cx="28" cy="40" r="10"', 'url(#pearl)'], ['<circle cx="110" cy="23" r="11"', 'url(#pearl)'], ['<circle cx="192" cy="40" r="10"', 'url(#pearl)']],
        details:
          '<path d="M72 92 L72 116 M148 92 L148 116" stroke="#b07a14" stroke-width="2.5" opacity=".55"/>' +
          '<path d="M110 40 L96 112 M110 40 L124 112" stroke="#fff" stroke-width="2.5" opacity=".45"/>' +
          '<path d="M34 60 L40 110" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/><path d="M102 52 L88 96" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>' +
          '<path d="M24 122 H196" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/><path d="M22 141 H198" stroke="#9a6a14" stroke-width="2" opacity=".4"/>' +
          `<ellipse cx="110" cy="131" rx="13" ry="10" fill="url(#ruby)" stroke="${INK}" stroke-width="2.8"/>` +
          `<circle cx="62" cy="131" r="8" fill="url(#sap)" stroke="${INK}" stroke-width="2.6"/><circle cx="158" cy="131" r="8" fill="url(#emr)" stroke="${INK}" stroke-width="2.6"/>` +
          [36, 86, 134, 184].map((x) => `<circle cx="${x}" cy="131" r="3.2" fill="#fff8d0" stroke="#b07a14" stroke-width="1.5"/>`).join('') +
          '<path d="M104 126 L108 129 M58 127 L61 129 M154 127 L157 129" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>' +
          '<circle cx="25" cy="37" r="3" fill="#fff"/><circle cx="106" cy="19" r="3.4" fill="#fff"/><circle cx="189" cy="37" r="3" fill="#fff"/>' +
          glint(160, 66, 8) + glint(52, 80, 5, .85),
      });
    } },

    // ================= 동물 친구 =================
    catEars: { w: 300, h: 155, svg: () => {
      const band = 'M30 148 Q150 74 270 148 L270 134 Q150 60 30 134 Z';
      const ear = 'M46 132 C48 98 56 54 70 26 C75 16 83 16 89 24 C106 46 124 76 136 104 Z';
      const inner = 'M66 114 C68 90 73 66 79 48 C90 66 102 86 111 103 Z';
      const one = `<path d="${inner}" fill="url(#in)"/>` + hair(['M74 108 C74 96 76 84 80 74', 'M84 108 C84 98 86 90 88 84', 'M94 106 C94 100 96 96 98 92'], '#fff', 3, .95) +
        hair(['M60 60 l10 4', 'M56 78 l10 4', 'M54 96 l10 4', 'M98 44 l-6 8', 'M112 64 l-8 6'], '#c4632a', 3, .65) +
        '<path d="M62 54 C64 44 68 36 72 30" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>';
      return art(300, 155, {
        defs: lin('band', '0', '0', '0', '1', [[0, '#ffcf9e'], [1, '#d98a4e']]) + lin('ear', '0', '0', '1', '1', [[0, '#ffd8a8'], [.5, '#f5a964'], [1, '#d77a3a']]) +
          lin('in', '0', '0', '0', '1', [[0, '#ffc2d2'], [1, '#f28aa8']]),
        parts: [[`<path d="${band}"`, 'url(#band)'], [`<path d="${ear}"`, 'url(#ear)'], [mir(300, `<path d="${ear}"`), 'url(#ear)']],
        details: one + mirG(300, one) + '<path d="M44 134 Q150 70 256 134" fill="none" stroke="#fff" stroke-width="3" opacity=".45"/>' + glint(150, 72, 7) + glint(20, 100, 5, .8),
      });
    } },

    dogEars: { w: 300, h: 200, svg: () => {
      const ear = 'M70 18 C30 18 10 90 24 158 C34 190 70 182 78 150 C86 110 100 50 70 18 Z';
      const one = '<ellipse cx="44" cy="124" rx="13" ry="22" fill="#8a5f42" opacity=".55" transform="rotate(-8 44 124)"/><ellipse cx="60" cy="70" rx="8" ry="12" fill="#8a5f42" opacity=".45"/>' +
        hair(['M40 40 C30 70 28 110 34 150', 'M54 50 C46 80 46 120 52 160', 'M66 70 C62 100 62 130 66 160'], '#a87555', 2.6, .55) +
        '<path d="M58 30 C40 40 30 70 28 100" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/>' +
        '<path d="M78 60 C84 90 82 130 74 158" fill="none" stroke="#5c3a24" stroke-width="4" stroke-linecap="round" opacity=".3"/>';
      return art(300, 200, {
        defs: lin('ear', '0', '0', '1', '1', [[0, '#e8c09a'], [.5, '#c8996f'], [1, '#93673f']]),
        parts: [[`<path d="${ear}"`, 'url(#ear)'], [mir(300, `<path d="${ear}"`), 'url(#ear)']],
        details: one + mirG(300, one) + glint(96, 30, 7) + glint(214, 186, 5, .8),
      });
    } },

    dogNose: { w: 120, h: 95, svg: () => {
      const nose = 'M18 32 Q60 4 102 32 Q102 72 60 82 Q18 72 18 32 Z';
      return art(120, 95, { halo: 7,
        defs: rad('n', '.4', '.3', '.85', [[0, '#7d6a8c'], [.45, '#3e3248'], [1, '#1c1424']]),
        parts: [[`<path d="${nose}"`, 'url(#n)']],
        details: '<path d="M36 46 C42 42 48 44 50 50 C46 54 40 54 36 46 Z M84 46 C78 42 72 44 70 50 C74 54 80 54 84 46 Z" fill="#120c18"/>' +
          '<path d="M60 56 V74" stroke="#120c18" stroke-width="3" stroke-linecap="round"/>' +
          '<ellipse cx="46" cy="26" rx="16" ry="8" fill="#fff" opacity=".6" transform="rotate(-10 46 26)"/><circle cx="70" cy="22" r="3.5" fill="#fff" opacity=".7"/>' +
          '<path d="M30 62 Q44 76 60 78" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".25"/>',
      });
    } },

    bunnyEars: { w: 200, h: 265, svg: () => {
      const band = 'M18 250 Q100 198 182 250 L182 236 Q100 184 18 236 Z';
      const bow = 'M100 214 C84 200 70 210 76 222 C80 230 92 224 100 214 Z M100 214 C116 200 130 210 124 222 C120 230 108 224 100 214 Z';
      const earIn = (cx, rot) => `<ellipse cx="${cx}" cy="112" rx="14" ry="68" fill="url(#in)" transform="rotate(${rot} ${cx} 112)"/>` +
        `<path d="M${cx} 60 C${cx - 6} 90 ${cx - 6} 130 ${cx} 168" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55" transform="rotate(${rot} ${cx} 112)"/>` +
        `<path d="M${cx - 18} 50 C${cx - 26} 80 ${cx - 26} 120 ${cx - 20} 150" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9" transform="rotate(${rot} ${cx} 112)"/>`;
      return art(200, 265, {
        defs: rad('fur', '.4', '.3', '.9', [[0, '#ffffff'], [.7, '#f5f2fa'], [1, '#d9d2e6']]) + lin('in', '0', '0', '0', '1', [[0, '#ffd3e0'], [.5, '#ffa9c4'], [1, '#f28aa8']]) +
          lin('band', '0', '0', '0', '1', [[0, '#ffc6dc'], [1, '#e9668f']]) + lin('bow', '0', '0', '1', '1', [[0, '#ffd3e0'], [1, '#e9668f']]) +
          '<pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="2.4" fill="#fff" opacity=".8"/></pattern>',
        parts: [['<ellipse cx="68" cy="110" rx="30" ry="95" transform="rotate(-10 68 110)"', 'url(#fur)'], ['<ellipse cx="132" cy="110" rx="30" ry="95" transform="rotate(10 132 110)"', 'url(#fur)'],
          [`<path d="${band}"`, 'url(#band)'], [`<path d="${bow}"`, 'url(#bow)'], ['<circle cx="100" cy="215" r="7"', '#e9668f']],
        details: earIn(68, -10) + earIn(132, 10) + `<path d="${band}" fill="url(#dots)"/>` +
          '<path d="M84 210 C82 214 84 218 88 218 M116 210 C118 214 116 218 112 218" fill="none" stroke="#c4467a" stroke-width="2" stroke-linecap="round"/>' +
          '<circle cx="98" cy="213" r="2" fill="#fff"/><path d="M80 206 C84 204 88 206 90 210" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>' +
          glint(176, 40, 7) + glint(24, 60, 5, .85),
      });
    } },

    bearEars: { w: 300, h: 130, svg: () => {
      const band = 'M40 122 Q150 66 260 122 L260 108 Q150 52 40 108 Z';
      const one = '<circle cx="62" cy="62" r="24" fill="url(#in)"/>' + strokes([[30, 40, -50], [40, 24, -20], [24, 66, -80], [94, 34, 40]], '#7a5236', 2.4) +
        '<path d="M34 50 C38 34 50 24 64 22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/><ellipse cx="56" cy="54" rx="6" ry="4" fill="#fff" opacity=".6"/>';
      return art(300, 130, {
        defs: lin('band', '0', '0', '0', '1', [[0, '#b38463'], [1, '#7a5236']]) + rad('ear', '.4', '.35', '.8', [[0, '#d9ae86'], [.6, '#b88761'], [1, '#8a5f42']]) +
          rad('in', '.45', '.4', '.7', [[0, '#ffd3dc'], [1, '#e98aa3']]),
        parts: [[`<path d="${band}"`, 'url(#band)'], ['<circle cx="62" cy="62" r="46"', 'url(#ear)'], [mir(300, '<circle cx="62" cy="62" r="46"'), 'url(#ear)']],
        details: one + mirG(300, one) + '<path d="M56 110 Q150 60 244 110" fill="none" stroke="#fff" stroke-width="3" opacity=".35"/>' + glint(150, 50, 7),
      });
    } },

    bearPaw: { w: 160, h: 185, svg: () => {
      const toes = [[38, 74, 13], [64, 54, 13], [96, 54, 13], [122, 74, 13]];
      return art(160, 185, {
        defs: rad('paw', '.4', '.35', '.85', [[0, '#dcb08a'], [.6, '#b88761'], [1, '#86593c']]) + lin('pad', '0', '0', '0', '1', [[0, '#ffc9d6'], [1, '#ea8aa6']]),
        parts: [['<ellipse cx="80" cy="112" rx="62" ry="64"', 'url(#paw)']],
        details: `<path d="M48 136 C48 112 64 104 80 104 C96 104 112 112 112 136 C112 152 96 156 80 152 C64 156 48 152 48 136 Z" fill="url(#pad)" stroke="${INK}" stroke-width="2.8"/>` +
          toes.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r + 2}" fill="url(#pad)" stroke="${INK}" stroke-width="2.6"/><ellipse cx="${x - 3}" cy="${y - 5}" rx="4" ry="2.6" fill="#fff" opacity=".85"/>`).join('') +
          '<ellipse cx="68" cy="116" rx="9" ry="4.5" fill="#fff" opacity=".8" transform="rotate(-20 68 116)"/>' +
          strokes([[28, 140, 60], [40, 162, 30], [132, 140, -60], [120, 162, -30], [80, 172, 0]], '#7a5236', 2.4) +
          '<path d="M30 92 C34 74 44 62 58 56" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45"/>' + glint(140, 46, 6),
      });
    } },

    // ================= 엽기 얼굴 =================
    mustache: { w: 240, h: 100, svg: () => {
      const m = 'M120 40 C100 18 70 18 50 40 C35 55 20 60 8 50 C14 82 50 92 80 77 C100 67 112 59 120 57 C128 59 140 67 160 77 C190 92 226 82 232 50 C220 60 205 55 190 40 C170 18 140 18 120 40 Z';
      const side = hair(['M100 34 C84 30 66 34 54 46', 'M108 46 C90 42 72 50 58 62', 'M112 54 C94 56 76 66 60 76', 'M44 52 C34 60 24 64 14 60'], '#a9785f', 2.6, .8);
      return art(240, 100, { halo: 7,
        defs: lin('m', '0', '0', '0', '1', [[0, '#9a6d58'], [.5, '#6b4b3e'], [1, '#3f2a22']]),
        parts: [[`<path d="${m}"`, 'url(#m)']],
        details: side + mirG(240, side) + '<path d="M60 36 Q80 26 100 36 M140 36 Q160 26 180 36" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45"/>' +
          '<path d="M120 44 V56" stroke="#2a1a14" stroke-width="2.5" stroke-linecap="round" opacity=".5"/>',
      });
    } },

    bigGlasses: { w: 300, h: 135, svg: () => {
      const ring = (cx) => `M${cx - 56} 68 a56 56 0 1 0 112 0 a56 56 0 1 0 -112 0 Z M${cx - 40} 68 a40 40 0 1 0 80 0 a40 40 0 1 0 -80 0 Z`;
      const lens = (cx) => `<circle cx="${cx}" cy="68" r="40" fill="#bfe3ff" opacity=".22"/>` +
        `<path d="M${cx - 26} ${68 - 4} L${cx - 6} ${68 - 26}" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".6"/><path d="M${cx - 18} ${68 + 12} L${cx + 10} ${68 - 16}" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".45"/>` +
        `<path d="M${cx - 44} 50 A48 48 0 0 1 ${cx - 6} 22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>` +
        `<path d="M${cx + 44} 86 A48 48 0 0 1 ${cx + 10} 114" fill="none" stroke="#7a1420" stroke-width="4" stroke-linecap="round" opacity=".3"/>`;
      return art(300, 135, {
        defs: lin('fr', '0', '0', '0', '1', [[0, '#ff9b8f'], [.5, '#e8443f'], [1, '#a81e2a']]),
        parts: [['<path d="M28 60 L8 52"', '#c42f35', 8], ['<path d="M272 60 L292 52"', '#c42f35', 8],
          [`<path fill-rule="evenodd" d="${ring(84)} ${ring(216)}"`, 'url(#fr)'], ['<rect x="134" y="54" width="32" height="14" rx="7"', 'url(#fr)']],
        details: lens(84) + lens(216) +
          `<rect x="138" y="48" width="24" height="26" rx="3" fill="#fffaf0" stroke="${INK}" stroke-width="2.6" transform="rotate(-8 150 61)"/>` +
          '<path d="M142 56 L158 54 M143 62 L159 60 M144 68 L158 66" stroke="#d9cbb5" stroke-width="2" stroke-linecap="round" transform="rotate(-8 150 61)"/>' +
          glint(272, 24, 7) + glint(30, 112, 5, .85),
      });
    } },

    afro: { w: 300, h: 220, svg: () => {
      const outer = []; for (let a = 150; a <= 390; a += 15) { const t = a * Math.PI / 180; outer.push([150 + Math.cos(t) * 138 * (a % 30 ? .97 : 1), 122 + Math.sin(t) * 106 * (a % 30 ? .97 : 1)]); }
      const inner = [[252, 190], [230, 152], [198, 128], [150, 120], [102, 128], [70, 152], [48, 190]];
      const d = cloud(outer.concat(inner), .6);
      const curls = []; let s = 7;
      const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      for (let i = 0; i < 46; i++) {
        const x = 30 + rnd() * 240, y = 30 + rnd() * 150;
        if (Math.hypot((x - 150) / 108, (y - 190) / 74) < 1) continue;
        if (Math.hypot((x - 150) / 130, (y - 122) / 100) > .95) continue;
        curls.push([r1(x), r1(y), Math.round(rnd() * 360), .7 + rnd() * .5]);
      }
      return art(300, 220, {
        defs: rad('afro', '.42', '.3', '.85', [[0, '#8a6150'], [.6, '#5e3f33'], [1, '#3a251d']]) + lin('pick', '0', '0', '1', '0', [[0, '#ffe58a'], [1, '#e0a52a']]) +
          rad('ball', '.35', '.3', '.8', [[0, '#ffb0a8'], [.5, '#ef4a48'], [1, '#a81e2a']]),
        parts: [[`<path d="${d}"`, 'url(#afro)'], ['<rect x="244" y="22" width="12" height="58" rx="5" transform="rotate(20 250 60)"', 'url(#pick)'], ['<circle cx="243" cy="21" r="12"', 'url(#ball)']],
        details: strokes(curls, '#9a705d', 2.6) + strokes(curls.filter((_, i) => i % 3 === 0).map(([x, y, r, k]) => [x + 6, y + 8, r + 90, k * .8]), '#2a1a14', 2.2) +
          '<path d="M60 70 C80 40 120 24 150 22" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".18"/>' +
          '<circle cx="239" cy="16" r="3.5" fill="#fff" opacity=".9"/><path d="M246 40 L238 64" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6" transform="rotate(20 250 60)"/>' +
          glint(32, 40, 6, .9),
      });
    } },

    lolBubble: { w: 240, h: 170, svg: (lang) => art(240, 170, {
      defs: lin('bb', '0', '0', '0', '1', [[0, '#ffffff'], [1, '#efe8ff']]),
      parts: [['<path d="M60 118 L38 162 L104 124 Z"', 'url(#bb)'], ['<rect x="10" y="10" width="220" height="120" rx="50"', 'url(#bb)']],
      details: '<rect x="16" y="16" width="208" height="108" rx="45" fill="url(#bb)"/><path d="M58 112 L46 146 L96 120 Z" fill="#f3eeff"/>' +
        '<path d="M40 30 Q60 22 84 22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' +
        (lang === 'ko' ? tx(120, 90, 54, '#e8443f', 'ㅋㅋㅋ') : tx(120, 90, 54, '#e8443f', 'LOL!')) +
        '<path d="M214 22 l8 -10 M224 36 l12 -4 M200 14 l2 -10" stroke="#8b6fd6" stroke-width="4" stroke-linecap="round"/>',
    }) },

    // ================= 교회·가족 행사 =================
    wing: { w: 200, h: 240, svg: () => {
      const w = 'M20 40 C90 0 190 20 185 90 C150 85 120 95 100 110 C140 115 165 130 170 165 C130 160 105 165 85 175 C110 185 125 205 120 230 C70 220 30 180 20 120 Z';
      const row = (pts, c) => {
        let d = `M${pts[0][0]} ${pts[0][1]}`;
        for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; d += ` Q${r1((x0 + x1) / 2 + (y1 - y0) * .35)} ${r1((y0 + y1) / 2 - (x1 - x0) * .35)} ${x1} ${y1}`; }
        return `<path d="${d}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
      };
      return art(200, 240, {
        defs: lin('wg', '0', '0', '1', '1', [[0, '#ffffff'], [.6, '#f2f6fd'], [1, '#c9d9ee']]) + lin('wg2', '0', '0', '0', '1', [[0, '#fff', 0], [1, '#9fb7da', .35]]),
        parts: [[`<path d="${w}"`, 'url(#wg)']],
        details: `<path d="${w}" fill="url(#wg2)"/>` +
          row([[36, 66], [66, 50], [100, 46], [134, 52], [164, 70]], '#b9cbe6') + row([[34, 104], [56, 98], [80, 100], [104, 106]], '#b9cbe6') +
          row([[36, 140], [66, 138], [96, 142], [128, 150], [152, 160]], '#b9cbe6') + row([[40, 174], [60, 180], [82, 190], [100, 206]], '#b9cbe6') +
          hair(['M60 112 L36 128', 'M90 150 L60 164', 'M70 186 L48 196', 'M120 76 L80 90'], '#d6e2f2', 2.4, .9) +
          '<path d="M34 46 C80 16 140 18 170 50" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' +
          glint(170, 30, 7) + glint(40, 210, 5, .85),
      });
    } },

    halo: { w: 200, h: 80, svg: () => art(200, 80, { halo: 7,
      defs: lin('hl', '0', '0', '0', '1', [[0, '#fff3b0'], [.45, '#ffd35a'], [1, '#c98a1c']]),
      parts: [['<path fill-rule="evenodd" d="M12 40 a88 26 0 1 0 176 0 a88 26 0 1 0 -176 0 Z M30 40 a70 14 0 1 0 140 0 a70 14 0 1 0 -140 0 Z"', 'url(#hl)']],
      details: '<path d="M30 40 a70 14 0 0 1 140 0" fill="none" stroke="#a8721a" stroke-width="2.5" opacity=".5"/>' +
        '<path d="M38 24 Q70 15 104 15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>' +
        '<path d="M150 58 Q168 54 178 46" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/>' + glint(176, 20, 7) + glint(22, 60, 5, .85),
    }) },

    hallelujah: { w: 260, h: 170, svg: (lang) => art(260, 170, {
      defs: lin('bb', '0', '0', '0', '1', [[0, '#fffdf2'], [1, '#ffefb8']]),
      parts: [['<path d="M70 118 L46 162 L112 124 Z"', 'url(#bb)'], ['<rect x="10" y="10" width="240" height="120" rx="48"', 'url(#bb)']],
      details: '<rect x="16" y="16" width="228" height="108" rx="43" fill="url(#bb)"/><path d="M68 112 L54 146 L104 120 Z" fill="#fff4cf"/>' +
        '<rect x="22" y="22" width="216" height="96" rx="38" fill="none" stroke="#f0c75a" stroke-width="2.5" stroke-dasharray="2 8" stroke-linecap="round"/>' +
        (lang === 'ko' ? tx(130, 86, 40, '#f0a92a', '할렐루야!') : tx(130, 84, 34, '#f0a92a', 'Hallelujah!')) +
        `<path d="M228 26 C230 36 232 38 242 40 C232 42 230 44 228 54 C226 44 224 42 214 40 C224 38 226 36 228 26 Z" fill="#ffd35a" stroke="${INK}" stroke-width="2"/>` +
        '<path d="M44 30 Q66 22 92 22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    }) },

    dove: { w: 220, h: 180, svg: () => {
      const wing = 'M80 104 C68 54 104 20 150 28 C128 50 128 82 116 108 Z';
      return art(220, 180, {
        defs: lin('body', '0', '0', '0', '1', [[0, '#ffffff'], [.6, '#f2f6fd'], [1, '#cddbee']]) + lin('wg', '0', '0', '1', '1', [[0, '#ffffff'], [1, '#d3e0f2']]) +
          lin('beak', '0', '0', '1', '1', [[0, '#ffd09e'], [1, '#f08a3d']]) + lin('leaf', '0', '0', '1', '1', [[0, '#a8e6b8'], [1, '#3e9a5e']]),
        pre: '<path d="M206 78 Q208 112 182 132" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/>',
        parts: [['<path d="M42 108 L6 86 L14 112 L4 130 L18 140 Z"', 'url(#body)'], ['<ellipse cx="108" cy="112" rx="72" ry="40"', 'url(#body)'],
          ['<circle cx="166" cy="72" r="27"', 'url(#body)'], [`<path d="${wing}"`, 'url(#wg)'], ['<path d="M190 64 L216 72 L190 82 Z"', 'url(#beak)'],
          ['<path d="M206 80 Q208 112 182 132"', '#5aa872', 4],
          ['<ellipse cx="200" cy="102" rx="10" ry="5.5" transform="rotate(-40 200 102)"', 'url(#leaf)'], ['<ellipse cx="190" cy="122" rx="10" ry="5.5" transform="rotate(30 190 122)"', 'url(#leaf)'],
          ['<ellipse cx="208" cy="118" rx="9" ry="5" transform="rotate(70 208 118)"', 'url(#leaf)'], ['<circle cx="196" cy="134" r="5"', '#6b4fa0']],
        details: '<circle cx="172" cy="66" r="5" fill="#2a2030"/><circle cx="170.5" cy="64.5" r="1.8" fill="#fff"/><ellipse cx="160" cy="82" rx="7" ry="4" fill="#ff9fb0" opacity=".55"/>' +
          hair(['M96 72 C106 60 118 50 134 44', 'M98 88 C108 78 116 70 126 64', 'M104 100 C110 94 116 88 120 84'], '#b9cbe6', 2.6, .9) +
          hair(['M12 96 L36 108', 'M10 120 L36 114', 'M16 134 L38 120'], '#c9d6ea', 2.2, .9) +
          '<path d="M60 126 C80 142 120 148 150 136" fill="none" stroke="#b9cbe6" stroke-width="3" stroke-linecap="round" opacity=".8"/>' +
          '<path d="M90 64 C100 46 118 36 140 34" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M194 102 L206 102 M184 122 L196 122" stroke="#2e7a48" stroke-width="1.6" stroke-linecap="round" opacity=".7"/><circle cx="194" cy="132" r="1.6" fill="#fff"/>' +
          '<path d="M192 70 L212 72" stroke="#c4621f" stroke-width="1.6" opacity=".6"/>' + glint(30, 60, 6) + glint(120, 160, 5, .85),
      });
    } },

    familyHeart: { w: 220, h: 200, svg: (lang) => {
      const h = 'M110 186 C40 136 10 100 10 62 C10 32 34 12 62 12 C84 12 100 24 110 42 C120 24 136 12 158 12 C186 12 210 32 210 62 C210 100 180 136 110 186 Z';
      return art(220, 200, {
        defs: rad('ht', '.35', '.3', '.85', [[0, '#ffb6ae'], [.45, '#f4877f'], [.9, '#d1504f'], [1, '#b43c40']]),
        parts: [[`<path d="${h}"`, 'url(#ht)']],
        details: '<path d="M34 92 C28 66 38 40 62 32" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".55"/><circle cx="40" cy="108" r="4" fill="#fff" opacity=".7"/>' +
          '<path d="M178 100 C164 132 140 156 112 176" fill="none" stroke="#8e1b27" stroke-width="5" stroke-linecap="round" opacity=".22"/>' +
          (lang === 'ko' ? tx(110, 104, 34, '#fff', '우리 가족', '#a8323a') : tx(110, 104, 36, '#fff', 'Family', '#a8323a')) +
          glint(176, 40, 8) + glint(150, 150, 5, .8),
      });
    } },

    // ================= 공용 장식 =================
    sparkle: { w: 100, h: 100, svg: () => art(100, 100, { halo: 6, line: 3.5,
      defs: lin('sp', '0', '0', '1', '1', [[0, '#fff7c2'], [.5, '#ffd35a'], [1, '#e6a12a']]),
      parts: [['<path d="M50 8 C55 38 62 45 92 50 C62 55 55 62 50 92 C45 62 38 55 8 50 C38 45 45 38 50 8 Z"', 'url(#sp)']],
      details: '<path d="M50 24 C52 40 56 46 66 50" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>',
    }) },

    star: { w: 100, h: 96, svg: () => art(100, 96, { halo: 6, line: 3.5,
      defs: rad('st', '.38', '.32', '.8', [[0, '#fff7c2'], [.5, '#ffd35a'], [1, '#e09a24']]),
      parts: [['<path d="M50 8 L61 36 L91 37 L67 55 L76 85 L50 68 L24 85 L33 55 L9 37 L39 36 Z"', 'url(#st)']],
      details: '<path d="M44 30 L38 44 L24 44" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>' +
        '<path d="M66 60 L70 76" stroke="#b9781a" stroke-width="2.5" stroke-linecap="round" opacity=".4"/>',
    }) },

    confetti: { w: 120, h: 100, svg: () => art(120, 100, { halo: 5, line: 3,
      defs: lin('c1', '0', '0', '0', '1', [[0, '#ffb3ab'], [1, '#e8443f']]) + lin('c2', '0', '0', '0', '1', [[0, '#cfe9ff'], [1, '#5a9ee6']]) +
        rad('c3', '.35', '.3', '.8', [[0, '#fff7c2'], [1, '#f0b52f']]) + lin('c4', '0', '0', '0', '1', [[0, '#e6dcff'], [1, '#9f84e0']]) + rad('c5', '.35', '.3', '.8', [[0, '#d6ffe4'], [1, '#3eb46e']]),
      parts: [['<rect x="14" y="20" width="26" height="12" rx="5" transform="rotate(-25 27 26)"', 'url(#c1)'], ['<rect x="66" y="12" width="26" height="12" rx="5" transform="rotate(30 79 18)"', 'url(#c2)'],
        ['<circle cx="58" cy="60" r="9"', 'url(#c3)'], ['<rect x="78" y="66" width="24" height="12" rx="5" transform="rotate(-15 90 72)"', 'url(#c4)'], ['<circle cx="26" cy="74" r="8"', 'url(#c5)']],
      details: '<path d="M18 24 L34 17" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".75" transform="rotate(-2 27 26)"/><path d="M70 14 L84 22" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>' +
        '<circle cx="55" cy="57" r="2.6" fill="#fff" opacity=".85"/><circle cx="23.5" cy="71.5" r="2.3" fill="#fff" opacity=".85"/><path d="M82 70 L96 67" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>',
    }) },

    pawPrint: { w: 100, h: 100, svg: () => art(100, 100, { halo: 6, line: 3.5,
      defs: rad('pw', '.38', '.32', '.85', [[0, '#e3bd98'], [.6, '#c8a07a'], [1, '#93673f']]),
      parts: [['<ellipse cx="50" cy="64" rx="22" ry="19"', 'url(#pw)']].concat([[24, 38], [40, 22], [60, 22], [76, 38]].map(([x, y]) => [`<circle cx="${x}" cy="${y}" r="9"`, 'url(#pw)'])),
      details: '<ellipse cx="43" cy="58" rx="7" ry="4" fill="#fff" opacity=".55" transform="rotate(-20 43 58)"/>' +
        [[24, 38], [40, 22], [60, 22], [76, 38]].map(([x, y]) => `<circle cx="${x - 3}" cy="${y - 3}" r="2.4" fill="#fff" opacity=".7"/>`).join(''),
    }) },

    smallHeart: { w: 100, h: 92, svg: () => art(100, 92, { halo: 6, line: 3.5,
      defs: rad('sh', '.35', '.3', '.85', [[0, '#ffe0ea'], [.5, '#f9a3c2'], [1, '#e0699a']]),
      parts: [['<path d="M50 84 C18 62 6 46 6 30 C6 16 17 8 29 8 C39 8 46 14 50 22 C54 14 61 8 71 8 C83 8 94 16 94 30 C94 46 82 62 50 84 Z"', 'url(#sh)']],
      details: '<path d="M18 36 C16 26 22 18 30 16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/><circle cx="22" cy="46" r="2.5" fill="#fff" opacity=".7"/>',
    }) },
  };

  Object.assign(window.PosePopArt.PROPS, PROPS);   // 같은 이름의 기존 소품을 고급판으로 바꿔 끼우기
})();
