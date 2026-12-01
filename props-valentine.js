/* 포즈팝 — 발렌타인 소품 (하트 머리띠, 하트 선글라스, 큐피드 활, 러브레터, 뽀뽀 입술)
 * 크리스마스 고급판과 같은 스타일: 흰 스티커 테두리 + 진한 외곽선 + 그라데이션·광택·질감.
 */
(function () {
  const INK = '#4a3f55';

  // 조각마다 흰 테두리 → 진한 외곽선 → 색 순서로 그린다. 선 조각(sw)은 굵은 선으로 같은 처리.
  function art(w, h, { defs = '', parts, details = '', halo = 8, line = 4.5, ox = 0, oy = 0 }) {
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
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-ox} ${-oy} ${w} ${h}" width="${w * 2}" height="${h * 2}"><defs>${defs}</defs>` +
      layer('halo') + layer('ink') + layer('color') + details + `</svg>`;
  }
  const r1 = (n) => Math.round(n * 10) / 10;
  // 하트 (cx, cy 가운데, s 크기, 아래쪽이 뾰족)
  const heart = (cx, cy, s) => `M${r1(cx)} ${r1(cy + .9 * s)} C${r1(cx - 1.3 * s)} ${r1(cy + .05 * s)} ${r1(cx - 1.1 * s)} ${r1(cy - 1.05 * s)} ${r1(cx)} ${r1(cy - .42 * s)} C${r1(cx + 1.1 * s)} ${r1(cy - 1.05 * s)} ${r1(cx + 1.3 * s)} ${r1(cy + .05 * s)} ${r1(cx)} ${r1(cy + .9 * s)} Z`;
  const glint = (x, y, s, o = 0.95) =>
    `<path d="M${x} ${y - s} C${x + s * .15} ${y - s * .15} ${x + s * .15} ${y - s * .15} ${x + s} ${y} C${x + s * .15} ${y + s * .15} ${x + s * .15} ${y + s * .15} ${x} ${y + s} C${x - s * .15} ${y + s * .15} ${x - s * .15} ${y + s * .15} ${x - s} ${y} C${x - s * .15} ${y - s * .15} ${x - s * .15} ${y - s * .15} ${x} ${y - s}Z" fill="#fff" opacity="${o}"/>`;
  const stops = (s) => s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  const lin = (id, x1, y1, x2, y2, s, user) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${user ? ' gradientUnits="userSpaceOnUse"' : ''}>${stops(s)}</linearGradient>`;
  const rad = (id, cx, cy, r, s) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(s)}</radialGradient>`;
  const RED = (id) => rad(id, '.35', '.3', '.85', [[0, '#ff9aa8'], [.4, '#f0384f'], [.85, '#b3122f'], [1, '#8e0b25']]);
  const PINK = (id) => rad(id, '.35', '.3', '.85', [[0, '#ffd3e0'], [.45, '#ff86ab'], [1, '#d94b7c']]);
  // 하트 광택: 왼쪽 위 볼록한 하이라이트 + 작은 점
  const heartShine = (cx, cy, s) =>
    `<path d="M${r1(cx - .78 * s)} ${r1(cy - .05 * s)} C${r1(cx - .82 * s)} ${r1(cy - .55 * s)} ${r1(cx - .45 * s)} ${r1(cy - .72 * s)} ${r1(cx - .2 * s)} ${r1(cy - .5 * s)}" fill="none" stroke="#fff" stroke-width="${r1(s * .16)}" stroke-linecap="round" opacity=".85"/>` +
    `<circle cx="${r1(cx - .72 * s)}" cy="${r1(cy + .18 * s)}" r="${r1(s * .07)}" fill="#fff" opacity=".8"/>` +
    `<path d="M${r1(cx + .1 * s)} ${r1(cy + .72 * s)} C${r1(cx + .55 * s)} ${r1(cy + .35 * s)} ${r1(cx + .85 * s)} ${r1(cy + .05 * s)} ${r1(cx + .85 * s)} ${r1(cy - .3 * s)}" fill="none" stroke="#5e0618" stroke-width="${r1(s * .1)}" stroke-linecap="round" opacity=".25"/>`;

  // 용수철: (x1,y1)에서 (x2,y2)까지 꼬불꼬불
  function coil(x1, y1, x2, y2, n, amp) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, px = -uy, py = ux;
    let d = `M${r1(x1)} ${r1(y1)}`;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, sgn = i % 2 ? -1 : 1;
      const mx = x1 + dx * (t0 + t1) / 2 + px * amp * sgn, my = y1 + dy * (t0 + t1) / 2 + py * amp * sgn;
      d += ` Q${r1(mx + ux * 4)} ${r1(my + uy * 4)} ${r1(x1 + dx * t1)} ${r1(y1 + dy * t1)}`;
    }
    return d;
  }

  const PROPS = {
    // ---------- 하트 더듬이 머리띠 ----------
    heartBoppers: { w: 300, h: 182, svg: () => {
      const band = 'M40 190 Q150 128 260 190 L260 174 Q150 112 40 174 Z';
      const sL = coil(104, 152, 86, 96, 6, 8), sR = coil(196, 152, 214, 96, 6, 8);
      const hL = heart(80, 72, 40), hR = heart(220, 72, 40);
      return art(300, 182, { oy: -16,
        defs: lin('band', '0', '0', '0', '1', [[0, '#ff9fbf'], [1, '#e2588a']]) + RED('h1') + RED('h2') +
          '<pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><path d="' + heart(8, 8, 3.4) + '" fill="#fff" opacity=".6"/></pattern>' +
          lin('wire', '0', '0', '1', '0', [[0, '#ffd6e3'], [1, '#ff8fb3']]),
        parts: [[`<path d="${band}"`, 'url(#band)'], [`<path d="${sL}"`, '#ffb3ca', 5], [`<path d="${sR}"`, '#ffb3ca', 5],
          [`<path d="${hL}"`, 'url(#h1)'], [`<path d="${hR}"`, 'url(#h2)']],
        details:
          `<path d="${band}" fill="url(#dots)"/>` +
          '<path d="M56 178 Q150 124 244 178" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>' +
          `<path d="${sL}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7" transform="translate(-1.2 -1)"/><path d="${sR}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7" transform="translate(-1.2 -1)"/>` +
          heartShine(80, 72, 40) + heartShine(220, 72, 40) +
          glint(150, 50, 7) + glint(270, 98, 5, .85) + glint(30, 104, 4, .8),
      });
    } },

    // ---------- 하트 선글라스 ----------
    heartGlasses: { w: 300, h: 140, svg: () => {
      const oL = heart(82, 66, 62), oR = heart(218, 66, 62), iL = heart(82, 68, 47), iR = heart(218, 68, 47);
      return art(300, 140, { oy: -6,
        defs: lin('frame', '0', '0', '0', '1', [[0, '#ff8fb3'], [.5, '#f0457a'], [1, '#c22a5c']]) +
          lin('lens', '0', '0', '.4', '1', [[0, '#7b3b8f'], [.55, '#c0407a'], [1, '#ff9a7a']]) +
          lin('lensTop', '0', '0', '0', '1', [[0, '#1a0f2e', .45], [.5, '#1a0f2e', 0]]),
        parts: [['<path d="M8 50 L30 44"', '#e84a80', 9], ['<path d="M292 50 L270 44"', '#e84a80', 9],
          [`<path d="${oL}"`, 'url(#frame)'], [`<path d="${oR}"`, 'url(#frame)'], ['<rect x="130" y="44" width="40" height="14" rx="7"', 'url(#frame)']],
        details:
          [iL, iR].map((d) => `<path d="${d}" fill="url(#lens)" stroke="${INK}" stroke-width="3.5"/><path d="${d}" fill="url(#lensTop)"/>`).join('') +
          [[82, 68], [218, 68]].map(([x, y]) =>
            `<path d="M${x - 34} ${y - 10} C${x - 34} ${y - 30} ${x - 16} ${y - 38} ${x - 4} ${y - 24}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".75"/>` +
            `<path d="M${x - 30} ${y + 10} L${x - 18} ${y - 2}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>` +
            `<path d="M${x + 6} ${y + 26} L${x + 26} ${y + 6}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>`).join('') +
          '<path d="M40 30 C52 18 70 14 82 22 M176 30 C188 18 206 14 218 22" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/>' +
          '<path d="M136 48 H164" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>' +
          glint(252, 24, 8) + glint(112, 108, 5, .85),
      });
    } },

    // ---------- 큐피드 활과 하트 화살 ----------
    cupidBow: { w: 230, h: 250, svg: () => {
      const bow = 'M66 24 C150 60 150 190 66 226';
      const tipL = heart(66, 22, 12), tipR = heart(66, 228, 12);
      const featherT = 'M30 125 L14 104 C24 102 40 106 52 120 Z', featherB = 'M30 125 L14 146 C24 148 40 144 52 130 Z';
      return art(230, 250, {
        defs: lin('gold', '0', '0', '230', '0', [[0, '#fff2b0'], [.4, '#f4c443'], [1, '#b7801c']], true) +
          lin('shaft', '0', '0', '0', '1', [[0, '#e7b98b'], [1, '#a8714a']]) +
          lin('fea', '0', '0', '1', '1', [[0, '#ffe0ea'], [1, '#ff8fb3']]) + RED('ah') + RED('t1') + RED('t2'),
        parts: [[`<path d="${bow}"`, 'url(#gold)', 13], ['<path d="M34 125 L194 125"', '#c9905f', 6],
          [`<path d="${featherT}"`, 'url(#fea)'], [`<path d="${featherB}"`, 'url(#fea)'],
          [`<path d="${heart(206, 125, 22)}" transform="rotate(-90 206 125)"`, 'url(#ah)'],
          [`<path d="${tipL}"`, 'url(#t1)'], [`<path d="${tipR}"`, 'url(#t2)']],
        details:
          '<path d="M64 30 L40 125 L64 220" fill="none" stroke="#4a3f55" stroke-width="4.2"/><path d="M64 30 L40 125 L64 220" fill="none" stroke="#fff6e0" stroke-width="2"/>' +
          '<path d="M72 34 C134 70 136 120 128 150" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>' +
          '<path d="M118 110 l8 6 M118 140 l8 -6" stroke="#9a6a14" stroke-width="2.4" stroke-linecap="round"/>' +
          '<path d="M38 123 H186" stroke="#fff" stroke-width="1.8" opacity=".55"/>' +
          '<path d="M22 108 L40 120 M20 116 L36 124 M22 142 L40 130 M20 134 L36 126" stroke="#e2588a" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>' +
          `<g transform="rotate(-90 206 125)">${heartShine(206, 125, 22)}</g>` +
          '<circle cx="60" cy="18" r="2.4" fill="#fff"/><circle cx="60" cy="224" r="2.4" fill="#fff"/>' +
          glint(214, 92, 7) + glint(150, 40, 5, .85),
      });
    } },

    // ---------- 러브레터 ----------
    loveLetter: { w: 230, h: 190, svg: () => {
      const paper = '<rect x="50" y="14" width="130" height="104" rx="6" transform="rotate(-7 115 66)"';
      const back = 'M22 78 Q22 66 34 66 L196 66 Q208 66 208 78 L208 168 Q208 180 196 180 L34 180 Q22 180 22 168 Z';
      const front = 'M22 86 L115 140 L208 86 L208 168 Q208 180 196 180 L34 180 Q22 180 22 168 Z';
      return art(230, 190, {
        defs: lin('env', '0', '0', '0', '1', [[0, '#fff1f4'], [1, '#ffc9d8']]) + lin('envF', '0', '0', '0', '1', [[0, '#ffe4ec'], [1, '#ffb1c6']]) +
          lin('paper', '0', '0', '0', '1', [[0, '#ffffff'], [1, '#fff5e8']]) + RED('seal') +
          lin('inside', '0', '0', '0', '1', [[0, '#e88aa6'], [1, '#ffc0d1']]),
        parts: [[`<path d="${back}"`, 'url(#env)'], [paper, 'url(#paper)'], [`<path d="${front}"`, 'url(#envF)'], [`<path d="${heart(115, 140, 22)}"`, 'url(#seal)']],
        details:
          `${paper} fill="url(#paper)" stroke="${INK}" stroke-width="3"/>` +
          '<g transform="rotate(-7 115 66)"><path d="M68 40 H128 M68 54 H160 M68 68 H150 M68 82 H118" stroke="#d9c8d0" stroke-width="3.2" stroke-linecap="round"/>' +
          `<path d="${heart(152, 40, 9)}" fill="#ff6b8a" stroke="${INK}" stroke-width="2"/></g>` +
          `<path d="${front}" fill="url(#envF)" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>` +
          '<path d="M22 168 L92 124 M208 168 L138 124" stroke="#e79ab0" stroke-width="2.6" stroke-linecap="round"/>' +
          '<path d="M30 92 L104 134" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>' +
          `<path d="${heart(115, 140, 22)}" fill="url(#seal)" stroke="${INK}" stroke-width="3.5"/>` +
          `<path d="${heart(115, 140, 13)}" fill="none" stroke="#7d0a22" stroke-width="2" opacity=".5"/>` + heartShine(115, 140, 22) +
          [[34, 172], [48, 176], [184, 172], [196, 176]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#e79ab0"/>`).join('') +
          glint(196, 54, 7) + glint(30, 130, 5, .8),
      });
    } },

    // ---------- 뽀뽀 입술 (볼에 붙이는 작은 스티커) ----------
    kissLips: { w: 150, h: 100, svg: () => {
      const up = 'M12 50 C28 26 48 16 64 30 C70 34 80 34 86 30 C102 16 122 26 138 50 C108 56 42 56 12 50 Z';
      const lo = 'M12 50 C42 58 108 58 138 50 C124 84 26 84 12 50 Z';
      return art(150, 100, { halo: 7, line: 4,
        defs: lin('up', '0', '0', '0', '1', [[0, '#ff5a72'], [1, '#c81d3e']]) + lin('lo', '0', '0', '0', '1', [[0, '#e42b4b'], [1, '#a5122f']]),
        parts: [[`<path d="${lo}"`, 'url(#lo)'], [`<path d="${up}"`, 'url(#up)']],
        details:
          '<path d="M14 50 C44 58 106 58 136 50" fill="none" stroke="#6e0a1e" stroke-width="3" stroke-linecap="round"/>' +
          '<path d="M50 66 C62 72 88 72 100 66" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/>' +
          '<path d="M34 36 C42 30 50 28 56 30 M96 30 C102 28 110 30 116 36" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>' +
          '<path d="M30 70 l4 4 M120 70 l-4 4 M75 76 v4" stroke="#7d0a22" stroke-width="2" stroke-linecap="round" opacity=".4"/>' +
          glint(132, 22, 6),
      });
    } },
  };

  Object.assign(window.PosePopArt.PROPS, PROPS);
})();
