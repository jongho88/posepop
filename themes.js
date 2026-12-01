/* 포즈팝 (PosePop) — 테마와 소품 일러스트
 * 모든 소품은 오리지널 SVG. 스타일: 흰 스티커 테두리 + 진한 외곽선 + 파스텔 채색.
 * 배치 좌표는 컷 안에서의 비율(0~1): x, y = 소품 중심, w = 컷 너비 대비 소품 너비, r = 회전(도), flip = 좌우 반전.
 */
(function () {
  const INK = '#4a3f55';
  const FONT = "'Pretendard Variable','Pretendard','Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',system-ui,sans-serif";
  const C = {
    red: '#f4877f', redDeep: '#e46a6a', pink: '#f9b8cf', pinkLight: '#fde1ec',
    yellow: '#ffe08a', gold: '#ffd36a', blue: '#a8d4f5', blueDeep: '#8ec5ee',
    lavender: '#c9b6f2', mint: '#8fd3a8', cream: '#fff8ec', brown: '#c8a07a',
    brownDeep: '#9c7558', hair: '#6b4b3e', orange: '#ffb47a', snow: '#fdfdff', peach: '#ffcf9e',
  };

  // 스티커 만들기: base 도형은 흰 테두리 + 외곽선을 받고, details는 그 위에 그대로 그린다.
  function sticker(w, h, base, details = '', halo = 16, line = 4.5) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}">` +
      `<g fill="#fff" stroke="#fff" stroke-width="${halo}" stroke-linejoin="round" stroke-linecap="round">${base}</g>` +
      `<g stroke="${INK}" stroke-width="${line}" stroke-linejoin="round" stroke-linecap="round">${base}</g>` +
      details + `</svg>`;
  }
  const mirror = (w, inner) => `<g transform="translate(${w},0) scale(-1,1)">${inner}</g>`;
  const text = (x, y, size, fill, s, extra = '') =>
    `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="800" text-anchor="middle" fill="${fill}" ${extra}>${s}</text>`;

  // ---------- 소품 ----------
  const PROPS = {
    // 크리스마스
    santaHat: { w: 200, h: 170, svg: () => sticker(200, 170,
      `<path fill="${C.red}" d="M32 126 C45 70 85 30 135 34 C160 36 176 56 170 84 L156 80 C150 62 136 58 122 62 C150 80 162 104 168 126 Z"/>` +
      `<rect fill="${C.snow}" x="18" y="110" width="164" height="38" rx="19"/>` +
      `<circle fill="${C.snow}" cx="166" cy="92" r="17"/>`,
      `<path d="M58 100 Q80 80 110 76" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="7" stroke-linecap="round"/>`) },

    antlers: { w: 300, h: 170, svg: () => {
      const one = `<path fill="${C.brown}" d="M100 156 C94 118 74 88 42 66 L54 52 C72 66 84 78 94 94 C94 72 88 52 80 32 L96 27 C104 50 108 76 106 100 C114 88 126 79 142 73 L148 87 C130 95 116 110 114 156 Z"/>`;
      return sticker(300, 170,
        `<path fill="${C.brownDeep}" d="M50 166 Q150 116 250 166 L250 152 Q150 102 50 152 Z"/>` + one + mirror(300, one),
        `<circle cx="70" cy="140" r="9" fill="${C.mint}" stroke="${INK}" stroke-width="3"/><circle cx="84" cy="146" r="6" fill="${C.redDeep}" stroke="${INK}" stroke-width="3"/>`);
    } },

    redNose: { w: 100, h: 100, svg: () => sticker(100, 100,
      `<circle fill="${C.redDeep}" cx="50" cy="50" r="34"/>`,
      `<ellipse cx="38" cy="38" rx="10" ry="7" fill="#fff" opacity=".7"/>`) },

    giftBox: { w: 200, h: 200, svg: () => sticker(200, 200,
      `<ellipse fill="${C.red}" cx="76" cy="48" rx="28" ry="17" transform="rotate(-20 76 48)"/>` +
      `<ellipse fill="${C.red}" cx="124" cy="48" rx="28" ry="17" transform="rotate(20 124 48)"/>` +
      `<rect fill="${C.blue}" x="30" y="84" width="140" height="100" rx="8"/>` +
      `<rect fill="${C.blueDeep}" x="22" y="64" width="156" height="30" rx="7"/>` +
      `<rect fill="${C.red}" x="90" y="64" width="20" height="120"/>` +
      `<circle fill="${C.redDeep}" cx="100" cy="58" r="11"/>`,
      `<circle cx="55" cy="130" r="5" fill="#fff" opacity=".8"/><circle cx="145" cy="150" r="5" fill="#fff" opacity=".8"/><circle cx="60" cy="165" r="4" fill="#fff" opacity=".8"/><circle cx="142" cy="115" r="4" fill="#fff" opacity=".8"/>`) },

    snowflake: { w: 100, h: 100, svg: () => sticker(100, 100,
      [0, 60, 120].map(a => `<rect fill="#dff1ff" x="44" y="10" width="12" height="80" rx="6" transform="rotate(${a} 50 50)"/>`).join(''),
      `<circle cx="50" cy="50" r="7" fill="${C.blue}"/>`, 12, 3.5) },

    snowman: { w: 160, h: 225, svg: () => sticker(160, 225,
      `<circle fill="${C.snow}" cx="80" cy="162" r="55"/>` +
      `<circle fill="${C.snow}" cx="80" cy="84" r="40"/>` +
      `<rect fill="${INK}" x="54" y="22" width="52" height="40" rx="5"/>` +
      `<rect fill="${INK}" x="40" y="56" width="80" height="11" rx="5"/>` +
      `<rect fill="${C.red}" x="44" y="112" width="72" height="17" rx="8"/>` +
      `<rect fill="${C.red}" x="92" y="118" width="16" height="36" rx="7"/>`,
      `<rect x="54" y="46" width="52" height="9" fill="${C.red}"/>` +
      `<circle cx="67" cy="78" r="4.5" fill="${INK}"/><circle cx="93" cy="78" r="4.5" fill="${INK}"/>` +
      `<path d="M80 86 L106 93 L80 99 Z" fill="${C.orange}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
      `<path d="M68 104 Q80 111 92 104" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` +
      `<circle cx="80" cy="152" r="5" fill="${INK}"/><circle cx="80" cy="174" r="5" fill="${INK}"/><circle cx="80" cy="196" r="5" fill="${INK}"/>`) },

    earmuffs: { w: 260, h: 165, svg: () => sticker(260, 165,
      `<path fill="${C.lavender}" d="M38 116 Q130 -4 222 116 L204 118 Q130 26 56 118 Z"/>` +
      `<circle fill="${C.pink}" cx="40" cy="122" r="35"/>` +
      `<circle fill="${C.pink}" cx="220" cy="122" r="35"/>`,
      `<circle cx="40" cy="122" r="21" fill="${C.pinkLight}"/><circle cx="220" cy="122" r="21" fill="${C.pinkLight}"/>`) },

    // 생일
    partyHat: { w: 160, h: 200, svg: () => sticker(160, 200,
      `<path fill="${C.blue}" d="M80 26 L142 174 Q80 194 18 174 Z"/>` +
      `<circle fill="${C.yellow}" cx="80" cy="24" r="17"/>`,
      `<circle cx="70" cy="80" r="7" fill="${C.pink}"/><circle cx="96" cy="112" r="8" fill="${C.yellow}"/><circle cx="58" cy="140" r="8" fill="${C.pink}"/><circle cx="110" cy="154" r="7" fill="${C.lavender}"/><circle cx="82" cy="164" r="6" fill="${C.yellow}"/>`) },

    cake: { w: 220, h: 200, svg: () => sticker(220, 200,
      `<ellipse fill="${C.yellow}" cx="86" cy="22" rx="8" ry="12"/>` +
      `<ellipse fill="${C.yellow}" cx="134" cy="22" rx="8" ry="12"/>` +
      `<rect fill="${C.blue}" x="80" y="34" width="12" height="34" rx="4"/>` +
      `<rect fill="${C.lavender}" x="128" y="34" width="12" height="34" rx="4"/>` +
      `<rect fill="${C.pink}" x="20" y="112" width="180" height="70" rx="14"/>` +
      `<rect fill="${C.cream}" x="45" y="64" width="130" height="56" rx="12"/>`,
      `<path d="M45 84 Q60 98 75 84 Q90 98 105 84 Q120 98 135 84 Q150 98 165 84 L175 84 L175 76 L45 76 Z" fill="${C.pink}" opacity=".9"/>` +
      `<circle cx="50" cy="140" r="5" fill="#fff"/><circle cx="85" cy="158" r="5" fill="${C.yellow}"/><circle cx="120" cy="138" r="5" fill="#fff"/><circle cx="160" cy="160" r="5" fill="${C.yellow}"/><circle cx="178" cy="136" r="4" fill="#fff"/>` +
      `<ellipse cx="86" cy="24" rx="3.5" ry="6" fill="#fff" opacity=".8"/><ellipse cx="134" cy="24" rx="3.5" ry="6" fill="#fff" opacity=".8"/>`) },

    balloons: { w: 200, h: 260, svg: () => {
      const strings = ['M70 132 Q86 190 104 244', 'M136 120 Q118 186 104 244', 'M106 168 Q100 206 104 244'];
      return sticker(200, 260,
        `<ellipse fill="${C.red}" cx="70" cy="82" rx="44" ry="52"/>` +
        `<ellipse fill="${C.blue}" cx="136" cy="70" rx="42" ry="50"/>` +
        `<ellipse fill="${C.yellow}" cx="106" cy="120" rx="40" ry="48"/>`,
        strings.map(d => `<path d="${d}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`).join('') +
        strings.map(d => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`).join('') +
        `<ellipse cx="54" cy="62" rx="9" ry="14" fill="#fff" opacity=".6"/><ellipse cx="120" cy="50" rx="9" ry="14" fill="#fff" opacity=".6"/><ellipse cx="92" cy="102" rx="8" ry="13" fill="#fff" opacity=".6"/>`);
    } },

    crown: { w: 220, h: 160, svg: () => sticker(220, 160,
      `<path fill="${C.yellow}" d="M20 142 L28 42 L72 92 L110 26 L148 92 L192 42 L200 142 Z"/>` +
      `<rect fill="${C.gold}" x="20" y="118" width="180" height="28" rx="6"/>` +
      `<circle fill="${C.pink}" cx="28" cy="40" r="10"/><circle fill="${C.pink}" cx="110" cy="24" r="11"/><circle fill="${C.pink}" cx="192" cy="40" r="10"/>`,
      `<circle cx="60" cy="132" r="8" fill="${C.red}" stroke="${INK}" stroke-width="3"/><circle cx="110" cy="132" r="8" fill="${C.blue}" stroke="${INK}" stroke-width="3"/><circle cx="160" cy="132" r="8" fill="${C.mint}" stroke="${INK}" stroke-width="3"/>`) },

    // 동물 친구
    catEars: { w: 300, h: 155, svg: () => {
      const ear = `<path fill="${C.peach}" d="M50 132 L70 22 L132 102 Z"/>`;
      const inner = `<path fill="${C.pink}" d="M68 112 L78 52 L112 98 Z"/>`;
      return sticker(300, 155,
        `<path fill="#f5b77e" d="M30 148 Q150 74 270 148 L270 134 Q150 60 30 134 Z"/>` + ear + mirror(300, ear),
        inner + mirror(300, inner));
    } },

    dogEars: { w: 300, h: 200, svg: () => {
      const ear = `<path fill="${C.brown}" d="M70 18 C30 18 10 90 24 158 C34 190 70 182 78 150 C86 110 100 50 70 18 Z"/>`;
      const spot = `<ellipse cx="44" cy="120" rx="12" ry="20" fill="${C.brownDeep}" opacity=".6"/>`;
      return sticker(300, 200, ear + mirror(300, ear), spot + mirror(300, spot));
    } },

    dogNose: { w: 120, h: 95, svg: () => sticker(120, 95,
      `<path fill="${INK}" d="M18 32 Q60 4 102 32 Q102 72 60 82 Q18 72 18 32 Z"/>`,
      `<ellipse cx="45" cy="30" rx="12" ry="7" fill="#fff" opacity=".55"/>`) },

    bunnyEars: { w: 200, h: 265, svg: () => sticker(200, 265,
      `<ellipse fill="${C.snow}" cx="68" cy="110" rx="30" ry="95" transform="rotate(-10 68 110)"/>` +
      `<ellipse fill="${C.snow}" cx="132" cy="110" rx="30" ry="95" transform="rotate(10 132 110)"/>` +
      `<path fill="${C.pink}" d="M18 256 Q100 204 182 256 L182 242 Q100 190 18 242 Z"/>`,
      `<ellipse fill="${C.pink}" cx="68" cy="112" rx="14" ry="68" transform="rotate(-10 68 112)"/>` +
      `<ellipse fill="${C.pink}" cx="132" cy="112" rx="14" ry="68" transform="rotate(10 132 112)"/>`) },

    bearPaw: { w: 160, h: 185, svg: () => sticker(160, 185,
      `<ellipse fill="${C.brown}" cx="80" cy="112" rx="62" ry="64"/>`,
      `<ellipse cx="80" cy="128" rx="32" ry="26" fill="${C.pink}"/>` +
      [[38, 74], [64, 54], [96, 54], [122, 74]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${C.pink}"/>`).join('')) },

    bearEars: { w: 300, h: 130, svg: () => {
      const ear = `<circle fill="${C.brown}" cx="62" cy="62" r="46"/>`;
      const inner = `<circle fill="${C.pink}" cx="62" cy="62" r="24"/>`;
      return sticker(300, 130, `<path fill="${C.brownDeep}" d="M40 122 Q150 66 260 122 L260 108 Q150 52 40 108 Z"/>` + ear + mirror(300, ear), inner + mirror(300, inner));
    } },

    // 엽기 얼굴
    mustache: { w: 240, h: 100, svg: () => sticker(240, 100,
      `<path fill="${C.hair}" d="M120 40 C100 18 70 18 50 40 C35 55 20 60 8 50 C14 82 50 92 80 77 C100 67 112 59 120 57 C128 59 140 67 160 77 C190 92 226 82 232 50 C220 60 205 55 190 40 C170 18 140 18 120 40 Z"/>`,
      `<path d="M60 38 Q80 30 100 40" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>`) },

    bigGlasses: { w: 300, h: 135, svg: () => {
      const ring = (cx) => `M${cx - 56} 68 a56 56 0 1 0 112 0 a56 56 0 1 0 -112 0 Z M${cx - 40} 68 a40 40 0 1 0 80 0 a40 40 0 1 0 -80 0 Z`;
      return sticker(300, 135,
        `<path fill="${C.red}" fill-rule="evenodd" d="${ring(84)} ${ring(216)}"/>` +
        `<rect fill="${C.red}" x="134" y="54" width="32" height="14" rx="7"/>`,
        `<circle cx="84" cy="68" r="40" fill="${C.blue}" opacity=".22"/><circle cx="216" cy="68" r="40" fill="${C.blue}" opacity=".22"/>` +
        `<path d="M62 50 L76 40" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/><path d="M194 50 L208 40" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>`);
    } },

    afro: { w: 300, h: 220, svg: () => sticker(300, 220,
      [[58, 132, 52], [98, 160, 36], [202, 160, 36], [242, 132, 52], [100, 78, 58], [200, 78, 58], [150, 58, 60], [60, 90, 40], [240, 90, 40]]
        .map(([x, y, r]) => `<circle fill="${C.hair}" cx="${x}" cy="${y}" r="${r}"/>`).join(''),
      `<circle cx="120" cy="56" r="9" fill="#fff" opacity=".18"/><circle cx="196" cy="70" r="7" fill="#fff" opacity=".18"/><circle cx="70" cy="118" r="7" fill="#fff" opacity=".18"/>` +
      `<g transform="rotate(20 250 60)"><rect x="244" y="20" width="12" height="60" rx="5" fill="${C.yellow}" stroke="${INK}" stroke-width="3"/><circle cx="250" cy="20" r="12" fill="${C.red}" stroke="${INK}" stroke-width="3"/></g>`) },

    lolBubble: { w: 240, h: 170, svg: (lang) => sticker(240, 170,
      `<rect fill="#fff" x="10" y="10" width="220" height="120" rx="50"/>` +
      `<path fill="#fff" d="M60 118 L38 164 L102 124 Z"/>`,
      `<rect x="16" y="16" width="208" height="106" rx="46" fill="#fff"/>` +
      (lang === 'ko' ? text(120, 88, 56, C.redDeep, 'ㅋㅋㅋ') : text(120, 90, 58, C.redDeep, 'LOL!'))) },

    // 교회·가족 행사
    wing: { w: 200, h: 240, svg: () => sticker(200, 240,
      `<path fill="#fff" d="M20 40 C90 0 190 20 185 90 C150 85 120 95 100 110 C140 115 165 130 170 165 C130 160 105 165 85 175 C110 185 125 205 120 230 C70 220 30 180 20 120 Z"/>`,
      `<g fill="none" stroke="#c9d9ee" stroke-width="4" stroke-linecap="round"><path d="M40 60 C80 40 130 45 160 70"/><path d="M40 100 C70 95 100 100 118 108"/><path d="M38 140 C70 138 110 145 140 158"/><path d="M40 175 C60 180 80 190 100 205"/></g>`) },

    halo: { w: 200, h: 80, svg: () => sticker(200, 80,
      `<path fill="${C.yellow}" fill-rule="evenodd" d="M10 40 a90 28 0 1 0 180 0 a90 28 0 1 0 -180 0 Z M30 40 a70 15 0 1 0 140 0 a70 15 0 1 0 -140 0 Z"/>`,
      `<path d="M40 26 Q70 16 100 15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`, 14) },

    hallelujah: { w: 260, h: 170, svg: (lang) => sticker(260, 170,
      `<rect fill="#fff8d6" x="10" y="10" width="240" height="120" rx="48"/>` +
      `<path fill="#fff8d6" d="M70 118 L46 164 L112 124 Z"/>`,
      `<rect x="16" y="16" width="228" height="106" rx="44" fill="#fff8d6"/>` +
      (lang === 'ko' ? text(130, 86, 42, '#e0a53b', '할렐루야!') : text(130, 84, 34, '#e0a53b', 'Hallelujah!')) +
      `<text x="226" y="44" font-size="22" fill="${C.yellow}" stroke="${INK}" stroke-width="1.5" font-family="${FONT}">✦</text>`) },

    dove: { w: 220, h: 180, svg: () => sticker(220, 180,
      `<path fill="#fff" d="M42 108 L6 88 L16 138 Z"/>` +
      `<ellipse fill="#fff" cx="108" cy="112" rx="72" ry="40"/>` +
      `<circle fill="#fff" cx="166" cy="72" r="27"/>` +
      `<path fill="#fff" d="M80 104 C68 54 104 20 150 28 C128 50 128 82 116 108 Z"/>` +
      `<path fill="${C.orange}" d="M190 66 L214 73 L190 80 Z"/>`,
      `<circle cx="172" cy="65" r="4.5" fill="${INK}"/>` +
      `<path d="M206 78 Q206 110 182 130" fill="none" stroke="${C.mint}" stroke-width="5" stroke-linecap="round"/>` +
      `<ellipse cx="200" cy="100" rx="9" ry="5" fill="${C.mint}" stroke="${INK}" stroke-width="2" transform="rotate(-40 200 100)"/>` +
      `<ellipse cx="190" cy="120" rx="9" ry="5" fill="${C.mint}" stroke="${INK}" stroke-width="2" transform="rotate(30 190 120)"/>` +
      `<path d="M96 70 C108 52 124 44 138 42" fill="none" stroke="#dbe6f3" stroke-width="4" stroke-linecap="round"/>`) },

    familyHeart: { w: 220, h: 200, svg: (lang) => sticker(220, 200,
      `<path fill="${C.red}" d="M110 186 C40 136 10 100 10 62 C10 32 34 12 62 12 C84 12 100 24 110 42 C120 24 136 12 158 12 C186 12 210 32 210 62 C210 100 180 136 110 186 Z"/>`,
      (lang === 'ko' ? text(110, 100, 34, '#fff', '우리 가족') : text(110, 100, 36, '#fff', 'Family')) +
      `<ellipse cx="54" cy="46" rx="14" ry="9" fill="#fff" opacity=".45" transform="rotate(-30 54 46)"/>`) },

    sparkle: { w: 100, h: 100, svg: () => sticker(100, 100,
      `<path fill="${C.yellow}" d="M50 8 C55 38 62 45 92 50 C62 55 55 62 50 92 C45 62 38 55 8 50 C38 45 45 38 50 8 Z"/>`, '', 12, 3.5) },

    star: { w: 100, h: 96, svg: () => sticker(100, 96,
      `<path fill="${C.yellow}" d="M50 8 L61 36 L91 37 L67 55 L76 85 L50 68 L24 85 L33 55 L9 37 L39 36 Z"/>`, '', 12, 3.5) },

    confetti: { w: 120, h: 100, svg: () => sticker(120, 100,
      `<rect fill="${C.red}" x="14" y="20" width="26" height="12" rx="5" transform="rotate(-25 27 26)"/>` +
      `<rect fill="${C.blue}" x="66" y="12" width="26" height="12" rx="5" transform="rotate(30 79 18)"/>` +
      `<circle fill="${C.yellow}" cx="58" cy="60" r="9"/>` +
      `<rect fill="${C.lavender}" x="78" y="66" width="24" height="12" rx="5" transform="rotate(-15 90 72)"/>` +
      `<circle fill="${C.mint}" cx="26" cy="74" r="8"/>`, '', 10, 3) },

    pawPrint: { w: 100, h: 100, svg: () => sticker(100, 100,
      `<ellipse fill="${C.brown}" cx="50" cy="64" rx="22" ry="19"/>` +
      [[24, 38], [40, 22], [60, 22], [76, 38]].map(([x, y]) => `<circle fill="${C.brown}" cx="${x}" cy="${y}" r="9"/>`).join(''), '', 10, 3.5) },

    smallHeart: { w: 100, h: 92, svg: () => sticker(100, 92,
      `<path fill="${C.pink}" d="M50 84 C18 62 6 46 6 30 C6 16 17 8 29 8 C39 8 46 14 50 22 C54 14 61 8 71 8 C83 8 94 16 94 30 C94 46 82 62 50 84 Z"/>`, '', 12, 3.5) },
  };

  // ---------- 테마 ----------
  // cuts: 컷 1~4의 소품 배치
  const THEMES = [
    {
      id: 'christmas', bg: '#dff3e8', accent: '#e46a6a', pattern: 'snow', decor: ['snowflake', 'snowflake', 'sparkle'],
      title: { ko: '메리 크리스마스', en: 'Merry Christmas' }, name: { ko: '크리스마스', en: 'Christmas' },
      icon: 'santaHat',
      cuts: [
        [{ p: 'santaHat', x: 0.5, y: 0.2, w: 0.36, r: -6 }],
        [{ p: 'antlers', x: 0.5, y: 0.17, w: 0.52 }, { p: 'redNose', x: 0.5, y: 0.52, w: 0.08 }],
        [{ p: 'giftBox', x: 0.82, y: 0.76, w: 0.24, r: 8 }, { p: 'snowflake', x: 0.14, y: 0.2, w: 0.1 }, { p: 'snowflake', x: 0.86, y: 0.16, w: 0.08, r: 20 }, { p: 'snowflake', x: 0.2, y: 0.82, w: 0.07 }],
        [{ p: 'earmuffs', x: 0.5, y: 0.3, w: 0.5 }, { p: 'snowman', x: 0.13, y: 0.72, w: 0.2, r: -4 }],
      ],
      // 촬영할 때마다 이 8개 중 4개를 골라 컷에 넣는다 (머리 위 소품은 최대 2개)
      pool: [
        { slot: 'head', cut: [{ p: 'santaHat', x: 0.5, y: 0.2, w: 0.36, r: -6 }] },
        { slot: 'head', cut: [{ p: 'antlers', x: 0.5, y: 0.17, w: 0.52 }, { p: 'redNose', x: 0.5, y: 0.52, w: 0.08 }] },
        { slot: 'side', cut: [{ p: 'giftBox', x: 0.82, y: 0.76, w: 0.24, r: 8 }, { p: 'snowflake', x: 0.14, y: 0.2, w: 0.1 }, { p: 'snowflake', x: 0.86, y: 0.16, w: 0.08, r: 20 }, { p: 'snowflake', x: 0.2, y: 0.82, w: 0.07 }] },
        { slot: 'head', cut: [{ p: 'earmuffs', x: 0.5, y: 0.3, w: 0.5 }, { p: 'snowman', x: 0.13, y: 0.72, w: 0.2, r: -4 }] },
        { slot: 'face', cut: [{ p: 'santaBeard', x: 0.5, y: 0.585, w: 0.355 }] },
        { slot: 'head', cut: [{ p: 'elfHat', x: 0.5, y: 0.18, w: 0.42, r: -4 }, { p: 'elfEars', x: 0.5, y: 0.44, w: 0.5 }] },
        { slot: 'neck', cut: [{ p: 'scarf', x: 0.5, y: 0.82, w: 0.5 }] },
        { slot: 'side', cut: [{ p: 'hotCocoa', x: 0.79, y: 0.74, w: 0.27, r: 6 }] },
      ],
    },
    {
      id: 'birthday', bg: '#fde4ec', accent: '#e46a6a', pattern: 'confetti', decor: ['confetti', 'sparkle', 'star'],
      title: { ko: '생일 축하해!', en: 'Happy Birthday!' }, name: { ko: '생일 파티', en: 'Birthday' },
      icon: 'cake',
      cuts: [
        [{ p: 'partyHat', x: 0.5, y: 0.15, w: 0.18, r: 10 }],
        [{ p: 'cake', x: 0.5, y: 0.82, w: 0.3 }],
        [{ p: 'balloons', x: 0.86, y: 0.36, w: 0.22, r: 6 }, { p: 'balloons', x: 0.14, y: 0.38, w: 0.2, r: -8, flip: true }],
        [{ p: 'crown', x: 0.5, y: 0.17, w: 0.28 }],
      ],
    },
    {
      id: 'animals', bg: '#fff3d6', accent: '#c8a07a', pattern: 'paws', decor: ['pawPrint', 'pawPrint', 'sparkle'],
      title: { ko: '동물 친구들', en: 'Animal Friends' }, name: { ko: '동물 친구', en: 'Animals' },
      icon: 'bearPaw',
      cuts: [
        [{ p: 'catEars', x: 0.5, y: 0.16, w: 0.46 }],
        [{ p: 'dogEars', x: 0.5, y: 0.34, w: 0.6 }, { p: 'dogNose', x: 0.5, y: 0.52, w: 0.1 }],
        [{ p: 'bunnyEars', x: 0.5, y: 0.13, w: 0.3 }],
        [{ p: 'bearEars', x: 0.5, y: 0.14, w: 0.46 }, { p: 'bearPaw', x: 0.2, y: 0.8, w: 0.18, r: -12 }, { p: 'bearPaw', x: 0.8, y: 0.8, w: 0.18, r: 12, flip: true }],
      ],
    },
    {
      id: 'silly', bg: '#ece6fb', accent: '#8b6fd6', pattern: 'stars', decor: ['star', 'sparkle', 'confetti'],
      title: { ko: '엽기 네컷', en: 'Silly Faces' }, name: { ko: '엽기 얼굴', en: 'Silly Faces' },
      icon: 'mustache',
      cuts: [
        [{ p: 'mustache', x: 0.5, y: 0.6, w: 0.2 }],
        [{ p: 'bigGlasses', x: 0.5, y: 0.44, w: 0.38 }],
        [{ p: 'afro', x: 0.5, y: 0.18, w: 0.56 }],
        [{ p: 'lolBubble', x: 0.79, y: 0.2, w: 0.3, r: 4 }],
      ],
    },
    {
      id: 'church', bg: '#e3effb', accent: '#e0a53b', pattern: 'hearts', decor: ['smallHeart', 'sparkle', 'smallHeart'],
      title: { ko: '은혜로운 우리', en: 'Blessed Together' }, name: { ko: '교회·가족 행사', en: 'Church & Family' },
      icon: 'dove',
      cuts: [
        [{ p: 'wing', x: 0.83, y: 0.55, w: 0.26 }, { p: 'wing', x: 0.17, y: 0.55, w: 0.26, flip: true }, { p: 'halo', x: 0.5, y: 0.1, w: 0.24 }],
        [{ p: 'hallelujah', x: 0.77, y: 0.2, w: 0.38, r: 4 }],
        [{ p: 'dove', x: 0.82, y: 0.2, w: 0.22, flip: true }],
        [{ p: 'familyHeart', x: 0.5, y: 0.84, w: 0.22 }, { p: 'smallHeart', x: 0.15, y: 0.2, w: 0.07, r: -15 }, { p: 'smallHeart', x: 0.86, y: 0.26, w: 0.06, r: 12 }],
      ],
    },
    {
      id: 'valentine', bg: '#ffe3ea', accent: '#e4507a', pattern: 'hearts', decor: ['smallHeart', 'sparkle', 'smallHeart'],
      title: { ko: '사랑해 네컷', en: 'Love You' }, name: { ko: '발렌타인', en: "Valentine's" },
      icon: 'heartGlasses',
      cuts: [
        [{ p: 'heartBoppers', x: 0.5, y: 0.19, w: 0.38 }],
        [{ p: 'heartGlasses', x: 0.5, y: 0.445, w: 0.4 }],
        [{ p: 'cupidBow', x: 0.82, y: 0.58, w: 0.27, r: -10 }],
        [{ p: 'loveLetter', x: 0.8, y: 0.8, w: 0.28, r: 8 }, { p: 'kissLips', x: 0.585, y: 0.55, w: 0.1, r: -16 }],
      ],
    },
    {
      // 소품 없이 프레임만. 프레임 색은 사용자가 고른다.
      id: 'plain', plain: true, bg: '#ffffff', accent: INK, pattern: 'none',
      title: { ko: '오늘의 네컷', en: "Today's Four Cuts" }, name: { ko: '프레임만', en: 'Frame only' },
      icon: null,
      cuts: [[], [], [], []],
    },
    // 꾸밈 프레임 (frames.js). 소품 없이 프레임 그림만, 사진 창 모양이 촬영 화면에도 보인다.
    { id: 'f-doodle', plain: true, frame: 'doodle', bg: '#fffdf8', accent: '#e8684f', pattern: 'none', icon: null, cuts: [[], [], [], []],
      title: { ko: '오늘의 우리', en: 'Us, Today' }, name: { ko: '낙서 프레임', en: 'Doodle' } },
    { id: 'f-comic', plain: true, frame: 'comic', bg: '#fff1a6', accent: '#f06d8f', pattern: 'none', icon: null, cuts: [[], [], [], []],
      title: { ko: '우리 사이 최고!', en: 'Best Buds!' }, name: { ko: '만화 말풍선', en: 'Comic' } },
    { id: 'f-floral', plain: true, frame: 'floral', bg: '#d9cff0', accent: '#6c5a8f', pattern: 'none', icon: null, cuts: [[], [], [], []],
      title: { ko: '꽃 같은 하루', en: 'A Day in Bloom' }, name: { ko: '꽃 우표', en: 'Floral Stamp' } },
    { id: 'f-cherry', plain: true, frame: 'cherry', bg: '#e7c3d6', accent: '#b8434f', pattern: 'none', icon: null, cuts: [[], [], [], []],
      title: { ko: '달콤한 하루', en: 'Sweet Day' }, name: { ko: '체리 토끼', en: 'Cherry Bunny' } },
    { id: 'f-scrap', plain: true, frame: 'scrap', bg: '#f7edd9', accent: '#e86b5e', pattern: 'none', icon: null, cuts: [[], [], [], []],
      title: { ko: '추억 스크랩', en: 'Memory Scrap' }, name: { ko: '스크랩북', en: 'Scrapbook' } },
    { id: 'f-film', plain: true, frame: 'film', bg: '#1f1c22', accent: '#ff9d4d', pattern: 'none', icon: null, cuts: [[], [], [], []],
      title: { ko: 'POSEPOP FILM', en: 'POSEPOP FILM' }, name: { ko: '필름', en: 'Film' } },
  ];

  // '프레임만' 테마의 색상
  const FRAME_COLORS = [
    { id: 'white', hex: '#ffffff', name: { ko: '흰색', en: 'White' } },
    { id: 'black', hex: '#2b2730', name: { ko: '검정', en: 'Black' } },
    { id: 'pink', hex: '#f9c9d6', name: { ko: '핑크', en: 'Pink' } },
    { id: 'mint', hex: '#cdeedd', name: { ko: '민트', en: 'Mint' } },
    { id: 'sky', hex: '#cfe5f7', name: { ko: '하늘', en: 'Sky' } },
    { id: 'lavender', hex: '#ddd3f5', name: { ko: '라벤더', en: 'Lavender' } },
    { id: 'yellow', hex: '#fff0b3', name: { ko: '노랑', en: 'Yellow' } },
    { id: 'beige', hex: '#efe3d0', name: { ko: '베이지', en: 'Beige' } },
  ];

  window.PosePopArt = { PROPS, THEMES, FRAME_COLORS, INK, FONT };
})();
