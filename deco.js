/* 포즈팝 꾸미기 — 결과 사진 위에 스티커 · 펜 · 글씨
 * 쓰는 법: const deco = PosePopDeco(app);
 *   deco.open(baseCanvas, items, (newItems) => …)   // 꾸미기 화면 열기 (items: 이전에 붙인 것)
 *   deco.render(ctx, items)                          // 사진 위에 꾸민 것 그리기 (사진 픽셀 좌표)
 * items: { t:'st', k, x, y, s, r } 스티커 · { t:'tx', text, c, x, y, s, r } 글씨 · { t:'pen', c, w, p:[x,y,x,y…] } 펜
 * 스티커는 모두 포즈팝 오리지널 (흰 스티커 테두리)
 */
window.PosePopDeco = function (app) {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const K = '#2a2340';
  const SANS = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
  const HAND = "'Nanum Pen Script', cursive";

  // ---------- 스티커 그림 ----------
  const DEFS = `<defs>
<linearGradient id="chr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#c9cfe0"/><stop offset=".55" stop-color="#f4f6ff"/><stop offset=".8" stop-color="#9aa3c0"/><stop offset="1" stop-color="#e8ecff"/></linearGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset=".5" stop-color="#ffc93c"/><stop offset="1" stop-color="#e89a1a"/></linearGradient>
<linearGradient id="slv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#cfd5e6"/><stop offset="1" stop-color="#9aa3c0"/></linearGradient>
<linearGradient id="holo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd1f4"/><stop offset=".35" stop-color="#c9d8ff"/><stop offset=".7" stop-color="#c8ffe9"/><stop offset="1" stop-color="#fff3c4"/></linearGradient>
<linearGradient id="red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6b81"/><stop offset="1" stop-color="#d81f45"/></linearGradient>
<pattern id="ging" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#ffd3e2"/><rect width="5" height="10" fill="#ff9dbd" opacity=".7"/><rect width="10" height="5" fill="#ff9dbd" opacity=".7"/></pattern>
</defs>`;
  const wb = (d, w = 10) => `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="${w}" stroke-linejoin="round"/>`;   // 흰 스티커 테두리
  const shp = (d, fill, sw = 3.5) => `${wb(d)}<path d="${d}" fill="${fill}" stroke="${K}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  const STAR4 = 'M50 6 C54 38 62 46 94 50 C62 54 54 62 50 94 C46 62 38 54 6 50 C38 46 46 38 50 6Z';
  const HEART = 'M50 88 C14 64 6 40 18 24 C30 10 46 16 50 30 C54 16 70 10 82 24 C94 40 86 64 50 88Z';
  const STAR5 = 'M50 8 L62 36 L92 38 L68 58 L76 88 L50 72 L24 88 L32 58 L8 38 L38 36Z';
  const shine = (d) => `<path d="${d}" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>`;
  // 글자 스티커: 흰 테두리 + 굵은 색 글자
  const word = (txt, fill, size = 40, y = 64, extra = '') => `<text x="50" y="${y}" text-anchor="middle" font-size="${size}" font-weight="900" font-family='${SANS}' fill="#fff" stroke="#fff" stroke-width="14" stroke-linejoin="round">${txt}</text><text x="50" y="${y}" text-anchor="middle" font-size="${size}" font-weight="900" font-family='${SANS}' fill="${fill}" stroke="${K}" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${txt}</text>${extra}`;
  const bubble = (txt, col, size = 28) => {
    const d = 'M10 16 H90 a6 6 0 0 1 6 6 V62 a6 6 0 0 1 -6 6 H44 L26 86 L30 68 H10 a6 6 0 0 1 -6 -6 V22 a6 6 0 0 1 6 -6Z';
    return `${shp(d, '#fff')}<text x="50" y="${42 + size * 0.36}" text-anchor="middle" font-size="${size}" font-weight="900" fill="${col}" font-family='${SANS}'>${txt}</text>`;
  };
  const cloud = (txt, col, bg, size = 26) => {
    const d = 'M22 70 C6 70 4 50 18 46 C14 28 34 20 44 30 C50 14 74 14 78 32 C96 30 98 54 84 60 C90 74 72 80 62 72 L50 90 L50 72 C40 78 26 78 22 70Z';
    return `${shp(d, bg)}<text x="52" y="${44 + size * 0.36}" text-anchor="middle" font-size="${size}" font-weight="900" fill="${col}" font-family='${SANS}'>${txt}</text>`;
  };
  const SVG = {
    // 반짝
    spark: shp(STAR4, 'url(#holo)') + shine('M42 30 q4 10 0 14'),
    sparkG: shp(STAR4, 'url(#gold)') + shine('M42 30 q4 10 0 14'),
    trio: shp('M30 10 C32 26 36 30 52 32 C36 34 32 38 30 54 C28 38 24 34 8 32 C24 30 28 26 30 10Z', 'url(#holo)', 3) + shp('M70 40 C72 56 76 60 92 62 C76 64 72 68 70 84 C68 68 64 64 48 62 C64 60 68 56 70 40Z', 'url(#gold)', 3) + shp('M28 66 C29 74 31 76 39 77 C31 78 29 80 28 88 C27 80 25 78 17 77 C25 76 27 74 28 66Z', '#ff9fd0', 2.5),
    starface: shp(STAR5, '#ffd93b') + `<circle cx="42" cy="48" r="3.5" fill="${K}"/><circle cx="58" cy="48" r="3.5" fill="${K}"/><path d="M42 58 q8 8 16 0" stroke="${K}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="35" cy="56" r="4" fill="#ff9fb8"/><circle cx="65" cy="56" r="4" fill="#ff9fb8"/>`,
    shoot: `${wb('M8 86 L56 38 M14 70 L48 36 M26 90 L62 54', 16)}<path d="M8 86 L56 38" stroke="#ffb3e1" stroke-width="7" stroke-linecap="round"/><path d="M16 70 L48 38" stroke="#b9d3ff" stroke-width="5" stroke-linecap="round"/><path d="M28 90 L62 56" stroke="#c8ffe9" stroke-width="5" stroke-linecap="round"/>` + shp('M68 10 L76 28 L96 30 L80 42 L86 62 L68 50 L50 62 L56 42 L40 30 L60 28Z', 'url(#gold)', 3),
    glitter: [[30, 30, 12], [66, 24, 8], [70, 62, 13], [34, 70, 9], [50, 48, 6], [86, 44, 5], [14, 52, 5]].map(([x, y, r]) => `${wb(`M${x} ${y - r} C${x + r * .2} ${y - r * .2} ${x + r * .2} ${y - r * .2} ${x + r} ${y} C${x + r * .2} ${y + r * .2} ${x + r * .2} ${y + r * .2} ${x} ${y + r} C${x - r * .2} ${y + r * .2} ${x - r * .2} ${y + r * .2} ${x - r} ${y} C${x - r * .2} ${y - r * .2} ${x - r * .2} ${y - r * .2} ${x} ${y - r}Z`, 6)}<path d="M${x} ${y - r} C${x + r * .2} ${y - r * .2} ${x + r * .2} ${y - r * .2} ${x + r} ${y} C${x + r * .2} ${y + r * .2} ${x + r * .2} ${y + r * .2} ${x} ${y + r} C${x - r * .2} ${y + r * .2} ${x - r * .2} ${y + r * .2} ${x - r} ${y} C${x - r * .2} ${y - r * .2} ${x - r * .2} ${y - r * .2} ${x} ${y - r}Z" fill="${['#ffd93b', '#ff9fd0', '#9fd8ff', '#c8ffe9'][Math.round(x) % 4]}" stroke="${K}" stroke-width="2"/>`).join(''),
    // 하트
    heart: shp(HEART, 'url(#chr)') + shine('M26 30 q6 -10 16 -6') + '<circle cx="70" cy="34" r="3" fill="#fff"/>',
    pheart: shp(HEART, '#ff5c93') + shine('M26 30 q6 -10 16 -6'),
    hearts: shp('M38 70 C14 54 8 38 16 27 C24 17 35 21 38 30 C41 21 52 17 60 27 C68 38 62 54 38 70Z', '#ff8fb8', 3) + shp('M66 90 C46 77 41 64 48 55 C54 47 63 50 66 58 C69 50 78 47 84 55 C91 64 86 77 66 90Z', '#c08bff', 3),
    wheart: `${wb('M4 40 C16 26 30 30 34 42 M96 40 C84 26 70 30 66 42', 12)}<path d="M6 42 C14 26 28 26 34 40 C24 36 16 44 6 42Z M94 42 C86 26 72 26 66 40 C76 36 84 44 94 42Z" fill="#fff" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>` + shp('M50 86 C24 68 18 50 26 38 C34 27 46 31 50 41 C54 31 66 27 74 38 C82 50 76 68 50 86Z', 'url(#red)') + shine('M32 42 q4 -7 11 -5'),
    neonh: `<path d="${HEART}" fill="none" stroke="#fff" stroke-width="16" stroke-linejoin="round"/><path d="${HEART}" fill="none" stroke="#ff4fd8" stroke-width="8" stroke-linejoin="round"/><path d="${HEART}" fill="none" stroke="#ffe3f8" stroke-width="3" stroke-linejoin="round"/>`,
    letter: shp('M10 28 H90 V80 H10Z', '#fff7e6') + `<path d="M10 28 L50 58 L90 28" fill="none" stroke="${K}" stroke-width="3.5" stroke-linejoin="round"/>` + shp('M50 70 C36 61 33 52 37 46 C41 41 48 43 50 48 C52 43 59 41 63 46 C67 52 64 61 50 70Z', '#ff5c93', 2.6),
    // 리본·왕관
    bow: `${wb('M50 46 C30 20 8 24 10 42 C12 58 32 60 50 52 C68 60 88 58 90 42 C92 24 70 20 50 46Z M44 50 L30 88 L42 82 L48 92 L50 54 L52 92 L58 82 L70 88 L56 50Z')}<path d="M44 50 L30 88 L42 82 L48 92 L50 56Z M56 50 L70 88 L58 82 L52 92 L50 56Z" fill="url(#ging)" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><path d="M50 46 C30 20 8 24 10 42 C12 58 32 60 50 52 C68 60 88 58 90 42 C92 24 70 20 50 46Z" fill="url(#ging)" stroke="${K}" stroke-width="3.5" stroke-linejoin="round"/><rect x="42" y="40" width="16" height="16" rx="5" fill="#ff7aa6" stroke="${K}" stroke-width="3"/>`,
    redbow: `${wb('M50 46 C30 20 8 24 10 42 C12 58 32 60 50 52 C68 60 88 58 90 42 C92 24 70 20 50 46Z M44 50 L30 88 L42 82 L48 92 L50 54 L52 92 L58 82 L70 88 L56 50Z')}<path d="M44 50 L30 88 L42 82 L48 92 L50 56Z M56 50 L70 88 L58 82 L52 92 L50 56Z" fill="url(#red)" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><path d="M50 46 C30 20 8 24 10 42 C12 58 32 60 50 52 C68 60 88 58 90 42 C92 24 70 20 50 46Z" fill="url(#red)" stroke="${K}" stroke-width="3.5" stroke-linejoin="round"/><path d="M22 34 q8 -6 16 2" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/><rect x="42" y="40" width="16" height="16" rx="5" fill="#ff3b5c" stroke="${K}" stroke-width="3"/>`,
    crown: shp('M12 74 L8 28 L32 50 L50 18 L68 50 L92 28 L88 74Z', 'url(#gold)') + `<rect x="12" y="70" width="76" height="12" rx="4" fill="url(#gold)" stroke="${K}" stroke-width="3.5"/><circle cx="50" cy="56" r="7" fill="#ff5c93" stroke="${K}" stroke-width="2.5"/><circle cx="28" cy="62" r="4.5" fill="#6ad7ff" stroke="${K}" stroke-width="2"/><circle cx="72" cy="62" r="4.5" fill="#6ad7ff" stroke="${K}" stroke-width="2"/>`,
    tiara: shp('M8 76 C20 54 34 46 50 20 C66 46 80 54 92 76 C70 66 30 66 8 76Z', 'url(#slv)') + `<path d="M50 30 l4 10 10 2 -8 6 3 10 -9 -6 -9 6 3 -10 -8 -6 10 -2Z" fill="#ff9fd0" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="28" cy="64" r="4" fill="#9fd8ff" stroke="${K}" stroke-width="2"/><circle cx="72" cy="64" r="4" fill="#9fd8ff" stroke="${K}" stroke-width="2"/>`,
    daisy: [[22, 56], [50, 44], [78, 56]].map(([x, y]) => `${wb(`M${x} ${y - 16} a16 16 0 1 0 1 0Z`, 8)}` + [0, 60, 120, 180, 240, 300].map((a) => `<ellipse cx="${x + Math.cos(a * Math.PI / 180) * 9}" cy="${y + Math.sin(a * Math.PI / 180) * 9}" rx="7" ry="5" transform="rotate(${a} ${x + Math.cos(a * Math.PI / 180) * 9} ${y + Math.sin(a * Math.PI / 180) * 9})" fill="#fff" stroke="${K}" stroke-width="2.2"/>`).join('') + `<circle cx="${x}" cy="${y}" r="6" fill="#ffd93b" stroke="${K}" stroke-width="2.2"/>`).join('') + `<path d="M8 66 Q50 82 92 66" stroke="#6cc46a" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    ears: shp('M24 70 C10 40 14 8 28 8 C42 8 40 40 38 68Z', '#fff') + shp('M62 68 C60 40 58 8 72 8 C86 8 90 40 76 70Z', '#fff') + `<path d="M28 60 C22 40 24 18 29 18 C34 18 34 40 33 60Z M67 60 C66 40 66 18 71 18 C76 18 78 40 72 60Z" fill="#ffb3c8"/>` + `<path d="M8 84 Q50 56 92 84" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round"/><path d="M8 84 Q50 56 92 84" fill="none" stroke="${K}" stroke-width="11" stroke-linecap="round"/><path d="M8 84 Q50 56 92 84" fill="none" stroke="#ff9fd0" stroke-width="6" stroke-linecap="round"/>`,
    // 말풍선
    b1: bubble('찐친', '#ff5c93'),
    b2: bubble('최고!', '#2f6bff'),
    b3: cloud('꺄~♡', '#ff5c93', '#fff0f7'),
    b4: cloud('대박', '#7a3cff', '#f1ebff', 28),
    b5: bubble('OMG', '#ff7a1a', 30),
    b6: cloud('LOL', '#1aa86b', '#eafff4', 28),
    // 문구
    bff: word('BFF', '#9b6bff', 44, 66, '<path d="M18 76 q32 10 64 0" stroke="#ffd93b" stroke-width="5" fill="none" stroke-linecap="round"/>'),
    fav: word('최애', '#ff5c93', 38, 64, `<path d="M80 24 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z" fill="#ffd93b" stroke="${K}" stroke-width="2"/>`),
    forever: word('우정', '#2f6bff', 34, 50) + word('FOREVER', '#ff5c93', 18, 76),
    happy: word('행복♡', '#ff7a1a', 32, 62),
    best: word('BEST', '#ff3b5c', 30, 48) + word('DAY!', '#2f6bff', 30, 80),
    love: word('사랑해', '#ff3b5c', 28, 62),
    cute: word('cute', '#ff7ac8', 36, 62, '<circle cx="84" cy="30" r="5" fill="#ffd93b" stroke="#2a2340" stroke-width="2"/>'),
    hbd: word('HBD', '#00b4d8', 44, 62, `<path d="M14 24 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z M84 70 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z" fill="#ffd93b" stroke="${K}" stroke-width="2"/>`),
    // Y2K
    cd: `${wb('M50 8 a42 42 0 1 0 1 0Z')}<circle cx="50" cy="50" r="42" fill="url(#holo)" stroke="${K}" stroke-width="3.2"/><circle cx="50" cy="50" r="12" fill="#fff" stroke="${K}" stroke-width="3"/><path d="M24 34 a30 30 0 0 1 18 -14" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    fly: shp('M50 50 C34 18 8 20 12 40 C14 52 30 54 48 52 C30 58 20 74 32 82 C42 88 50 70 50 56 C50 70 58 88 68 82 C80 74 70 58 52 52 C70 54 86 52 88 40 C92 20 66 18 50 50Z', 'url(#holo)', 3.2) + `<rect x="47" y="36" width="6" height="40" rx="3" fill="${K}"/><path d="M48 36 q-6 -12 -12 -14 M52 36 q6 -12 12 -14" stroke="${K}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
    cherry: `${wb('M30 60 a16 16 0 1 0 1 0Z M68 64 a16 16 0 1 0 1 0Z M32 48 Q44 16 70 12 Q60 30 66 50')}<path d="M32 50 Q44 18 70 12 Q60 30 66 52" stroke="#3e9a4c" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M60 16 q14 -6 24 4 q-14 6 -24 -4Z" fill="#6cc46a" stroke="${K}" stroke-width="2.5"/><circle cx="30" cy="64" r="16" fill="#ff3b5c" stroke="${K}" stroke-width="3.2"/><circle cx="66" cy="68" r="16" fill="#ff3b5c" stroke="${K}" stroke-width="3.2"/><circle cx="24" cy="58" r="4" fill="#fff"/><circle cx="60" cy="62" r="4" fill="#fff"/>`,
    smiley: `${wb('M50 8 a42 42 0 1 0 1 0Z')}<circle cx="50" cy="50" r="42" fill="#ffe14d" stroke="${K}" stroke-width="3.5"/><ellipse cx="37" cy="40" rx="5" ry="8" fill="${K}"/><ellipse cx="63" cy="40" rx="5" ry="8" fill="${K}"/><path d="M28 58 Q50 82 72 58" stroke="${K}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
    phone: shp('M30 8 H70 a8 8 0 0 1 8 8 V84 a8 8 0 0 1 -8 8 H30 a8 8 0 0 1 -8 -8 V16 a8 8 0 0 1 8 -8Z', '#ff9fd0') + `<rect x="32" y="18" width="36" height="28" rx="4" fill="#c8ffe9" stroke="${K}" stroke-width="3"/><path d="M40 32 h6 M50 32 h10" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/>` + [0, 1, 2].map((r) => [0, 1, 2].map((c) => `<circle cx="${38 + c * 12}" cy="${58 + r * 10}" r="3.4" fill="#fff" stroke="${K}" stroke-width="1.8"/>`).join('')).join('') + `<path d="M64 8 L72 -4" stroke="${K}" stroke-width="4" stroke-linecap="round"/>`,
    shades: `${wb('M6 40 H94 M14 40 C6 40 4 60 18 70 C30 78 44 66 44 50 M56 50 C56 66 70 78 82 70 C96 60 94 40 86 40', 12)}<path d="M6 38 H94" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M42 44 C42 58 34 72 24 70 C10 66 8 52 12 44 C14 38 22 38 28 44 C32 38 40 38 42 44Z" fill="#ff5c93" stroke="${K}" stroke-width="3" transform="translate(0 2)"/><path d="M58 44 C58 58 66 72 76 70 C90 66 92 52 88 44 C86 38 78 38 72 44 C68 38 60 38 58 44Z" fill="#ff5c93" stroke="${K}" stroke-width="3" transform="translate(0 2)"/><path d="M18 50 q4 -4 9 -2 M64 50 q4 -4 9 -2" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  };
  const CATS = [
    { id: 'spark', ko: '반짝', en: 'Sparkle', k: ['spark', 'sparkG', 'trio', 'glitter', 'starface', 'shoot'] },
    { id: 'heart', ko: '하트', en: 'Hearts', k: ['heart', 'pheart', 'hearts', 'wheart', 'neonh', 'letter'] },
    { id: 'crown', ko: '리본·왕관', en: 'Bows', k: ['bow', 'redbow', 'crown', 'tiara', 'daisy', 'ears'] },
    { id: 'talk', ko: '말풍선', en: 'Bubbles', k: ['b1', 'b2', 'b3', 'b4', 'b5', 'b6'] },
    { id: 'word', ko: '문구', en: 'Words', k: ['bff', 'fav', 'forever', 'happy', 'best', 'love', 'cute', 'hbd'] },
  ];
  const PENS = ['#ff4fd8', '#3ef0ff', '#b6ff3b', '#ffd93b', '#9b6bff', '#ffffff', '#2a2340'];
  const TEXTC = ['#2a2340', '#ffffff', '#ff5c93', '#2f6bff', '#ff7a1a', '#9b6bff'];
  const TXT = {
    ko: { askTitle: '꾸민 것을 저장할까요?', askBody: '저장하지 않으면 방금 꾸민 것이 사라져요.', askSave: '저장하기', askDrop: '버리기', title: '꾸미기', done: '완료', st: '스티커', pen: '펜', tx: '글씨', thin: '가늘게', thick: '굵게', add: '넣기', ph: '쓰고 싶은 말', hint: '사진 위에 그려 보세요', empty: '스티커를 눌러 붙여요' },
    en: { askTitle: 'Save your decorations?', askBody: 'If you don’t save, the changes will be lost.', askSave: 'Save', askDrop: 'Discard', title: 'Decorate', done: 'Done', st: 'Stickers', pen: 'Pen', tx: 'Text', thin: 'Thin', thick: 'Thick', add: 'Add', ph: 'Type something', hint: 'Draw on the photo', empty: 'Tap a sticker to add it' },
  };
  const tx = (k) => TXT[app.lang()][k];

  const imgs = {};
  function stickerImg(k) {
    if (imgs[k]) return imgs[k];
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 112 112" width="400" height="400">${DEFS}${SVG[k]}</svg>`);
    imgs[k] = im; return im;
  }
  const ready = (k) => { const im = stickerImg(k); return im.complete && im.naturalWidth ? Promise.resolve(im) : new Promise((r) => { im.onload = () => r(im); im.onerror = () => r(null); }); };

  // ---------- 그리기 (사진 픽셀 좌표) ----------
  function textBox(c, it) { c.font = `${it.s}px ${HAND}`; return { w: c.measureText(it.text).width + it.s * 0.4, h: it.s * 1.15 }; }
  function drawItem(c, it) {
    if (it.t === 'pen') {
      const p = it.p; if (p.length < 2) return;
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      const path = () => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); if (p.length === 2) c.lineTo(p[0] + 0.1, p[1]); };
      const neon = it.c !== '#ffffff' && it.c !== '#2a2340';
      if (neon) { c.shadowColor = it.c; c.shadowBlur = it.w * 1.6; }
      c.strokeStyle = it.c; c.lineWidth = it.w; path(); c.stroke();
      if (neon) { c.shadowBlur = 0; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = it.w * 0.35; path(); c.stroke(); }
      c.restore(); return;
    }
    c.save(); c.translate(it.x, it.y); c.rotate(it.r || 0);
    if (it.t === 'st') {
      const im = stickerImg(it.k);
      if (im.complete && im.naturalWidth) { c.shadowColor = 'rgba(0,0,0,.22)'; c.shadowBlur = it.s * 0.04; c.shadowOffsetY = it.s * 0.02; c.drawImage(im, -it.s / 2, -it.s / 2, it.s, it.s); }
    } else if (it.t === 'tx') {
      c.font = `${it.s}px ${HAND}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = it.s * 0.16; c.strokeStyle = it.c === '#ffffff' ? '#2a2340' : '#ffffff'; c.strokeText(it.text, 0, 0);
      c.fillStyle = it.c; c.fillText(it.text, 0, 0);
    }
    c.restore();
  }
  function render(c, items) { for (const it of items || []) drawItem(c, it); }
  async function prepare(items) {   // 스티커 그림과 손글씨 글꼴이 준비된 뒤에 그린다
    const ks = [...new Set((items || []).filter((i) => i.t === 'st').map((i) => i.k))];
    await Promise.all(ks.map(ready));
    if ((items || []).some((i) => i.t === 'tx') && document.fonts) { try { await document.fonts.load(`40px ${HAND}`); } catch {} }
  }

  // ---------- 꾸미기 화면 ----------
  const root = $('#deco'), cv = $('#decoCanvas'), cx = cv.getContext('2d');
  const D = { base: null, items: [], undo: [], redo: [], sel: -1, mode: 'st', cat: 'spark', pen: PENS[0], penW: 0.012, textC: TEXTC[2], onDone: null, open: false, k: 1, ox: 0, oy: 0, ptr: new Map(), act: null };

  function open(base, items, onDone) {
    D.base = base; D.items = JSON.parse(JSON.stringify(items || [])); D.start = JSON.stringify(D.items); D.undo = []; D.redo = []; D.sel = -1; D.onDone = onDone; D.open = true; D.exit = null;
    root.hidden = false; document.body.classList.add('deco-on');
    app.nav.overlay({ close: onBack, swipe: false });   // 펜과 겹치니 밀어서 뒤로는 막는다
    texts(); setMode(D.mode); fit();
    prepare(D.items).then(draw);
  }
  // 뒤로 가기: 완료면 저장, 바뀐 게 있으면 저장할지 묻고, 아니면 그냥 닫기
  function onBack() {
    const changed = JSON.stringify(D.items) !== D.start;
    if (D.exit === 'save' || !changed) { close(true); return true; }
    if (D.exit === 'discard') { close(false); return true; }
    app.ask({
      title: tx('askTitle'), body: tx('askBody'), stay: tx('askSave'), go: tx('askDrop'),
      onStay: () => { D.exit = 'save'; app.nav.back(); },
      onGo: () => { D.exit = 'discard'; app.nav.back(); },
    });
    return false;   // 묻는 동안은 열어 둔다
  }
  function close(save = true) {
    if (!D.open) return;
    D.open = false; root.hidden = true; document.body.classList.remove('deco-on');
    const cb = D.onDone; D.onDone = null;
    if (save && cb) cb(D.items);
  }
  function fit() {   // 화면 크기에 맞춰 캔버스 크기 정하기
    const box = $('#decoStage').getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = D.base.width, bh = D.base.height, k = Math.min(box.width / bw, box.height / bh);
    const w = Math.max(1, Math.round(bw * k)), h = Math.max(1, Math.round(bh * k));
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    D.k = cv.width / bw; D.dpr = dpr;   // 사진 픽셀 → 캔버스 픽셀
    draw();
  }
  function draw() {
    if (!D.open) return;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    cx.drawImage(D.base, 0, 0, cv.width, cv.height);
    cx.setTransform(D.k, 0, 0, D.k, 0, 0);
    render(cx, D.items);
    const it = D.items[D.sel];
    if (it && it.t !== 'pen') {   // 고른 것: 점선 상자 + ✕ · ↻ 손잡이
      const b = boxOf(it), px = D.dpr / D.k;   // 화면 1점 = 사진 몇 픽셀
      cx.save(); cx.translate(it.x, it.y); cx.rotate(it.r || 0);
      cx.setLineDash([8 * px, 6 * px]); cx.lineWidth = 2.4 * px; cx.strokeStyle = '#7b61ff';
      cx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h); cx.setLineDash([]);
      for (const [hx, hy, ch] of [[-b.w / 2, -b.h / 2, '✕'], [b.w / 2, b.h / 2, '↻']]) {
        cx.fillStyle = '#7b61ff'; cx.beginPath(); cx.arc(hx, hy, 13 * px, 0, 7); cx.fill();
        cx.fillStyle = '#fff'; cx.font = `900 ${14 * px}px ${SANS}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(ch, hx, hy + px);
      }
      cx.restore();
    }
    $('#decoUndo').disabled = !D.undo.length; $('#decoRedo').disabled = !D.redo.length;
  }
  function boxOf(it) { if (it.t === 'tx') return textBox(cx, it); return { w: it.s * 1.02, h: it.s * 1.02 }; }
  const snap = () => { D.undo.push(JSON.stringify(D.items)); if (D.undo.length > 60) D.undo.shift(); D.redo = []; };
  function undo() { if (!D.undo.length) return; D.redo.push(JSON.stringify(D.items)); D.items = JSON.parse(D.undo.pop()); D.sel = -1; draw(); }
  function redo() { if (!D.redo.length) return; D.undo.push(JSON.stringify(D.items)); D.items = JSON.parse(D.redo.pop()); D.sel = -1; draw(); }

  // 스티커 · 글씨 붙이기 (사진 가운데쯤, 조금씩 비켜서)
  function addItem(it) {
    snap();
    const n = D.items.filter((i) => i.t !== 'pen').length, bw = D.base.width, bh = D.base.height;
    it.x = bw / 2 + ((n % 5) - 2) * bw * 0.06; it.y = bh / 2 + ((n % 3) - 1) * bh * 0.05; it.r = ((n % 5) - 2) * 0.08;
    D.items.push(it); D.sel = D.items.length - 1;
    if (it.t === 'st') ready(it.k).then(draw);
    if (it.t === 'tx' && document.fonts) document.fonts.load(`40px ${HAND}`).then(draw).catch(() => {});
    draw();
  }
  const unit = () => Math.min(D.base.width, D.base.height);
  function addSticker(k) { addItem({ t: 'st', k, s: unit() * 0.3 }); }
  function addText() {
    const v = $('#decoText').value.trim(); if (!v) { $('#decoText').focus(); return; }
    addItem({ t: 'tx', text: v.slice(0, 24), c: D.textC, s: unit() * 0.11 }); $('#decoText').value = ''; $('#decoText').blur();
  }

  // ---------- 손가락 ----------
  const toImg = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * D.base.width, (e.clientY - r.top) / r.height * D.base.height]; };
  function local(it, p) { const dx = p[0] - it.x, dy = p[1] - it.y, a = -(it.r || 0); return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]; }
  function hit(p) {
    for (let i = D.items.length - 1; i >= 0; i--) {
      const it = D.items[i]; if (it.t === 'pen') continue;
      const b = boxOf(it), q = local(it, p);
      if (Math.abs(q[0]) <= b.w / 2 && Math.abs(q[1]) <= b.h / 2) return i;
    }
    return -1;
  }
  function handle(p) {   // 고른 것의 ✕ · ↻
    const it = D.items[D.sel]; if (!it || it.t === 'pen') return null;
    const b = boxOf(it), q = local(it, p), r = 22 * D.dpr / D.k;
    if (Math.hypot(q[0] + b.w / 2, q[1] + b.h / 2) < r) return 'del';
    if (Math.hypot(q[0] - b.w / 2, q[1] - b.h / 2) < r) return 'rot';
    return null;
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const p = toImg(e); D.ptr.set(e.pointerId, p);
    if (D.mode === 'pen') {
      if (D.ptr.size > 1) { if (D.act && D.act.pen) { D.items.pop(); D.undo.pop(); } D.act = null; draw(); return; }   // 두 손가락이면 그리지 않음
      snap(); const it = { t: 'pen', c: D.pen, w: unit() * D.penW, p: [Math.round(p[0]), Math.round(p[1])] };
      D.items.push(it); D.act = { pen: it }; draw(); return;
    }
    if (D.ptr.size === 2 && D.sel >= 0) {   // 두 손가락: 크기 · 회전
      const [a, b] = [...D.ptr.values()], it = D.items[D.sel];
      D.act = { pinch: true, d: dist(a, b), a: ang(a, b), s: it.s, r: it.r || 0, moved: false }; return;
    }
    const h = handle(p);
    if (h === 'del') { snap(); D.items.splice(D.sel, 1); D.sel = -1; D.act = null; draw(); return; }
    if (h === 'rot') { const it = D.items[D.sel]; D.act = { rot: true, d0: dist([it.x, it.y], p), a0: ang([it.x, it.y], p), s: it.s, r: it.r || 0, moved: false }; return; }
    const i = hit(p);
    if (i >= 0) {
      if (i !== D.items.length - 1) { snap(); D.items.push(D.items.splice(i, 1)[0]); D.sel = D.items.length - 1; D.act = { drag: true, p, x: D.items[D.sel].x, y: D.items[D.sel].y, moved: true, snapped: true }; }
      else { D.sel = i; D.act = { drag: true, p, x: D.items[i].x, y: D.items[i].y, moved: false }; }
    } else { D.sel = -1; D.act = null; }
    draw();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!D.ptr.has(e.pointerId)) return;
    const p = toImg(e); D.ptr.set(e.pointerId, p);
    const A = D.act; if (!A) return;
    if (A.pen) { const q = A.pen.p, lx = q[q.length - 2], ly = q[q.length - 1]; if (Math.hypot(p[0] - lx, p[1] - ly) > unit() * 0.004) { q.push(Math.round(p[0]), Math.round(p[1])); draw(); } return; }
    const it = D.items[D.sel]; if (!it) return;
    const first = () => { if (!A.moved) { if (!A.snapped) snap(); A.moved = true; } };
    if (A.pinch && D.ptr.size >= 2) { const [a, b] = [...D.ptr.values()]; first(); it.s = Math.max(unit() * 0.04, A.s * dist(a, b) / A.d); it.r = A.r + ang(a, b) - A.a; draw(); return; }
    if (A.rot) { first(); it.s = Math.max(unit() * 0.04, A.s * dist([it.x, it.y], p) / A.d0); it.r = A.r + ang([it.x, it.y], p) - A.a0; draw(); return; }
    if (A.drag && D.ptr.size === 1) { first(); it.x = A.x + p[0] - A.p[0]; it.y = A.y + p[1] - A.p[1]; draw(); }
  });
  const up = (e) => {
    D.ptr.delete(e.pointerId);
    if (D.act && D.act.pinch && D.ptr.size === 1) { const it = D.items[D.sel], p = [...D.ptr.values()][0]; D.act = it ? { drag: true, p, x: it.x, y: it.y, moved: true, snapped: true } : null; return; }
    if (!D.ptr.size) { if (D.act && D.act.pen && D.act.pen.p.length < 4) draw(); D.act = null; }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  // ---------- 아래 도구 ----------
  function setMode(m) {
    D.mode = m; if (m === 'pen') D.sel = -1;
    for (const b of root.querySelectorAll('[data-dm]')) b.classList.toggle('on', b.dataset.dm === m);
    $('#decoSt').hidden = m !== 'st'; $('#decoPen').hidden = m !== 'pen'; $('#decoTx').hidden = m !== 'tx';
    cv.classList.toggle('pen', m === 'pen');
    draw();
  }
  function renderCats() {
    const chips = $('#decoCats'); chips.innerHTML = '';
    for (const c of CATS) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = c[app.lang()];
      b.className = c.id === D.cat ? 'on' : ''; b.onclick = () => { D.cat = c.id; renderCats(); };
      chips.append(b);
    }
    const grid = $('#decoGrid'); grid.innerHTML = '';
    for (const k of CATS.find((c) => c.id === D.cat).k) {
      const b = document.createElement('button'); b.type = 'button';
      const im = stickerImg(k).cloneNode(); im.alt = ''; b.append(im);
      b.onclick = () => addSticker(k);
      grid.append(b);
    }
  }
  function renderPens() {
    const row = $('#decoPens'); row.innerHTML = '';
    for (const c of PENS) {
      const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', c);
      b.className = 'dot' + (c === D.pen ? ' on' : ''); b.setAttribute('aria-label', c);
      b.onclick = () => { D.pen = c; renderPens(); };
      row.append(b);
    }
    for (const [w, key] of [[0.008, 'thin'], [0.018, 'thick']]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'w' + (D.penW === w ? ' on' : ''); b.textContent = tx(key);
      b.onclick = () => { D.penW = w; renderPens(); };
      row.append(b);
    }
  }
  function renderTextColors() {
    const row = $('#decoTxColors'); row.innerHTML = '';
    for (const c of TEXTC) {
      const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--c', c);
      b.className = 'dot' + (c === D.textC ? ' on' : ''); b.setAttribute('aria-label', c);
      b.onclick = () => { D.textC = c; renderTextColors(); const it = D.items[D.sel]; if (it && it.t === 'tx') { snap(); it.c = c; draw(); } };
      row.append(b);
    }
  }
  function texts() {
    $('#decoTitle').textContent = tx('title'); $('#decoDone').textContent = tx('done');
    for (const b of root.querySelectorAll('[data-dm]')) b.querySelector('span').textContent = tx(b.dataset.dm);
    $('#decoText').placeholder = tx('ph'); $('#decoAdd').textContent = tx('add'); $('#decoPenHint').textContent = tx('hint');
    renderCats(); renderPens(); renderTextColors();
  }
  for (const b of root.querySelectorAll('[data-dm]')) b.onclick = () => setMode(b.dataset.dm);
  $('#decoUndo').onclick = undo; $('#decoRedo').onclick = redo;
  $('#decoDone').onclick = () => { D.exit = 'save'; app.nav.back(); };   // 완료 = 저장하고 닫기
  $('#decoBack').onclick = () => app.nav.back();
  $('#decoAdd').onclick = addText;
  $('#decoText').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addText(); } });
  window.addEventListener('resize', () => { if (D.open) fit(); });

  return { open, close, render, prepare, isOpen: () => D.open, _state: D };
};
