/* 포즈팝 캐릭터 — 사진 없이 보여줄 때 나오는 주인공
 * 포피: 소품 테마 / 조이: 꾸밈 프레임 테마
 * 400×300 (4:3). 얼굴 가운데 (200,141), 너비 100 — 소품 위치의 기준 얼굴과 같다.
 */
(function () {
  const O = '#2a2340';
  const S = (w = 2.5) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const SKIN = '<radialGradient id="sk" cx=".45" cy=".38" r=".75"><stop offset="0" stop-color="#ffe7d6"/><stop offset=".75" stop-color="#f8d3b8"/><stop offset="1" stop-color="#efbd9c"/></radialGradient>' +
    '<linearGradient id="nk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3a985"/><stop offset=".45" stop-color="#f3c6a8"/></linearGradient>' +
    '<radialGradient id="iris" cx=".5" cy=".65" r=".6"><stop offset="0" stop-color="#7a5040"/><stop offset="1" stop-color="#2a1d22"/></radialGradient>';
  // 얼굴: 바탕 + 옆·턱 그늘(입체감)
  const FACE = `<path d="M150 134 C150 184 172 206 200 206 C228 206 250 184 250 134 C250 100 228 84 200 84 C172 84 150 100 150 134 Z" fill="url(#sk)" ${S()}/>` +
    '<radialGradient id="fsh" cx=".45" cy=".42" r=".62"><stop offset=".68" stop-color="#c98463" stop-opacity="0"/><stop offset="1" stop-color="#c98463" stop-opacity=".38"/></radialGradient>' +
    '<path d="M151 134 C151 183 172 205 200 205 C228 205 249 183 249 134 C249 101 228 85 200 85 C172 85 151 101 151 134 Z" fill="url(#fsh)"/>';
  // 눈: 큰 눈동자 + 반짝이 두 개
  const eye = (x) => `<ellipse cx="${x}" cy="147" rx="7" ry="8.6" fill="url(#iris)" stroke="${O}" stroke-width="1.6"/>` +
    `<circle cx="${x + 2.4}" cy="143.2" r="2.8" fill="#fff"/><circle cx="${x - 2.6}" cy="151" r="1.3" fill="#fff" opacity=".85"/>`;
  const EYES = eye(180) + eye(220);
  const CHEEKS = '<ellipse cx="166" cy="166" rx="11" ry="6.5" fill="#ff9fb0" opacity=".5"/><ellipse cx="234" cy="166" rx="11" ry="6.5" fill="#ff9fb0" opacity=".5"/>' +
    '<path d="M161 164 l3 -3 M166 165 l3 -3 M231 164 l3 -3 M236 165 l3 -3" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>';
  const NOSE = `<path d="M199.5 157 q3 3.5 -1 5" fill="none" stroke="#d2906c" stroke-width="2.2" stroke-linecap="round"/>`;
  // 목: 좁게, 턱 그림자
  const NECK = `<path d="M188 196 L188 228 Q200 234 212 228 L212 196 Z" fill="url(#nk)" ${S(2.2)}/>`;
  const svg = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="800" height="600"><defs>${defs}</defs>${body}</svg>`;

  // ---------- 포피: 안쪽으로 말린 단발, 옆으로 넘긴 앞머리, 하트 핀, 동그란 카라 블라우스 ----------
  const poppyWith = (POUT_BACK, POUT_FRONT) => svg(SKIN +
    '<linearGradient id="hr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#704a39"/><stop offset="1" stop-color="#3e271f"/></linearGradient>' +
    '<linearGradient id="bl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdfa"/><stop offset="1" stop-color="#f1e6e0"/></linearGradient>',
    POUT_BACK +
    // 뒷머리 (얼굴 뒤, 끝이 안쪽으로 말림)
    `<path d="M200 66 C148 66 124 100 127 148 C129 182 134 204 152 214 C162 218 170 212 168 202 L166 150 L234 150 L232 202 C230 212 238 218 248 214 C266 204 271 182 273 148 C276 100 252 66 200 66 Z" fill="url(#hr)" ${S()}/>` +
    NECK +
    POUT_FRONT +
    FACE +
    // 앞머리에 가려진 이마 그림자
    '<path transform="translate(0 6)" d="M147 140 C145 98 168 76 202 76 C236 76 256 98 253 140 C247 128 240 116 233 106 C224 118 206 126 184 126 C170 126 158 132 147 140 Z" fill="#e2a582" opacity=".45"/>' +
    // 옆으로 넘긴 앞머리 + 얼굴 옆 머리카락
    `<path d="M147 140 C145 98 168 76 202 76 C236 76 256 98 253 140 C247 128 240 116 233 106 C224 118 206 126 184 126 C170 126 158 132 147 140 Z" fill="url(#hr)" ${S()}/>` +
    '<path d="M186 96 C192 104 196 112 196 124 M214 92 C222 98 228 106 231 112" fill="none" stroke="#2f1d17" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>' +
    '<path d="M162 96 C176 82 196 78 214 80" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".28"/>' +
    // 하트 핀
    `<g transform="translate(236 104) rotate(-18)"><path d="M0 6 C-10 -1 -7 -10 0 -5 C7 -10 10 -1 0 6 Z" fill="#f4877f" ${S(2)}/><path d="M-3.5 -4 q-2 1 -2 3" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>` +
    // 눈썹·눈·속눈썹·코·입
    '<path d="M171 130 Q180 125 189 128 M211 128 Q220 125 229 130" fill="none" stroke="#5a3a2e" stroke-width="2.6" stroke-linecap="round"/>' +
    EYES +
    `<path d="M172.6 141 l-4.6 -3.2 M227.4 141 l4.6 -3.2" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/>` +
    CHEEKS + NOSE +
    `<path d="M188 172 Q200 186 212 172 Q200 176 188 172 Z" fill="#d95d6a" ${S(2.4)}/><path d="M195 179 q5 3 10 0" fill="none" stroke="#ff9aa6" stroke-width="2" stroke-linecap="round"/>`);

  // ---------- 조이: 풍성한 곱슬머리, 주근깨, 노란 후드티 ----------
  const curls = (pts, r) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  const joyWith = (JOUT_BACK, JOUT_FRONT) => svg(SKIN +
    '<radialGradient id="hr" cx=".4" cy=".25" r=".9"><stop offset="0" stop-color="#b9805a"/><stop offset="1" stop-color="#6a4330"/></radialGradient>' +
    '<linearGradient id="hd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd56e"/><stop offset="1" stop-color="#efad35"/></linearGradient>',
    JOUT_BACK + NECK + JOUT_FRONT +
    // 귀
    `<ellipse cx="149" cy="150" rx="8" ry="12" fill="#f7cdb0" ${S(2.2)}/><ellipse cx="251" cy="150" rx="8" ry="12" fill="#f7cdb0" ${S(2.2)}/>` +
    '<path d="M150 145 q-3 5 0 10 M250 145 q3 5 0 10" fill="none" stroke="#d99a78" stroke-width="2" stroke-linecap="round"/>' +
    FACE +
    // 곱슬머리: 테두리 층 → 머리색 층 → 밝은 곱슬
    `<g fill="${O}">${curls([[152, 124], [150, 106], [160, 90], [176, 78], [196, 72], [216, 74], [234, 82], [246, 96], [252, 112], [250, 126], [168, 106], [186, 100], [206, 99], [226, 102], [240, 110]], 17.5)}</g>` +
    '<path d="M151 122 C148 86 174 70 200 70 C228 70 252 86 249 122 C238 108 220 100 200 100 C180 100 162 108 151 122 Z" fill="#8e5f43"/>' +
    `<g fill="url(#hr)">${curls([[152, 124], [150, 106], [160, 90], [176, 78], [196, 72], [216, 74], [234, 82], [246, 96], [252, 112], [250, 126], [168, 106], [186, 100], [206, 99], [226, 102], [240, 110]], 15)}</g>` +
    '<path d="M164 90 a8 8 0 0 1 12 -4 M190 80 a8 8 0 0 1 12 0 M216 82 a8 8 0 0 1 11 4 M238 100 a7 7 0 0 1 6 8 M156 112 a7 7 0 0 1 4 -8" fill="none" stroke="#e0ad85" stroke-width="2.6" stroke-linecap="round"/>' +
    '<path d="M174 108 a9 9 0 0 0 14 2 M196 106 a9 9 0 0 0 14 0 M218 108 a9 9 0 0 0 12 4" fill="none" stroke="#4b2e22" stroke-width="2" stroke-linecap="round" opacity=".5"/>' +
    // 눈썹(신난 표정)·눈·주근깨·코·입
    '<path d="M169 129 Q180 122 190 127 M210 127 Q220 122 231 129" fill="none" stroke="#5a3a2e" stroke-width="3.2" stroke-linecap="round"/>' +
    EYES + CHEEKS +
    '<g fill="#c98a5e" opacity=".75"><circle cx="163" cy="159" r="1.7"/><circle cx="169" cy="162" r="1.7"/><circle cx="159" cy="164" r="1.7"/><circle cx="237" cy="159" r="1.7"/><circle cx="231" cy="162" r="1.7"/><circle cx="241" cy="164" r="1.7"/></g>' +
    NOSE +
    `<path d="M183 172 Q200 169 217 172 Q214 192 200 192 Q186 192 183 172 Z" fill="#8a3036" ${S(2.4)}/>` +
    '<path d="M185 173 Q200 171 215 173 L214.4 178 Q200 176 185.6 178 Z" fill="#fff"/><ellipse cx="200" cy="186.5" rx="7.5" ry="3.4" fill="#ef8a8a"/>');

  // ---------- 옷 (포피: 라벤더 니트 가디건 / 조이: 세이지 그린 오버셔츠) ----------
  const TORSO = (fill) => `<path d="M82 300 C86 256 124 234 170 226 L230 226 C276 234 314 256 318 300 Z" fill="${fill}" ${S()}/>`;
  const grad = (id, a, b) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
  // 입체감: 몸 바깥쪽 그림자 + 어깨 빛 + 목 아래 그림자
  const SHADE = '<defs><radialGradient id="shd" cx=".5" cy="-.15" r="1.05"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a1830" stop-opacity=".32"/></radialGradient>' +
    '<radialGradient id="lit" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
    '<path d="M82 300 C86 256 124 234 170 226 L230 226 C276 234 314 256 318 300 Z" fill="url(#shd)"/>' +
    '<ellipse cx="122" cy="252" rx="26" ry="12" transform="rotate(-24 122 252)" fill="url(#lit)"/><ellipse cx="278" cy="252" rx="24" ry="10" transform="rotate(24 278 252)" fill="url(#lit)" opacity=".6"/>';
  const NECKSHADOW = '<ellipse cx="200" cy="230" rx="20" ry="5" fill="#3a2230" opacity=".18"/>';
  // 어깨가 떨어지는 오버핏 솔기
  const dropSeam = (c) => `<path d="M124 238 C132 256 136 278 134 300 M276 238 C268 256 264 278 266 300" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`;

  // ---------- 포피 A: 라벤더 오버핏 니트 가디건 + 흰 스퀘어넥 + 금목걸이 ----------
  const pA_back = grad('cd', '#e2d4fa', '#ad94e0') + TORSO('url(#cd)') + SHADE + dropSeam('#9c83d0') +
    // 니트 결 (세로 골)
    '<path d="M104 280 q2 10 0 20 M112 270 q2 14 0 30 M288 270 q-2 14 0 30 M296 280 q-2 10 0 20 M146 262 q2 18 0 38 M254 262 q-2 18 0 38" fill="none" stroke="#9c83d0" stroke-width="1.4" opacity=".55" stroke-linecap="round"/>' +
    // 소매 접힘 (그늘 + 빛)
    '<path d="M96 290 q14 -6 30 -2" fill="none" stroke="#8e74c4" stroke-width="2" stroke-linecap="round" opacity=".7"/><path d="M98 285 q14 -6 28 -3" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>' +
    '<path d="M304 290 q-14 -6 -30 -2" fill="none" stroke="#8e74c4" stroke-width="2" stroke-linecap="round" opacity=".7"/>' +
    // 안쪽 흰 상의 (가디건 그림자가 드리움)
    `<defs><linearGradient id="tee" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9e1dd"/><stop offset=".22" stop-color="#fffdfa"/><stop offset=".78" stop-color="#fffdfa"/><stop offset="1" stop-color="#e9e1dd"/></linearGradient></defs>` +
    `<path d="M170 228 L230 228 L226 300 L174 300 Z" fill="url(#tee)" ${S(2.3)}/>` +
    '<path d="M186 266 q14 6 28 0" fill="none" stroke="#e6ddd8" stroke-width="2" stroke-linecap="round"/>';
  const pA_front =
    // 스퀘어넥 (살)
    `<path d="M183 227 L217 227 L217 244 Q200 247 183 244 Z" fill="#f3c6a8" ${S(2.2)}/>` + NECKSHADOW +
    '<path d="M184 228 h32 v6 q-16 4 -32 0 Z" fill="#d99a7a" opacity=".45"/>' +
    // 가디건 앞섶 (두툼한 니트 단)
    `<defs><linearGradient id="pl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8a1e8"/><stop offset=".5" stop-color="#d6c6f7"/><stop offset="1" stop-color="#b8a1e8"/></linearGradient></defs>` +
    `<path d="M170 228 C166 252 168 278 174 300 L160 300 C154 276 154 250 160 230 Z" fill="url(#pl)" ${S(2.3)}/>` +
    `<path d="M230 228 C234 252 232 278 226 300 L240 300 C246 276 246 250 240 230 Z" fill="url(#pl)" ${S(2.3)}/>` +
    '<path d="M172 232 C169 254 171 278 176 300 M228 232 C231 254 229 278 224 300" fill="none" stroke="#6d5a8f" stroke-width="3" opacity=".18"/>' +
    '<path d="M163 240 h6 M162 252 h6 M162 264 h6 M163 276 h6 M231 240 h6 M232 252 h6 M232 264 h6 M231 276 h6" stroke="#ab95dc" stroke-width="1.8" stroke-linecap="round"/>' +
    `<circle cx="236" cy="258" r="4" fill="#fff6e8" ${S(1.6)}/><circle cx="236" cy="282" r="4" fill="#fff6e8" ${S(1.6)}/>` +
    '<circle cx="234.8" cy="256.8" r="1.3" fill="#fff"/><circle cx="234.8" cy="280.8" r="1.3" fill="#fff"/><path d="M238 261 a4 4 0 0 1 -5 0 M238 285 a4 4 0 0 1 -5 0" stroke="#c9b48e" stroke-width="1.2" fill="none"/>' +
    // 금목걸이
    '<path d="M184 244 Q200 262 216 244" fill="none" stroke="#e0b44c" stroke-width="1.8"/><circle cx="200" cy="253" r="3.4" fill="#f2cf6a" stroke="#b98a22" stroke-width="1.2"/><circle cx="199" cy="252" r="1.1" fill="#fff"/>' +
    // 가슴 작은 하트 자수
    '<path d="M158 272 c-5 -4 -3 -8 0 -5 c3 -3 5 1 0 5z" fill="#f4877f"/>';

  // ---------- 조이 B: 세이지 그린 오버셔츠 + 흰 티 + 은색 체인 ----------
  const jB_back = grad('sg', '#c3d9bd', '#86a681') + TORSO('url(#sg)') + SHADE + dropSeam('#728f6d') +
    // 셔츠 주름 (그늘 + 빛)
    '<path d="M108 272 q8 12 6 28 M292 272 q-8 12 -6 28 M150 280 q6 10 4 20 M250 280 q-6 10 -4 20" fill="none" stroke="#6f8c6a" stroke-width="2" stroke-linecap="round" opacity=".55"/>' +
    '<path d="M112 270 q8 12 6 28 M296 270 q-8 12 -6 28" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".4"/>' +
    `<defs><linearGradient id="tee" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e5ddd8"/><stop offset=".25" stop-color="#fffdfa"/><stop offset=".75" stop-color="#fffdfa"/><stop offset="1" stop-color="#e5ddd8"/></linearGradient></defs>` +
    `<path d="M176 228 L224 228 L222 300 L178 300 Z" fill="url(#tee)" ${S(2.3)}/>` +
    '<path d="M188 270 q12 5 24 0 M190 288 q10 4 20 0" fill="none" stroke="#e6ddd8" stroke-width="2" stroke-linecap="round"/>';
  const jB_front =
    `<path d="M186 227 Q200 240 214 227" fill="#f3c6a8" ${S(2.2)}/>` + NECKSHADOW +
    '<path d="M188 236 Q200 250 212 236" fill="none" stroke="#8d93a0" stroke-width="2.6"/><path d="M188 236 Q200 250 212 236" fill="none" stroke="#e4e7ee" stroke-width="1.2" stroke-dasharray="2.5 2"/>' +
    // 카라가 드리운 그림자
    '<path d="M174 228 L184 242 L178 252 Z M226 228 L216 242 L222 252 Z" fill="#2a1830" opacity=".14"/>' +
    // 셔츠 카라
    `<defs><linearGradient id="col" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7dcc1"/><stop offset="1" stop-color="#97b592"/></linearGradient></defs>` +
    `<path d="M174 224 L160 232 L168 254 L184 240 Z" fill="url(#col)" ${S(2.3)}/><path d="M226 224 L240 232 L232 254 L216 240 Z" fill="url(#col)" ${S(2.3)}/>` +
    '<path d="M165 236 l5 12 M235 236 l-5 12" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>' +
    `<path d="M178 244 C176 264 177 284 178 300 M222 244 C224 264 223 284 222 300" fill="none" ${S(2.3)}/>` +
    `<circle cx="172" cy="264" r="2.4" fill="#f2efe6" ${S(1.2)}/><circle cx="172" cy="286" r="2.4" fill="#f2efe6" ${S(1.2)}/>` +
    // 가슴 주머니 두 개
    '<path d="M131 262 h28 v20 q-14 4 -28 0 Z M243 262 h28 v20 q-14 4 -28 0 Z" fill="#2a1830" opacity=".12"/>' +
    `<path d="M130 258 h28 v20 q-14 4 -28 0 Z" fill="#a9c6a3" ${S(2)}/><path d="M242 258 h28 v20 q-14 4 -28 0 Z" fill="#9fbd99" ${S(2)}/>` +
    '<path d="M130 265 h28 M242 265 h28" stroke="#6f8c6a" stroke-width="1.8"/><path d="M132 260 h24 M244 260 h24" stroke="#fff" stroke-width="1.4" opacity=".5"/>' +
    '<circle cx="171" cy="263" r=".9" fill="#fff"/><circle cx="171" cy="285" r=".9" fill="#fff"/>';

  const poppy = poppyWith(pA_back, pA_front);
  const joy = joyWith(jB_back, jB_front);

  window.PosePopArt = window.PosePopArt || {};
  window.PosePopArt.CHARS = { poppy, joy };
})();
