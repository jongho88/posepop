/* 포즈팝 캐릭터 — 사진 없이 보여줄 때 나오는 주인공
 * 포피: 소품 테마 / 조이: 꾸밈 프레임 테마
 * 400×300 (4:3) 기준. 얼굴 가운데 (200,141), 너비 100 — 소품 위치의 기준 얼굴과 같다.
 */
(function () {
  const O = '#2a2340';
  const SKIN = '<radialGradient id="sk" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fde2cc"/><stop offset=".8" stop-color="#f6cfb2"/><stop offset="1" stop-color="#ecb894"/></radialGradient>';
  const FACE = `<path d="M150 134 C150 184 172 206 200 206 C228 206 250 184 250 134 C250 100 228 84 200 84 C172 84 150 100 150 134 Z" fill="url(#sk)" stroke="${O}" stroke-width="2.5"/>`;
  const EYES = `<ellipse cx="180" cy="146" rx="6" ry="7.5" fill="${O}"/><ellipse cx="220" cy="146" rx="6" ry="7.5" fill="${O}"/><circle cx="182" cy="143" r="2.2" fill="#fff"/><circle cx="222" cy="143" r="2.2" fill="#fff"/>`;
  const CHEEKS = '<ellipse cx="168" cy="166" rx="11" ry="6" fill="#ff9fb0" opacity=".55"/><ellipse cx="232" cy="166" rx="11" ry="6" fill="#ff9fb0" opacity=".55"/>';
  const svg = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="800" height="600"><defs>${defs}</defs>${body}</svg>`;

  // 포피: 단발머리, 코랄 머리핀, 퍼프소매 블라우스
  const poppy = svg(SKIN +
    '<linearGradient id="hr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4636"/><stop offset="1" stop-color="#3f271e"/></linearGradient>' +
    '<linearGradient id="bl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf9"/><stop offset="1" stop-color="#f3e8e2"/></linearGradient>' +
    '<linearGradient id="sl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eadcd4"/></linearGradient>',
    `<path d="M58 300 C62 254 110 226 160 218 L240 218 C290 226 338 254 342 300 Z" fill="url(#bl)" stroke="${O}" stroke-width="2.5"/>` +
    `<path d="M60 300 C58 262 76 236 104 228 C120 236 128 254 126 278 C120 290 104 296 90 300 Z" fill="url(#sl)" stroke="${O}" stroke-width="2.5"/>` +
    `<path d="M340 300 C342 262 324 236 296 228 C280 236 272 254 274 278 C280 290 296 296 310 300 Z" fill="url(#sl)" stroke="${O}" stroke-width="2.5"/>` +
    '<path d="M86 248 Q92 256 98 250 M104 262 Q110 270 116 262 M314 248 Q308 256 302 250 M296 262 Q290 270 284 262" fill="none" stroke="#e2d2c8" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M200 240 V300" stroke="#eadcd4" stroke-width="3"/>' +
    `<circle cx="200" cy="262" r="4" fill="#f4877f" stroke="${O}" stroke-width="1.8"/><circle cx="200" cy="284" r="4" fill="#f4877f" stroke="${O}" stroke-width="1.8"/>` +
    '<path d="M184 196 L184 226 Q200 234 216 226 L216 196 Z" fill="#ecb894"/>' +
    `<path d="M200 230 C186 218 164 216 152 224 C150 240 170 252 196 246 Z" fill="#fff" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<path d="M200 230 C214 218 236 216 248 224 C250 240 230 252 204 246 Z" fill="#fff" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>` +
    '<path d="M158 228 C166 240 182 244 194 242 M242 228 C234 240 218 244 206 242" fill="none" stroke="#f4877f" stroke-width="2.2" stroke-linecap="round"/>' +
    `<path d="M200 236 C190 226 178 226 180 236 C182 244 194 242 200 236 Z M200 236 C210 226 222 226 220 236 C218 244 206 242 200 236 Z" fill="#f4877f" stroke="${O}" stroke-width="2.2"/>` +
    `<circle cx="200" cy="236" r="4.5" fill="#e46a6a" stroke="${O}" stroke-width="2"/>` +
    `<path d="M136 196 C126 120 150 74 200 72 C250 74 274 120 264 196 C258 200 250 200 246 196 L246 140 L154 140 L154 196 C150 200 142 200 136 196 Z" fill="url(#hr)" stroke="${O}" stroke-width="2.5"/>` +
    FACE +
    `<path d="M148 132 C148 96 170 78 200 78 C230 78 252 96 252 132 C246 126 240 118 236 112 C232 120 226 124 220 124 C214 116 210 110 206 106 C200 116 190 124 180 124 C176 118 172 112 168 108 C162 118 156 126 148 132 Z" fill="url(#hr)" stroke="${O}" stroke-width="2.5"/>` +
    '<path d="M166 92 C178 84 192 82 206 84" fill="none" stroke="#9a6a54" stroke-width="3" stroke-linecap="round" opacity=".8"/>' +
    `<g transform="rotate(-20 238 104)"><rect x="226" y="98" width="26" height="12" rx="6" fill="#f4877f" stroke="${O}" stroke-width="2.2"/><circle cx="239" cy="104" r="3" fill="#fff"/></g>` +
    EYES + CHEEKS + `<path d="M190 174 Q200 182 210 174" fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`);

  // 조이: 곱슬머리, 주근깨, 노란 후드티
  const joy = svg(SKIN +
    '<radialGradient id="hr" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#b57a52"/><stop offset="1" stop-color="#6e4630"/></radialGradient>' +
    '<linearGradient id="hd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd36a"/><stop offset="1" stop-color="#f0b23a"/></linearGradient>',
    `<path d="M58 300 C62 254 110 226 160 218 L240 218 C290 226 338 254 342 300 Z" fill="url(#hd)" stroke="${O}" stroke-width="2.5"/>` +
    `<path d="M146 222 C158 244 242 244 254 222 C266 228 270 244 258 256 C236 268 164 268 142 256 C130 244 134 228 146 222 Z" fill="#ffe08a" stroke="${O}" stroke-width="2.5"/>` +
    '<path d="M186 250 V276 M214 250 V276" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="186" cy="278" r="3" fill="#fff"/><circle cx="214" cy="278" r="3" fill="#fff"/>' +
    '<path d="M184 196 L184 228 Q200 236 216 228 L216 196 Z" fill="#ecb894"/>' +
    `<ellipse cx="149" cy="148" rx="8" ry="12" fill="#f6cfb2" stroke="${O}" stroke-width="2.2"/><ellipse cx="251" cy="148" rx="8" ry="12" fill="#f6cfb2" stroke="${O}" stroke-width="2.2"/>` +
    FACE +
    `<path d="M146 128 A16 16 0 0 1 152 100 A16 16 0 0 1 170 80 A17 17 0 0 1 196 72 A17 17 0 0 1 222 74 A17 17 0 0 1 244 88 A16 16 0 0 1 256 112 A15 15 0 0 1 254 130 C244 122 236 116 226 114 A12 12 0 0 1 206 116 A12 12 0 0 1 186 116 A12 12 0 0 1 166 118 C158 122 152 124 146 128 Z" fill="url(#hr)" stroke="${O}" stroke-width="2.5"/>` +
    '<path d="M170 92 a8 8 0 0 1 12 -4 M204 84 a8 8 0 0 1 12 2 M228 96 a8 8 0 0 1 10 6" fill="none" stroke="#d9a27a" stroke-width="2.6" stroke-linecap="round"/>' +
    EYES + CHEEKS +
    '<g fill="#c98a5e" opacity=".7"><circle cx="164" cy="160" r="1.8"/><circle cx="170" cy="164" r="1.8"/><circle cx="160" cy="166" r="1.8"/><circle cx="236" cy="160" r="1.8"/><circle cx="230" cy="164" r="1.8"/><circle cx="240" cy="166" r="1.8"/></g>' +
    `<path d="M182 172 Q200 170 218 172 Q214 190 200 190 Q186 190 182 172 Z" fill="#8a3036" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>` +
    '<path d="M184 173 Q200 171 216 173 L215 178 Q200 176 185 178 Z" fill="#fff"/><ellipse cx="200" cy="185" rx="7" ry="3" fill="#ef8a8a"/>');

  window.PosePopArt.CHARS = { poppy, joy };
})();
