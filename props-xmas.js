/* 포즈팝 — 크리스마스 소품 고급판 (v2.6.0부터 적용)
 * 기존 소품과 같은 이름·같은 크기(w,h)라서 그대로 바꿔 끼울 수 있다.
 * 스타일: 흰 스티커 테두리 + 진한 외곽선은 유지, 안쪽은 그라데이션·그림자·광택·질감으로 입체감.
 */
(function () {
  const INK = '#4a3f55';
  const r1 = (n) => Math.round(n * 10) / 10;

  // 테두리 합치기: 흰 테두리 → 진한 외곽선(모든 조각을 굵게) → 색 채우기 순서라 바깥 윤곽만 남는다
  function hq(w, h, { defs = '', parts, details = '', halo = 8, line = 4.5 }) {
    const geo = parts.map(([el]) => el + '/>').join('');
    const fills = parts.map(([el, fill, extra = '']) => `${el} fill="${fill}" ${extra}/>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}"><defs>${defs}</defs>` +
      `<g fill="#fff" stroke="#fff" stroke-width="${(halo + line) * 2}" stroke-linejoin="round" stroke-linecap="round">${geo}</g>` +
      `<g fill="${INK}" stroke="${INK}" stroke-width="${line * 2}" stroke-linejoin="round" stroke-linecap="round">${geo}</g>` +
      fills + details + `</svg>`;
  }
  // 몽글몽글한 털 모양 (점들을 바깥으로 볼록한 호로 잇기, 시계 방향)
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
  function rectPts(x, y, w, h, step) {
    const p = [], nx = Math.max(2, Math.round(w / step)), ny = Math.max(1, Math.round(h / step));
    for (let i = 0; i < nx; i++) p.push([x + w * i / nx, y]);
    for (let i = 0; i < ny; i++) p.push([x + w, y + h * i / ny]);
    for (let i = nx; i > 0; i--) p.push([x + w * i / nx, y + h]);
    for (let i = ny; i > 0; i--) p.push([x, y + h * i / ny]);
    return p;
  }
  const glint = (x, y, s, o = 0.95) =>
    `<path d="M${x} ${y - s} C${x + s * .15} ${y - s * .15} ${x + s * .15} ${y - s * .15} ${x + s} ${y} C${x + s * .15} ${y + s * .15} ${x + s * .15} ${y + s * .15} ${x} ${y + s} C${x - s * .15} ${y + s * .15} ${x - s * .15} ${y + s * .15} ${x - s} ${y} C${x - s * .15} ${y - s * .15} ${x - s * .15} ${y - s * .15} ${x} ${y - s}Z" fill="#fff" opacity="${o}"/>`;
  const lin = (id, x1, y1, x2, y2, stops) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
  const rad = (id, cx, cy, r, stops, fx = cx, fy = cy) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" fx="${fx}" fy="${fy}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
  const FUR = (id) => rad(id, '.4', '.3', '.85', [[0, '#ffffff'], [.6, '#f6f8fc'], [1, '#d9e2ef']]);

  // 털 질감: 짧은 곡선 몇 개
  const furStrokes = (list) => list.map(([x, y, rot]) => `<path d="M${x - 5} ${y} q5 -4 10 0" transform="rotate(${rot} ${x} ${y})" fill="none" stroke="#c9d4e3" stroke-width="2.2" stroke-linecap="round"/>`).join('');

  const PROPS = {
    // ---------- 산타 모자 ----------
    santaHat: { w: 200, h: 170, svg: () => {
      const brim = cloud(rectPts(22, 112, 156, 34, 15), 0.6);
      const pom = cloud(ellPts(164, 94, 20, 20, 11, 0.04), 0.66);
      return hq(200, 170, {
        defs: lin('vel', '0', '0', '1', '1', [[0, '#ff7b74'], [.45, '#e8403f'], [1, '#a8222f']]) +
          lin('velShade', '0', '0', '1', '0', [[0, '#000', 0], [.7, '#000', 0], [1, '#4a0a14', .35]]) + FUR('fur') + FUR('fur2') +
          lin('brimShade', '0', '0', '0', '1', [[0, '#fff', 0], [.55, '#fff', 0], [1, '#a9b8cf', .55]]),
        parts: [
          ['<path d="M30 128 C38 72 78 26 130 26 C164 26 184 48 180 80 C178 92 170 100 160 98 C162 108 166 118 168 128 Z"', 'url(#vel)'],
          [`<path d="${brim}"`, 'url(#fur)'],
          [`<path d="${pom}"`, 'url(#fur2)'],
        ],
        details:
          '<path d="M30 128 C38 72 78 26 130 26 C164 26 184 48 180 80 C178 92 170 100 160 98 C162 108 166 118 168 128 Z" fill="url(#velShade)"/>' +
          '<path d="M118 64 C140 70 154 82 160 98" fill="none" stroke="#8e1b28" stroke-width="3" stroke-linecap="round" opacity=".6"/>' +
          '<path d="M140 96 C146 106 150 116 152 124" fill="none" stroke="#8e1b28" stroke-width="3" stroke-linecap="round" opacity=".4"/>' +
          '<path d="M84 52 C70 66 60 88 56 112" fill="none" stroke="#b9283a" stroke-width="3" stroke-linecap="round" opacity=".5"/>' +
          '<path d="M52 104 C60 74 84 46 116 38" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".35"/>' +
          '<path d="M60 92 C66 78 74 68 84 60" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/>' +
          `<path d="${brim}" fill="url(#fur)"/><path d="${brim}" fill="url(#brimShade)"/>` +
          `<path d="${pom}" fill="url(#fur2)" stroke="#4a3f55" stroke-width="4.5"/>` +
          furStrokes([[40, 124, -10], [62, 132, 8], [86, 122, -4], [110, 134, 10], [134, 124, -8], [156, 132, 6], [158, 88, -20], [168, 102, 15]]) +
          glint(150, 40, 7) + glint(46, 60, 5, .8),
      });
    } },

    // ---------- 루돌프 뿔 머리띠 ----------
    antlers: { w: 300, h: 170, svg: () => {
      const horn = 'M100 140 C96 118 76 90 44 68 C40 64 42 56 48 54 C54 52 62 58 70 64 C80 72 88 82 94 92 C94 72 88 52 80 34 C78 28 82 24 88 24 C94 24 98 30 100 36 C106 56 108 78 106 98 C114 88 124 80 138 74 C144 72 150 76 148 82 C146 86 142 88 136 92 C124 100 116 114 114 140 Z';
      const ear = 'M70 128 C52 124 34 112 26 96 C40 92 62 98 78 114 Z';
      const mirrorP = (d) => `<path d="${d}" transform="translate(300,0) scale(-1,1)"`;
      return hq(300, 170, {
        defs: lin('horn', '0', '0', '1', '1', [[0, '#e9c99a'], [.5, '#c99a68'], [1, '#93683f']]) +
          lin('band', '0', '0', '0', '1', [[0, '#a0715a'], [1, '#6d4636']]) +
          lin('ear', '0', '0', '1', '1', [[0, '#b98463'], [1, '#7f5640']]) +
          rad('berry', '.35', '.3', '.75', [[0, '#ff8a8a'], [.5, '#e3283a'], [1, '#9b1022']]) +
          lin('leaf', '0', '0', '1', '1', [[0, '#7fd49a'], [1, '#2e8a55']]) +
          rad('bell', '.35', '.3', '.8', [[0, '#fff3b0'], [.45, '#f4c443'], [1, '#b7801c']]),
        parts: [
          ['<path d="M44 156 Q150 100 256 156 L256 142 Q150 86 44 142 Z"', 'url(#band)'],
          [`<path d="${ear}"`, 'url(#ear)'], [mirrorP(ear), 'url(#ear)'],
          [`<path d="${horn}"`, 'url(#horn)'], [mirrorP(horn), 'url(#horn)'],
          ['<path d="M150 126 C132 112 110 118 112 134 C114 146 134 146 150 136 C166 146 186 146 188 134 C190 118 168 112 150 126 Z"', 'url(#leaf)'],
          ['<circle cx="150" cy="138" r="12"', 'url(#bell)'],
        ],
        details:
          '<path d="M60 142 Q150 96 240 142" fill="none" stroke="#fff" stroke-width="3" opacity=".25"/>' +
          '<path d="M64 124 C50 118 40 110 34 100" fill="none" stroke="#f4b6b6" stroke-width="6" stroke-linecap="round" opacity=".8"/>' +
          '<path d="M236 124 C250 118 260 110 266 100" fill="none" stroke="#f4b6b6" stroke-width="6" stroke-linecap="round" opacity=".8"/>' +
          '<path d="M104 140 C100 110 86 88 62 70" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45"/>' +
          '<path d="M196 140 C200 110 214 88 238 70" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45"/>' +
          '<path d="M98 104 C96 80 92 58 86 40" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".4"/>' +
          '<path d="M202 104 C204 80 208 58 214 40" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".4"/>' +
          '<path d="M124 128 C132 128 140 130 146 134 M176 128 C168 128 160 130 154 134" fill="none" stroke="#1f6b40" stroke-width="2.5" stroke-linecap="round"/>' +
          '<circle cx="128" cy="118" r="7" fill="url(#berry)" stroke="#4a3f55" stroke-width="2.5"/><circle cx="172" cy="118" r="7" fill="url(#berry)" stroke="#4a3f55" stroke-width="2.5"/>' +
          '<circle cx="126" cy="116" r="2" fill="#fff"/><circle cx="170" cy="116" r="2" fill="#fff"/>' +
          '<path d="M140 140 Q150 146 160 140" fill="none" stroke="#8a5a14" stroke-width="2.5" stroke-linecap="round"/><circle cx="150" cy="144" r="2.5" fill="#6b4410"/>' +
          '<ellipse cx="145" cy="133" rx="4" ry="2.5" fill="#fff" opacity=".85"/>' + glint(244, 58, 6) + glint(58, 40, 5, .8),
      });
    } },

    // ---------- 빨간 코 ----------
    redNose: { w: 100, h: 100, svg: () => hq(100, 100, {
      defs: rad('nose', '.38', '.32', '.75', [[0, '#ff9b8f'], [.35, '#f0384a'], [.85, '#b3132b'], [1, '#8a0b20']]) +
        rad('rim', '.5', '.5', '.5', [[.7, '#fff', 0], [1, '#ffb4b4', .5]]),
      parts: [['<circle cx="50" cy="50" r="34"', 'url(#nose)']],
      details: '<circle cx="50" cy="50" r="34" fill="url(#rim)"/>' +
        '<ellipse cx="38" cy="36" rx="12" ry="8" transform="rotate(-30 38 36)" fill="#fff" opacity=".85"/>' +
        '<circle cx="58" cy="30" r="3" fill="#fff" opacity=".7"/>' +
        '<path d="M30 66 Q50 82 72 64" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".25"/>',
      halo: 7,
    }) },

    // ---------- 선물 상자 ----------
    giftBox: { w: 200, h: 200, svg: () => hq(200, 200, {
      defs: lin('box', '0', '0', '1', '1', [[0, '#5cc79b'], [1, '#1f8a64']]) +
        lin('lid', '0', '0', '0', '1', [[0, '#6fd7aa'], [1, '#2b9a70']]) +
        lin('rib', '0', '0', '1', '0', [[0, '#d9a32a'], [.35, '#ffe48a'], [.6, '#f2c23e'], [1, '#c48b1c']]) +
        lin('ribH', '0', '0', '0', '1', [[0, '#ffe48a'], [1, '#d39a24']]) +
        lin('bow', '0', '0', '1', '1', [[0, '#ffe9a0'], [.5, '#f4c443'], [1, '#c08516']]) +
        '<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="3" fill="#fff" opacity=".35"/><circle cx="16" cy="16" r="3" fill="#fff" opacity=".35"/></pattern>',
      parts: [
        ['<path d="M100 60 C86 34 56 26 48 40 C40 54 66 64 96 64 Z"', 'url(#bow)'],
        ['<path d="M100 60 C114 34 144 26 152 40 C160 54 134 64 104 64 Z"', 'url(#bow)'],
        ['<rect x="32" y="88" width="136" height="98" rx="8"', 'url(#box)'],
        ['<rect x="24" y="66" width="152" height="30" rx="7"', 'url(#lid)'],
        ['<rect x="89" y="66" width="22" height="120"', 'url(#rib)'],
        ['<rect x="88" y="52" width="24" height="18" rx="9"', 'url(#bow)'],
      ],
      details:
        '<rect x="32" y="96" width="136" height="90" fill="url(#dots)"/><rect x="24" y="66" width="152" height="30" rx="7" fill="url(#dots)"/>' +
        '<rect x="89" y="66" width="22" height="120" fill="url(#rib)"/>' +
        '<rect x="32" y="96" width="136" height="10" fill="#0f5d42" opacity=".35"/>' +
        '<path d="M89 66 V186 M111 66 V186" stroke="#4a3f55" stroke-width="2.5"/><path d="M32 96 H168" stroke="#4a3f55" stroke-width="2.5"/>' +
        '<path d="M60 40 C70 42 84 50 94 60 M140 40 C130 42 116 50 106 60" fill="none" stroke="#b07a18" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>' +
        '<path d="M56 46 C62 38 72 38 78 42" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>' +
        '<path d="M30 72 H90" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>' +
        '<path d="M96 70 V180" stroke="#fff" stroke-width="3" opacity=".55"/>' +
        '<path d="M150 150 L176 168 L168 186 L140 172 Z" fill="#fff8ec" stroke="#4a3f55" stroke-width="3" stroke-linejoin="round" transform="rotate(-8 158 168)"/>' +
        '<circle cx="152" cy="154" r="3" fill="#4a3f55"/>' +
        '<path d="M150 158 L160 166 M156 172 L166 178" stroke="#e3283a" stroke-width="3" stroke-linecap="round"/>' +
        glint(42, 116, 6) + glint(176, 50, 8),
    }) },

    // ---------- 눈송이 ----------
    snowflake: { w: 100, h: 100, svg: () => {
      const arm = 'M47 50 L47 14 L44 11 L50 5 L56 11 L53 14 L53 24 L60 18 L63 22 L53 31 L53 50 Z M47 24 L40 18 L37 22 L47 31 Z';
      return hq(100, 100, {
        defs: lin('ice', '0', '0', '1', '1', [[0, '#ffffff'], [.5, '#d4ecff'], [1, '#8fc4f0']]) + rad('gem', '.35', '.3', '.8', [[0, '#ffffff'], [.5, '#a8d8ff'], [1, '#4f9de0']]),
        parts: [0, 60, 120, 180, 240, 300].map((a) => [`<path d="${arm}" transform="rotate(${a} 50 50)"`, 'url(#ice)'])
          .concat([['<circle cx="50" cy="50" r="10"', 'url(#gem)']]),
        details: '<circle cx="47" cy="47" r="3" fill="#fff"/>' + glint(78, 20, 6) + glint(22, 80, 4, .8),
        halo: 6, line: 3.5,
      });
    } },

    // ---------- 눈사람 ----------
    snowman: { w: 160, h: 225, svg: () => hq(160, 225, {
      defs: rad('snow', '.38', '.3', '.8', [[0, '#ffffff'], [.55, '#f3f7fd'], [1, '#bfd0e6']]) +
        lin('hat', '0', '0', '1', '0', [[0, '#5a4d6b'], [.4, '#3a3146'], [1, '#231c2c']]) +
        lin('scarf', '0', '0', '1', '1', [[0, '#ff7b74'], [1, '#c42a3a']]) +
        lin('carrot', '0', '0', '1', '0', [[0, '#ffb15c'], [1, '#e6701a']]) +
        '<pattern id="stripe" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="16" height="16" fill="url(#scarf)"/><rect width="6" height="16" fill="#fff" opacity=".85"/></pattern>',
      parts: [
        ['<circle cx="80" cy="164" r="53"', 'url(#snow)'],
        ['<circle cx="80" cy="86" r="40"', 'url(#snow)'],
        ['<rect x="54" y="20" width="52" height="40" rx="6"', 'url(#hat)'],
        ['<rect x="38" y="54" width="84" height="12" rx="6"', 'url(#hat)'],
        ['<path d="M44 114 Q80 128 116 114 L116 128 Q80 142 44 128 Z"', 'url(#stripe)'],
        ['<path d="M92 124 L110 124 L114 164 L92 162 Z"', 'url(#stripe)'],
      ],
      details:
        '<rect x="54" y="46" width="52" height="8" fill="#e3283a"/>' +
        '<path d="M98 44 C104 36 112 38 112 44 C112 50 104 50 98 44Z" fill="#3fa06a" stroke="#4a3f55" stroke-width="2"/><circle cx="98" cy="47" r="4" fill="#e3283a" stroke="#4a3f55" stroke-width="2"/>' +
        '<path d="M60 26 V50" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".3"/>' +
        '<path d="M92 164 l3 10 M98 163 l2 11 M104 163 l2 11 M110 164 l2 10" stroke="#c42a3a" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="66" cy="80" r="5" fill="#2a2330"/><circle cx="94" cy="80" r="5" fill="#2a2330"/><circle cx="64.5" cy="78.5" r="1.6" fill="#fff"/><circle cx="92.5" cy="78.5" r="1.6" fill="#fff"/>' +
        '<ellipse cx="58" cy="94" rx="7" ry="4" fill="#ff9fb0" opacity=".6"/><ellipse cx="102" cy="94" rx="7" ry="4" fill="#ff9fb0" opacity=".6"/>' +
        '<path d="M80 88 L110 95 L80 101 Z" fill="url(#carrot)" stroke="#4a3f55" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<path d="M90 92 l2 4 M98 94 l2 3" stroke="#b9560f" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M70 104 Q80 110 90 104" fill="none" stroke="#2a2330" stroke-width="3" stroke-linecap="round"/>' +
        '<circle cx="80" cy="150" r="5" fill="#2a2330"/><circle cx="80" cy="172" r="5" fill="#2a2330"/><circle cx="80" cy="194" r="5" fill="#2a2330"/>' +
        '<circle cx="78.5" cy="148.5" r="1.5" fill="#fff"/><circle cx="78.5" cy="170.5" r="1.5" fill="#fff"/><circle cx="78.5" cy="192.5" r="1.5" fill="#fff"/>' +
        '<path d="M48 70 C52 60 60 54 68 52" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>' +
        '<path d="M40 150 C44 136 54 126 66 122" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".9"/>' +
        glint(130, 120, 7) + glint(28, 200, 5, .85),
    }) },

    // ---------- 귀마개 ----------
    earmuffs: { w: 260, h: 165, svg: () => {
      const muffL = cloud(ellPts(42, 120, 34, 34, 13, 0.05), 0.64), muffR = cloud(ellPts(218, 120, 34, 34, 13, 0.05), 0.64);
      return hq(260, 165, {
        defs: lin('bandG', '0', '0', '0', '1', [[0, '#e3d6ff'], [.5, '#b79ff0'], [1, '#8a6fd0']]) +
          rad('muff', '.4', '.35', '.8', [[0, '#fff0f6'], [.55, '#fbc0d6'], [1, '#e48aac']]) +
          rad('muffIn', '.45', '.4', '.7', [[0, '#ffffff'], [1, '#f9d3e2']]),
        parts: [
          ['<path d="M36 118 Q130 -8 224 118 L204 120 Q130 22 56 120 Z"', 'url(#bandG)'],
          [`<path d="${muffL}"`, 'url(#muff)'],
          [`<path d="${muffR}"`, 'url(#muff)'],
        ],
        details:
          '<path d="M52 98 Q130 6 208 98" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>' +
          '<circle cx="42" cy="120" r="19" fill="url(#muffIn)"/><circle cx="218" cy="120" r="19" fill="url(#muffIn)"/>' +
          [[42, 120], [218, 120]].map(([x, y]) => [0, 60, 120].map((a) => `<path d="M${x} ${y - 10} V${y + 10}" transform="rotate(${a} ${x} ${y})" stroke="#9fc8ef" stroke-width="2.5" stroke-linecap="round"/>`).join('')).join('') +
          furStrokes([[22, 100, -30], [30, 146, 30], [62, 146, -20], [238, 100, 30], [230, 146, -30], [198, 146, 20]]) +
          glint(130, 30, 7) + glint(240, 84, 5, .8),
      });
    } },
  };

  Object.assign(window.PosePopArt.PROPS, PROPS);   // 같은 이름의 기존 소품을 고급판으로 바꿔 끼우기
})();
