/* 포즈팝 캐릭터 — 얼굴은 카메라로, 몸은 캐릭터 그림으로. 4포즈를 찍어 4×6 한 장(2×2)
 * 그림 한 장 = 832×1248 (2:3). 얼굴 자리(hole)는 그림마다 같은 자리.
 * 사진은 폰 안에서만 합성한다.
 */
window.PosePopCostume = function (app) {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const W = 832, H = 1248, SHEET = { W: 1200, H: 1800 };
  const INK = '#2a2340';
  const FONT = '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';

  // ---------- 캐릭터 목록 ----------
  // hole: 얼굴 자리 상자. mask: 얼굴을 오려낼 그림(없으면 타원). fit: 얼굴 너비 / 자리 너비
  const LIST = [
    {
      id: 'dino', title: 'DINO SQUAD', name: { ko: '3D 공룡', en: '3D Dino' },
      hole: { x: 253, y: 336, w: 274, h: 233 }, mask: 'costumes/dino-hole.webp', fit: 0.62, dy: 0.08,
      shade: '20,40,10', fill: '#4c7a3c', sheetBg: '#fffaf0', foot: '#3f9a4c', style: 'pastel',
      poses: [
        { img: 'costumes/dino-roar.webp', t: { ko: '크앙!', en: 'ROAR!' }, m: { ko: '무섭게 크앙!', en: 'Roar like a dino!' }, c: '#ffd34d', bg: ['#ffe6a8', '#ffb36b'] },
        { img: 'costumes/dino-skate.webp', t: { ko: '슝~', en: 'Whoosh!' }, m: { ko: '신나게 웃어요!', en: 'Big happy smile!' }, c: '#ff8fb1', bg: ['#cfeeff', '#8fd0ff'] },
        { img: 'costumes/dino-jump.webp', t: { ko: '점프!', en: 'JUMP!' }, m: { ko: '깜짝 놀란 얼굴!', en: 'Surprised face!' }, c: '#7fe0ff', bg: ['#e3d6ff', '#b49aff'] },
        { img: 'costumes/dino-wave.webp', t: { ko: '안녕!', en: 'Hi!' }, m: { ko: '멋지게 윙크!', en: 'Cool wink!' }, c: '#c7f36b', bg: ['#d9f7c8', '#8fdc8f'] },
      ],
    },
    {
      id: 'princess', title: 'PRINCESS DAY', name: { ko: '3D 공주님', en: '3D Princess' },
      hole: { x: 310, y: 210, w: 211, h: 231 }, mask: 'costumes/princess-hole.webp', fit: 0.92, dy: 0.06, shadeK: 0.45,
      shade: '70,40,30', fill: '#f8dce8', sheetBg: '#fff7fb', foot: '#e0609a', style: 'pastel',
      poses: [
        { img: 'costumes/princess-curtsy.webp', t: { ko: '안녕!', en: 'Hi!' }, m: { ko: '우아하게 미소~', en: 'Graceful smile~' }, c: '#ffb3d1', bg: ['#ffe3ef', '#f7b6d2'] },
        { img: 'costumes/princess-wave.webp', t: { ko: '반짝!', en: 'Sparkle!' }, m: { ko: '손 흔들며 활짝!', en: 'Wave and smile!' }, c: '#ffd34d', bg: ['#e9e1ff', '#c3b2ff'] },
        { img: 'costumes/princess-heart.webp', t: { ko: '사랑해', en: 'Love!' }, m: { ko: '하트 뿅!', en: 'Heart face!' }, c: '#ff7aa8', bg: ['#ffe8f0', '#ffc2d6'] },
        { img: 'costumes/princess-tada.webp', t: { ko: '짠!', en: 'Ta-da!' }, m: { ko: '깜짝 놀란 얼굴!', en: 'Surprised face!' }, c: '#9fe3ff', bg: ['#dff7ff', '#a9def5'] },
      ],
    },
    {
      id: 'hero', title: 'SUPER KID', name: { ko: '3D 슈퍼히어로', en: '3D Super Hero' },
      hole: { x: 303, y: 160, w: 226, h: 278 }, mask: 'costumes/hero-hole.webp', fit: 0.92, dy: 0.06, shadeK: 0.45,
      shade: '40,20,70', fill: '#e6dcf5', sheetBg: '#f6f2ff', foot: '#7a3fc2', style: 'pastel',
      poses: [
        { img: 'costumes/hero-stand.webp', t: { ko: '출동!', en: 'Hero time!' }, m: { ko: '자신 있게 씩~', en: 'Confident grin~' }, c: '#ffd34d', bg: ['#efe6ff', '#c9b4ff'] },
        { img: 'costumes/hero-fly.webp', t: { ko: '슝~!', en: 'Up, up!' }, m: { ko: '하늘을 나는 얼굴!', en: 'Flying face!' }, c: '#9fe3ff', bg: ['#e2f4ff', '#a9d8f5'] },
        { img: 'costumes/hero-pose.webp', t: { ko: '지킨다!', en: 'I got this!' }, m: { ko: '용감한 표정!', en: 'Brave face!' }, c: '#ff7aa8', bg: ['#fff0d9', '#ffd08a'] },
        { img: 'costumes/hero-lift.webp', hole: { x: 332, y: 319, w: 168, h: 189 }, mask: 'costumes/hero-lift-hole.webp', t: { ko: '끄응~!', en: 'So heavy!' }, m: { ko: '힘주는 얼굴!', en: 'Strong face!' }, c: '#7dffb0', bg: ['#e6ffe9', '#a8ecb5'] },
      ],
    },
    {
      id: 'tkd', title: 'BLACK BELT', name: { ko: '3D 태권소녀', en: '3D Taekwondo Girl' },
      hole: { x: 315, y: 192, w: 202, h: 221 }, mask: 'costumes/tkd-hole.webp', fit: 0.92, dy: 0.06, shadeK: 0.45,
      shade: '50,30,20', fill: '#f3d2b8', sheetBg: '#f3f8ff', foot: '#1d1d2b', style: 'pastel',
      poses: [
        { img: 'costumes/tkd-ready.webp', t: { ko: '준비!', en: 'Ready!' }, m: { ko: '눈빛 반짝!', en: 'Focused eyes!' }, c: '#ffd34d', bg: ['#e6f3ff', '#a8d4ff'] },
        { img: 'costumes/tkd-kick.webp', t: { ko: '얍!', en: 'Hi-yah!' }, m: { ko: '기합 넣는 얼굴!', en: 'Shout face!' }, c: '#ff6b6b', bg: ['#fff0e0', '#ffc98f'] },
        { img: 'costumes/tkd-board.webp', t: { ko: '격파!', en: 'Smash!' }, m: { ko: '힘주는 얼굴!', en: 'Power face!' }, c: '#ffb347', bg: ['#fff7d6', '#ffe08a'] },
        { img: 'costumes/tkd-medal.webp', t: { ko: '금메달!', en: 'Gold!' }, m: { ko: '활짝 웃어요!', en: 'Big smile!' }, c: '#ffd34d', bg: ['#ffe8f0', '#ffc2d6'] },
      ],
    },
    {
      id: 'ballet', title: 'TINY DANCER', name: { ko: '3D 발레소녀', en: '3D Ballerina' },
      hole: { x: 327, y: 138, w: 177, h: 209 }, mask: 'costumes/ballet-hole-1.webp', fit: 0.92, dy: 0.06, shadeK: 0.45,
      shade: '60,30,40', fill: '#f3d2b8', sheetBg: '#fff4f8', foot: '#e46a9a', style: 'pastel',
      poses: [
        { img: 'costumes/ballet-1.webp', t: { ko: '사뿐사뿐', en: 'Tip-toe' }, m: { ko: '우아하게 미소~', en: 'Graceful smile~' }, c: '#ff9fc8', bg: ['#fff0f6', '#ffc8dd'] },
        { img: 'costumes/ballet-2.webp', hole: { x: 338, y: 152, w: 158, h: 186 }, mask: 'costumes/ballet-hole-2.webp', t: { ko: '발끝으로!', en: 'On pointe!' }, m: { ko: '턱 살짝 들고~', en: 'Chin up~' }, c: '#c9a8ff', bg: ['#f5efff', '#d8c6ff'] },
        { img: 'costumes/ballet-3.webp', hole: { x: 333, y: 136, w: 168, h: 199 }, mask: 'costumes/ballet-hole-3.webp', t: { ko: '빙그르르', en: 'Twirl!' }, m: { ko: '신나는 얼굴!', en: 'Happy face!' }, c: '#9fe3ff', bg: ['#eaf8ff', '#b8e6ff'] },
        { img: 'costumes/ballet-4.webp', hole: { x: 349, y: 178, w: 144, h: 172 }, mask: 'costumes/ballet-hole-4.webp', t: { ko: '브라보!', en: 'Bravo!' }, m: { ko: '활짝 웃어요!', en: 'Big smile!' }, c: '#ffd34d', bg: ['#fff6e0', '#ffe1a8'] },
      ],
    },
    {
      id: 'king', title: 'LITTLE KING', name: { ko: '3D 임금님', en: '3D Little King' },
      hole: { x: 317, y: 284, w: 197, h: 183 }, mask: 'costumes/king-hole.webp', fit: 0.92, dy: 0.06, shadeK: 0.45,
      shade: '60,20,10', fill: '#f3d2b8', sheetBg: '#fff6e8', foot: '#b8860b', style: 'pastel',
      poses: [
        { img: 'costumes/king-stand.webp', t: { ko: '짐이로다!', en: 'I am King!' }, m: { ko: '근엄한 얼굴!', en: 'Royal face!' }, c: '#ffd34d', bg: ['#fff3d6', '#ffd98a'] },
        { img: 'costumes/king-order.webp', t: { ko: '여봐라!', en: 'Hear me!' }, m: { ko: '명령하는 얼굴!', en: 'Bossy face!' }, c: '#ff6b6b', bg: ['#ffe6e0', '#ffb8a8'] },
        { img: 'costumes/king-throne.webp', t: { ko: '납시오~', en: 'All hail!' }, m: { ko: '흐뭇한 미소~', en: 'Proud smile~' }, c: '#ffb347', bg: ['#f5ecff', '#d7c2ff'] },
        { img: 'costumes/king-manse.webp', t: { ko: '만세!', en: 'Hooray!' }, m: { ko: '활짝 웃어요!', en: 'Big smile!' }, c: '#7dffb0', bg: ['#e6ffe9', '#a8ecb5'] },
      ],
    },
    {
      id: 'bunny', tab: 'stickers', title: 'BUNNY POP', name: { ko: '스티커 토끼', en: 'Sticker Bunny' },
      hole: { x: 280, y: 384, w: 272, h: 256 }, mask: null, fit: 0.6, dy: 0.08,
      shade: '30,20,40', fill: '#ffe3ea', sheetBg: '#f4f0e8', foot: '#ff5c7a', style: 'memphis',
      poses: [
        { img: 'costumes/bunny-1.webp', t: { ko: '깡총!', en: 'HOP!' }, m: { ko: '활짝 웃어요!', en: 'Big smile!' }, c: '#ffd93b' },
        { img: 'costumes/bunny-2.webp', t: { ko: '냠냠', en: 'Yum!' }, m: { ko: '볼 빵빵!', en: 'Puff your cheeks!' }, c: '#4fd6a6' },
        { img: 'costumes/bunny-3.webp', t: { ko: '슝!', en: 'ZOOM!' }, m: { ko: '진지하게!', en: 'Serious face!' }, c: '#ff5c7a' },
        { img: 'costumes/bunny-4.webp', t: { ko: '사랑해', en: 'Love!' }, m: { ko: '윙크해 봐요!', en: 'Give a wink!' }, c: '#ff9fb8' },
      ],
    },
    {
      id: 'puppy', tab: 'stickers', title: 'PUPPY POP', name: { ko: '스티커 강아지', en: 'Sticker Puppy' },
      hole: { x: 280, y: 384, w: 272, h: 256 }, mask: null, fit: 0.6, dy: 0.08,
      shade: '30,20,40', fill: '#ffe9cf', sheetBg: '#f4f0e8', foot: '#c98a55', style: 'memphis',
      poses: [
        { img: 'costumes/puppy-1.webp', t: { ko: '멍멍!', en: 'WOOF!' }, m: { ko: '활짝 웃어요!', en: 'Big smile!' }, c: '#ffd93b' },
        { img: 'costumes/puppy-2.webp', t: { ko: '냠냠', en: 'Yum!' }, m: { ko: '볼 빵빵!', en: 'Puff your cheeks!' }, c: '#4fd6a6' },
        { img: 'costumes/puppy-3.webp', t: { ko: '잡았다!', en: 'Got it!' }, m: { ko: '깜짝 놀란 얼굴!', en: 'Surprised face!' }, c: '#2448d6' },
        { img: 'costumes/puppy-4.webp', t: { ko: '사랑해', en: 'Love!' }, m: { ko: '윙크해 봐요!', en: 'Give a wink!' }, c: '#ff9fb8' },
      ],
    },
    {
      id: 'cat', tab: 'stickers', title: 'KITTY POP', name: { ko: '스티커 고양이', en: 'Sticker Kitty' },
      hole: { x: 280, y: 384, w: 272, h: 256 }, mask: null, fit: 0.6, dy: 0.08,
      shade: '30,20,40', fill: '#ffe2c2', sheetBg: '#f4f0e8', foot: '#ffb35c', style: 'memphis',
      poses: [
        { img: 'costumes/cat-1.webp', t: { ko: '냐옹!', en: 'Meow!' }, m: { ko: '활짝 웃어요!', en: 'Big smile!' }, c: '#ffd93b' },
        { img: 'costumes/cat-2.webp', t: { ko: '생선 냠냠', en: 'Fishy!' }, m: { ko: '입 크게 냠!', en: 'Big bite!' }, c: '#4fd6a6' },
        { img: 'costumes/cat-3.webp', t: { ko: '털실 놀이', en: 'Yarn ball!' }, m: { ko: '깜짝 놀란 얼굴!', en: 'Surprised face!' }, c: '#ff8fb4' },
        { img: 'costumes/cat-4.webp', t: { ko: '사랑해', en: 'Love!' }, m: { ko: '윙크해 봐요!', en: 'Give a wink!' }, c: '#ff9fb8' },
      ],
    },
    {
      id: 'bear', tab: 'stickers', title: 'BEAR POP', name: { ko: '스티커 곰', en: 'Sticker Bear' },
      hole: { x: 280, y: 384, w: 272, h: 256 }, mask: null, fit: 0.6, dy: 0.08,
      shade: '30,20,40', fill: '#f2dcc4', sheetBg: '#f4f0e8', foot: '#b0784a', style: 'memphis',
      poses: [
        { img: 'costumes/bear-1.webp', t: { ko: '곰곰!', en: 'Bear hug!' }, m: { ko: '활짝 웃어요!', en: 'Big smile!' }, c: '#ffd93b' },
        { img: 'costumes/bear-2.webp', t: { ko: '꿀 냠냠', en: 'Honey!' }, m: { ko: '볼 빵빵!', en: 'Puff your cheeks!' }, c: '#ffb347' },
        { img: 'costumes/bear-3.webp', t: { ko: '데굴데굴', en: 'Roll it!' }, m: { ko: '신나는 얼굴!', en: 'Excited face!' }, c: '#4fd6a6' },
        { img: 'costumes/bear-4.webp', t: { ko: '사랑해', en: 'Love!' }, m: { ko: '윙크해 봐요!', en: 'Give a wink!' }, c: '#ff9fb8' },
      ],
    },
    {
      id: 'panda', tab: 'stickers', title: 'PANDA POP', name: { ko: '스티커 판다', en: 'Sticker Panda' },
      hole: { x: 280, y: 384, w: 272, h: 256 }, mask: null, fit: 0.6, dy: 0.08,
      shade: '30,20,40', fill: '#f3f0ea', sheetBg: '#f4f0e8', foot: '#2b2733', style: 'memphis',
      poses: [
        { img: 'costumes/panda-1.webp', t: { ko: '판다다!', en: 'Panda!' }, m: { ko: '활짝 웃어요!', en: 'Big smile!' }, c: '#ffd93b' },
        { img: 'costumes/panda-2.webp', t: { ko: '대나무 냠냠', en: 'Bamboo!' }, m: { ko: '오물오물~', en: 'Munch munch~' }, c: '#7ccf5a' },
        { img: 'costumes/panda-3.webp', t: { ko: '공 받아!', en: 'Catch!' }, m: { ko: '깜짝 놀란 얼굴!', en: 'Surprised face!' }, c: '#ff8fb4' },
        { img: 'costumes/panda-4.webp', t: { ko: '사랑해', en: 'Love!' }, m: { ko: '윙크해 봐요!', en: 'Give a wink!' }, c: '#ff9fb8' },
      ],
    },
    {
      id: 'penguin', tab: 'stickers', title: 'PENGUIN POP', name: { ko: '스티커 펭귄', en: 'Sticker Penguin' },
      hole: { x: 280, y: 384, w: 272, h: 256 }, mask: null, fit: 0.6, dy: 0.08,
      shade: '30,20,40', fill: '#e8eef8', sheetBg: '#f4f0e8', foot: '#ff9f2e', style: 'memphis',
      poses: [
        { img: 'costumes/penguin-1.webp', t: { ko: '펭펭!', en: 'Waddle!' }, m: { ko: '활짝 웃어요!', en: 'Big smile!' }, c: '#9fe3ff' },
        { img: 'costumes/penguin-2.webp', t: { ko: '생선 냠냠', en: 'Fishy!' }, m: { ko: '입 크게 냠!', en: 'Big bite!' }, c: '#4fd6a6' },
        { img: 'costumes/penguin-3.webp', t: { ko: '눈싸움!', en: 'Snowball!' }, m: { ko: '장난꾸러기 얼굴!', en: 'Silly face!' }, c: '#7fc8ff' },
        { img: 'costumes/penguin-4.webp', t: { ko: '사랑해', en: 'Love!' }, m: { ko: '윙크해 봐요!', en: 'Give a wink!' }, c: '#ff9fb8' },
      ],
    },
    {
      // 배경 여행: 온몸을 오려서 그림 배경 위에 스티커처럼 (img = 배경 그림)
      id: 'trip', kind: 'scene', title: 'SPACE TRIP', name: { ko: '우주 여행', en: 'Space Trip' },
      hole: { x: 166, y: 380, w: 500, h: 760 },   // 사람이 서는 자리 (편집할 때 크기 기준)
      sheetBg: '#2b2560', foot: '#ffd93b',
      poses: [
        { img: 'scenes/rocket.webp', t: { ko: '출발!', en: 'Blast off!' }, m: { ko: '온몸이 나오게 만세!', en: 'Full body, arms up!' }, c: '#ffd93b' },
        { img: 'scenes/stars.webp', t: { ko: '우주 둥둥', en: 'Floating!' }, m: { ko: '팔 벌리고 둥둥~', en: 'Arms out, float~' }, c: '#ff9fe0', floor: 0.82 },
        { img: 'scenes/moon.webp', t: { ko: '달 도착!', en: 'Moon!' }, m: { ko: '깡총 뛰는 포즈!', en: 'Jump pose!' }, c: '#9fe3ff' },
        { img: 'scenes/alien.webp', t: { ko: '외계인!', en: 'Alien pal!' }, m: { ko: '손 흔들며 안녕~', en: 'Wave hello~' }, c: '#7dffb0', floor: 0.78 },
      ],
    },
    {
      id: 'xmas', kind: 'scene', title: 'MERRY CHRISTMAS', name: { ko: '크리스마스 마을', en: 'Christmas Town' },
      hole: { x: 166, y: 380, w: 500, h: 760 },
      sheetBg: '#7a1f2b', foot: '#ffe9a8',
      poses: [
        { img: 'scenes/xmas-village.webp', t: { ko: '크리스마스!', en: 'Merry Xmas!' }, m: { ko: '온몸이 나오게 만세!', en: 'Full body, arms up!' }, c: '#ffd93b' },
        { img: 'scenes/xmas-sleigh.webp', t: { ko: '썰매 출발!', en: 'Sleigh ride!' }, m: { ko: '루돌프처럼 신나게!', en: 'Jump for joy!' }, c: '#ff6b6b' },
        { img: 'scenes/xmas-room.webp', t: { ko: '선물 왔다!', en: 'Presents!' }, m: { ko: '깜짝 놀란 포즈!', en: 'Surprised pose!' }, c: '#7dffb0', floor: 0.84 },
        { img: 'scenes/xmas-snowman.webp', t: { ko: '눈사람!', en: 'Snowman!' }, m: { ko: '눈사람처럼 팔 쭉!', en: 'Arms out like a snowman!' }, c: '#9fe3ff' },
      ],
    },
  ];
  const TXT = {
    ko: { retake: '다시 찍기', fixFace: '얼굴 위치 고치기', tapCut: '사진을 눌러\n다시 찍거나 고쳐요', bg: '배경 지우기', bgWork: '배경을 지우는 중…', bgFail: '배경 지우기를 준비하지 못했어요', editHint: '사진을 누르면 얼굴 위치를 고칠 수 있어요', editTitle: '얼굴을 끌어서 옮기고, 두 손가락으로 크기를 맞춰요', smaller: '작게', bigger: '크게', rotL: '↺ 왼쪽', rotR: '오른쪽 ↻', reset: '원래대로', done: '완료', shoot: '촬영 시작', again: '처음부터 다시 찍기', save: '사진 저장', home: '처음으로', back: '뒤로', noFace: '얼굴을 동그라미 안에 맞춰 주세요', sceneWait: '사람 찾기를 준비하는 중…', sceneFar: '뒤로 가서 온몸이 나오게!', sceneNone: '화면 안에 서 주세요', fixPerson: '사람 위치 고치기', sticker: '스티커 테두리', editTitleScene: '사람을 끌어서 옮기고, 두 손가락으로 크기를 맞춰요', poses: '4포즈', ready: '준비!' },
    en: { retake: 'Retake', fixFace: 'Fix face', tapCut: 'Tap a photo to\nretake or fix it', bg: 'Remove background', bgWork: 'Removing background…', bgFail: 'Could not prepare background removal', editHint: 'Tap a photo to fix the face', editTitle: 'Drag to move, pinch to resize', smaller: 'Smaller', bigger: 'Bigger', rotL: '↺ Left', rotR: 'Right ↻', reset: 'Reset', done: 'Done', shoot: 'Start', again: 'Start over', save: 'Save photo', home: 'Home', back: 'Back', noFace: 'Put your face in the circle', sceneWait: 'Getting ready…', sceneFar: 'Step back so your whole body shows!', sceneNone: 'Stand in the picture', fixPerson: 'Fix position', sticker: 'Sticker outline', editTitleScene: 'Drag to move, pinch to resize', poses: '4 poses', ready: 'Ready!' },
  };
  const tx = (k) => TXT[app.lang()][k];

  // ---------- 그림 불러오기 ----------
  const imgs = {}, done = {};   // done: 다 불러온 그림 (실시간 화면에서 바로 쓴다)
  // 그림 불러오기: 실패하면 0.8초 뒤 한 번 더. 그래도 안 되면 실패를 기억하지 않는다 (다음에 다시 시도)
  const fetchImg = (url) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('image ' + url)); im.src = url; });
  function load(src) {
    if (imgs[src]) return imgs[src];
    const url = src + '?v=' + app.version;
    imgs[src] = fetchImg(url)
      .catch(() => new Promise((r) => setTimeout(r, 800)).then(() => fetchImg(url + '&r=1')))
      .then((im) => { done[src] = im; return im; })
      .catch((e) => { delete imgs[src]; throw e; });
    return imgs[src];
  }
  // 얼굴 자리·얼굴 모양: 포즈마다 다를 수 있다 (없으면 캐릭터 공통)
  const holeOf = (C, i) => C.poses[i].hole || C.hole;
  const maskOf = (C, i) => C.poses[i].mask || C.mask;
  const loadAll = (C) => Promise.all([...C.poses.map((p, i) => [load(p.img), maskOf(C, i) ? load(maskOf(C, i)) : null]).flat()]);

  // 바탕 (포즈마다 한 번만 그려 둔다)
  const bgCache = new Map();
  function background(C, i) {
    const key = C.id + i;
    if (bgCache.has(key)) return bgCache.get(key);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const P = C.poses[i];
    if (C.style === 'pastel') {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.bg[0]); g.addColorStop(1, P.bg[1]);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.35)';
      [[120, 180, 70], [700, 260, 50], [650, 980, 90], [90, 860, 60], [420, 90, 34]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
    } else {   // 멤피스: 크림 바탕 + 색 조각
      c.fillStyle = '#f4f0e8'; c.fillRect(0, 0, W, H);
      const cols = ['#ffd93b', '#ff5c7a', '#4fd6a6', '#2448d6'];
      const rnd = mulberry(7 + i * 13);
      for (let k = 0; k < 16; k++) {
        const x = rnd() * W, y = rnd() * H, col = cols[k % 4], r = 10 + rnd() * 16, kind = k % 4;
        if (Math.abs(x - W / 2) < 240 && y > 200 && y < 1150) continue;   // 몸 자리는 비우기
        c.save(); c.translate(x, y); c.rotate(rnd() * 6.28); c.lineWidth = 6; c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round';
        if (kind === 0) { c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(-r / 2, -r, 0, 0); c.quadraticCurveTo(r / 2, r, r, 0); c.stroke(); }
        else if (kind === 1) { c.beginPath(); c.moveTo(0, -r); c.lineTo(r, r); c.lineTo(-r, r); c.closePath(); c.fill(); }
        else if (kind === 2) { c.beginPath(); c.arc(0, 0, r * 0.6, 0, 7); c.fill(); }
        else { c.fillRect(-r, -4, r * 2, 8); c.fillRect(-4, -r, 8, r * 2); }
        c.restore();
      }
    }
    c.fillStyle = 'rgba(40,40,60,.16)'; c.beginPath(); c.ellipse(W / 2, 1195, 250, 26, 0, 0, 7); c.fill();
    bgCache.set(key, cv);
    return cv;
  }
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---------- 카드 한 장 그리기 ----------
  // src: 얼굴이 들어 있는 그림(비디오/사진), xf: {x,y,s,m} — src의 점(0,0)이 카드의 (x,y)로, 배율 s, m=거울
  const faceCv = document.createElement('canvas');
  async function drawCard(ctx, C, i, src, xf, sc = 1, opt = {}) {
    const P = C.poses[i], mk = maskOf(C, i);
    const [cos, mask] = await Promise.all([load(P.img), mk ? load(mk) : null]);
    paint(ctx, C, i, src, xf, sc, cos, mask, opt);
  }
  function paint(ctx, C, i, src, xf, sc, cos, mask, opt = {}) {
    if (C.kind === 'scene') return paintScene(ctx, C, i, src, xf, sc, cos, opt);
    const P = C.poses[i], h = holeOf(C, i), w = Math.round(W * sc), hh = Math.round(H * sc);
    ctx.drawImage(background(C, i), 0, 0, w, hh);
    // 얼굴 칸: 얼굴만 오려 내고 위쪽에 후드 그늘
    if (faceCv.width !== w || faceCv.height !== hh) { faceCv.width = w; faceCv.height = hh; }
    const f = faceCv.getContext('2d');
    const cx = h.x + h.w / 2, cy = h.y + h.h / 2;
    f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, w, hh);
    f.setTransform(sc, 0, 0, sc, 0, 0);
    if (src && xf) {
      f.fillStyle = C.fill; f.fillRect(h.x - 10, h.y - 10, h.w + 20, h.h + 20);   // 빈 곳·지운 배경은 의상 안쪽 색
      f.save();
      if (xf.r) { f.translate(cx, cy); f.rotate(xf.r * Math.PI / 180); f.translate(-cx, -cy); }   // 얼굴 자리 가운데를 축으로 기울이기
      f.translate(xf.x, xf.y); f.scale(xf.m ? -xf.s : xf.s, xf.s); f.drawImage(src, 0, 0); f.restore();
    } else {
      f.fillStyle = '#fbe3d3'; f.fillRect(h.x - 10, h.y - 10, h.w + 20, h.h + 20);
      if (opt.face) {   // 예시 얼굴 (메인 캐릭터 그림): 얼굴 가운데 (50%,50%), 너비 22% → 얼굴 자리에 맞추기
        const F = window.PosePopArt.CHAR_FACE, iw = 400, ih = 300, k = h.w * C.fit / (F.w * iw);
        f.drawImage(opt.face, cx - F.x * iw * k, cy + h.h * C.dy - F.y * ih * k, iw * k, ih * k);
      }
    }
    const top = f.createLinearGradient(0, h.y, 0, h.y + h.h * 0.45);
    const sk = C.shadeK ?? 1;   // 얼굴 위 그늘 세기 (후드가 없는 캐릭터는 옅게)
    top.addColorStop(0, `rgba(${C.shade},${0.42 * sk})`); top.addColorStop(1, `rgba(${C.shade},0)`);
    f.fillStyle = top; f.fillRect(h.x - 20, h.y - 20, h.w + 40, h.h);
    const rim = f.createRadialGradient(cx, cy, h.w * 0.32, cx, cy, h.w * 0.62);
    rim.addColorStop(0, `rgba(${C.shade},0)`); rim.addColorStop(1, `rgba(${C.shade},${0.3 * sk})`);
    f.fillStyle = rim; f.fillRect(h.x - 20, h.y - 20, h.w + 40, h.h + 40);
    f.globalCompositeOperation = 'destination-in';
    if (mask) f.drawImage(mask, 0, 0, W, H);
    else { f.fillStyle = '#000'; f.beginPath(); f.ellipse(cx, cy, h.w / 2, h.h / 2, 0, 0, 7); f.fill(); }
    f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over';
    ctx.drawImage(faceCv, 0, 0);
    ctx.drawImage(cos, 0, 0, w, hh);
    drawTitle(ctx, C, i, sc, opt);
  }
  function drawTitle(ctx, C, i, sc, opt) {
    const P = C.poses[i];
    if (opt.noText) return;
    ctx.save(); ctx.scale(sc, sc);
    ctx.translate(i % 2 ? 620 : 240, 128); ctx.rotate((i % 2 ? 8 : -10) * Math.PI / 180);
    ctx.font = `900 92px ${FONT}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.lineWidth = 18; ctx.strokeStyle = INK; ctx.strokeText(P.t[app.lang()], 0, 30);
    ctx.fillStyle = P.c; ctx.fillText(P.t[app.lang()], 0, 30);
    ctx.restore();
  }

  // ---------- 배경 여행: 오린 사람을 흰 테두리 스티커로 ----------
  const personCv = document.createElement('canvas'), ringCv = document.createElement('canvas'), rimCv = document.createElement('canvas');
  // 배경 색 읽기 (포즈마다 한 번): 사람이 서는 쪽의 평균색 · 밝은 빛 색
  const statCache = new Map();
  function bgStats(bg, key) {
    if (statCache.has(key)) return statCache.get(key);
    const c = document.createElement('canvas'); c.width = 16; c.height = 24;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bg, 0, 0, 16, 24);
    const d = x.getImageData(0, 0, 16, 24).data, px = [];
    for (let y = 0; y < 24; y++) for (let xx = 0; xx < 16; xx++) { const i = (y * 16 + xx) * 4; px.push([d[i], d[i + 1], d[i + 2], y, xx]); }
    const avg = (a) => a.reduce((m, p) => [m[0] + p[0] / a.length, m[1] + p[1] / a.length, m[2] + p[2] / a.length], [0, 0, 0]).map(Math.round);
    const mid = avg(px.filter((p) => p[3] >= 7 && p[4] >= 2 && p[4] <= 13));
    const lum = (p) => p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11;
    const light = avg([...px].sort((a, b) => lum(b) - lum(a)).slice(0, 60));
    const st = { mid, light, dark: lum(mid) < 110 };
    statCache.set(key, st); return st;
  }
  function paintScene(ctx, C, i, src, xf, sc, bg, opt = {}) {
    const w = Math.round(W * sc), hh = Math.round(H * sc), h = C.hole;
    ctx.drawImage(bg, 0, 0, w, hh);
    if (!src && opt.face) {   // 예시 (메인 캐릭터 상반신, 배경 투명): 아래 가운데에
      src = opt.face; const k = W * 0.78 / opt.face.naturalWidth;
      xf = { x: W * 0.11, y: H - opt.face.naturalHeight * k + 6, s: k, m: false };
    }
    if (src && xf) {
      for (const c of [personCv, ringCv]) if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; }
      const p = personCv.getContext('2d');
      p.setTransform(1, 0, 0, 1, 0, 0); p.clearRect(0, 0, w, hh); p.setTransform(sc, 0, 0, sc, 0, 0);
      p.save();
      if (xf.r) { const cx = h.x + h.w / 2, cy = h.y + h.h / 2; p.translate(cx, cy); p.rotate(xf.r * Math.PI / 180); p.translate(-cx, -cy); }
      p.translate(xf.x, xf.y); p.scale(xf.m ? -xf.s : xf.s, xf.s); p.drawImage(src, 0, 0); p.restore();
      p.setTransform(1, 0, 0, 1, 0, 0);
      if (!S.sticker) { natural(ctx, C, i, bg, xf, sc, w, hh); drawTitle(ctx, C, i, sc, opt); return; }
      // 흰 테두리: 사람 모양을 둘레로 여러 번 찍고 흰색으로 칠한다
      const r = Math.max(2, 14 * sc), q = ringCv.getContext('2d');
      q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, hh);
      for (let a = 0; a < 16; a++) q.drawImage(personCv, Math.cos(a * Math.PI / 8) * r, Math.sin(a * Math.PI / 8) * r);
      q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, w, hh);
      q.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.shadowColor = 'rgba(20,10,40,.35)'; ctx.shadowBlur = 18 * sc; ctx.shadowOffsetY = 8 * sc;
      ctx.drawImage(ringCv, 0, 0); ctx.restore();
      ctx.drawImage(personCv, 0, 0);
    }
    drawTitle(ctx, C, i, sc, opt);
  }
  // 자연스럽게: 가장자리 다듬기 · 배경 색에 맞추기 · 둘레 빛 · 발밑 그림자 (personCv 에 사람이 그려진 뒤)
  function natural(ctx, C, i, bg, xf, sc, w, hh) {
    const st = bgStats(bg, C.id + i), p = personCv.getContext('2d'), q = ringCv.getContext('2d');
    const rgb = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    // 1) 가장자리를 살짝 안쪽으로 (오린 경계의 배경 찌꺼기 줄이기)
    q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, hh); q.drawImage(personCv, 0, 0);
    const e = Math.max(1, 1.6 * sc);
    for (const [dx, dy] of [[e, 0], [-e, 0], [0, e], [0, -e]]) { p.globalCompositeOperation = 'destination-in'; p.drawImage(ringCv, dx, dy); }
    q.clearRect(0, 0, w, hh); q.drawImage(personCv, 0, 0);   // 다듬은 모양 보관 (색 바꾼 뒤 다시 씌운다)
    // 2) 배경 색에 맞추기: 부드러운 빛 섞기 + 아주 옅은 색 입히기
    p.globalCompositeOperation = 'soft-light'; p.fillStyle = rgb(st.mid, 0.55); p.fillRect(0, 0, w, hh);
    p.globalCompositeOperation = 'source-atop'; p.fillStyle = rgb(st.mid, st.dark ? 0.16 : 0.1); p.fillRect(0, 0, w, hh);
    p.globalCompositeOperation = 'destination-in'; p.drawImage(ringCv, 0, 0);
    p.globalCompositeOperation = 'source-over';
    // 3) 발밑 그림자
    if (xf.foot) {
      const fx = xf.x + (xf.m ? -1 : 1) * xf.s * xf.foot.u, fy = xf.y + xf.s * xf.foot.v, fw = xf.s * xf.foot.w * 0.62;
      ctx.save(); ctx.scale(sc, sc); ctx.translate(fx, fy); ctx.scale(1, 0.18);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, fw);
      g.addColorStop(0, 'rgba(15,10,30,.5)'); g.addColorStop(0.6, 'rgba(15,10,30,.22)'); g.addColorStop(1, 'rgba(15,10,30,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, fw, 0, 7); ctx.fill(); ctx.restore();
    }
    ctx.drawImage(personCv, 0, 0);
    // 4) 둘레 빛: 사람 테두리 안쪽 얇은 띠에 배경의 밝은 빛을 번지게
    if (rimCv.width !== w || rimCv.height !== hh) { rimCv.width = w; rimCv.height = hh; }
    const r = rimCv.getContext('2d'), k = Math.max(1.5, 5 * sc);
    r.globalCompositeOperation = 'source-over'; r.clearRect(0, 0, w, hh); r.drawImage(ringCv, 0, 0);
    r.globalCompositeOperation = 'source-in'; r.fillStyle = rgb(st.light, 1); r.fillRect(0, 0, w, hh);
    r.globalCompositeOperation = 'destination-out';
    for (const [dx, dy] of [[k, k], [-k, k], [k, -k], [-k, -k]]) r.drawImage(ringCv, dx, dy);
    r.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.45; ctx.drawImage(rimCv, 0, 0); ctx.restore();
  }
  // 사람 모양(알파)에서 사람이 있는 상자 찾기 → 배경 속 서는 자리에 맞춘 xf
  const boxCv = document.createElement('canvas'); boxCv.width = 64; boxCv.height = 64;
  function personBox(mask, fw, fh) {
    const b = boxCv.getContext('2d', { willReadFrequently: true });
    b.clearRect(0, 0, 64, 64); b.drawImage(mask, 0, 0, 64, 64);
    const d = b.getImageData(0, 0, 64, 64).data;
    let x0 = 64, y0 = 64, x1 = -1, y1 = -1, n = 0;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) if (d[(y * 64 + x) * 4 + 3] > 120) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (n < 20) return null;   // 사람이 거의 없음
    return { x: x0 / 64 * fw, y: y0 / 64 * fh, w: (x1 - x0 + 1) / 64 * fw, h: (y1 - y0 + 1) / 64 * fh, feet: y1 < 61 };
  }
  function sceneXf(box, fw, fh, m, floor = 0.93) {   // floor: 배경에서 발이 닿을 높이 (발판이 있는 그림은 더 위)
    if (!box) box = { x: 0, y: 0, w: fw, h: fh, feet: false };   // 사람을 못 찾으면 사진 전체를 스티커로
    let s, bottom;
    if (box.feet) { s = Math.min(H * 0.64 / box.h, W * 0.8 / box.w); bottom = H * floor; }   // 온몸: 발을 바닥에
    else { s = Math.min(W * 0.78 / box.w, H * 0.72 / box.h); bottom = H + 12; }               // 상반신: 아래 끝에 붙여서
    const cx = box.x + box.w / 2;
    const foot = box.feet ? { u: cx, v: box.y + box.h, w: box.w } : null;   // 발밑 그림자 자리 (사진 좌표)
    return { x: m ? W / 2 + s * cx : W / 2 - s * cx, y: bottom - s * (box.y + box.h), s, m, r: 0, found: true, feet: box.feet, foot };
  }

  // ---------- 첫 화면 카드 (400×300: 포즈 두 개를 나란히) ----------
  async function drawThumb(cv, C) {   // 첫 화면 카드: 첫 포즈와 마지막 포즈 두 장만 불러와서
    await Promise.all([0, 3].map((i) => Promise.all([load(C.poses[i].img), maskOf(C, i) ? load(maskOf(C, i)) : null])));   // 못 받으면 오류 → 미리보기를 저장하지 않고 나중에 다시
    const c = cv.getContext('2d'), face = app.sampleFace();
    const t = document.createElement('canvas'); t.width = 200; t.height = 300; const tc = t.getContext('2d');
    for (const [k, i] of [[0, 0], [1, 3]]) {
      tc.clearRect(0, 0, 200, 300);
      await drawCard(tc, C, i, null, null, 200 / W, { noText: true, face });
      c.drawImage(t, k * 200, 0);
    }
  }

  // ---------- 촬영 화면 ----------
  const S = { sticker: !!app.store.get('tripSticker', false), bg: !!app.store.get('csBg', false), deco: [], C: null, shots: [], i: 0, busy: false, xf: null, raf: 0, lastDet: 0, faceSeen: 0, count: null, flash: 0, ready: null };
  const live = $('#csCanvas'), lctx = live.getContext('2d');
  const LIVE_SC = live.width / W;

  function open(id) {
    S.C = LIST.find((c) => c.id === id) || LIST[0];
    S.shots = [null, null, null, null]; S.deco = []; S.i = 0; S.retake = false; S.busy = false; S.xf = null; S.count = null;
    S.liveCut = null; S.liveBox = null; S.lastDet = 0;
    if (S.C.kind === 'scene') { const seg = segOf(); if (seg.state !== 'ready') seg.load().catch(() => {}); }
    S.ready = loadAll(S.C); S.ready.catch(() => {});   // 못 받으면 찍을 때 다시 받는다
    $('#csDone').hidden = true; $('#csEdit').hidden = true; $('#csLive').hidden = false;
    renderSlots(); setMission(); setButtons();
    requestAnimationFrame(fitLive);
    app.faces.load();
    cancelAnimationFrame(S.raf); S.raf = requestAnimationFrame(tick);
  }
  function leave() { cancelAnimationFrame(S.raf); S.raf = 0; S.busy = false; }
  function setMission() {
    const P = S.C.poses[S.i];
    $('#csMission').innerHTML = '';
    const b = document.createElement('b'); b.textContent = `${S.i + 1}/4 · ${P.t[app.lang()]}`;
    const s = document.createElement('span'); s.textContent = P.m[app.lang()];
    $('#csMission').append(b, s);
  }
  function setButtons() {
    $('#csShoot .label').textContent = tx('shoot');
    $('#csDeco').textContent = app.lang() === 'ko' ? '✨ 꾸미기' : '✨ Decorate';
    $('#csAgain').textContent = tx('again'); $('#csSave').textContent = tx('save'); $('#csHome').textContent = tx('home');
    $('#csShoot').disabled = S.busy;
    if (S.C.kind !== 'scene') $('#csHint').textContent = tx('noFace');
  }
  function renderSlots() {
    const box = $('#csSlots'); box.innerHTML = '';
    S.C.poses.forEach((P, i) => {
      const d = document.createElement('div'); d.className = 'cs-slot' + (i === S.i && (S.retake || !S.shots.every(Boolean)) ? ' on' : '');
      if (S.shots[i]) { const im = document.createElement('img'); im.src = S.shots[i].thumb; im.alt = ''; d.append(im); }
      else { const sp = document.createElement('span'); sp.textContent = P.t[app.lang()]; d.append(sp); }
      box.append(d);
    });
  }

  // 얼굴 찾아서 얼굴 자리에 맞추기 (부드럽게 따라감)
  function targetXf(now) {
    const v = app.video, vw = v.videoWidth, vh = v.videoHeight;
    if (!vw) return null;
    const C = S.C, h = holeOf(C, Math.min(S.i, 3)), m = app.mirror();
    let box = null;
    if (now - S.lastDet > 70) {
      S.lastDet = now;
      let best = null;   // 가장 큰 얼굴 (face.js · 픽셀 상자)
      for (const b of app.faces.detect(v) || []) if (!best || b.w > best.w) best = b;
      if (best) { S.det = best; S.faceSeen = now; }
    }
    if (S.det) box = S.det;   // 잠깐 놓쳐도 마지막 얼굴 자리를 그대로 (가운데로 튀지 않게)
    let cx, cy, s;
    if (box) { s = (h.w * C.fit) / box.w; cx = box.x + box.w / 2; cy = box.y + box.h / 2; }
    else { s = (h.h * 2.6) / vh; cx = vw / 2; cy = vh * 0.45; }   // 얼굴을 못 찾으면 화면 가운데를
    // 카메라 화면이 얼굴 자리보다 작으면 키운다 (빈칸이 생기지 않게)
    const pad = 6;
    s = Math.max(s, (h.w + pad * 2) / vw, (h.h + pad * 2) / vh);
    // 비디오 점 (cx,cy) → 카드의 얼굴 자리 가운데
    let px = h.x + h.w / 2 - (m ? -1 : 1) * (cx - vw / 2) * s, py = h.y + h.h / 2 + h.h * C.dy - (cy - vh / 2) * s;   // 비디오 가운데가 놓일 자리
    // 카메라 화면 끝이 얼굴 자리 안으로 들어오지 않게 밀어 넣는다 (얼굴이 조금 비켜나더라도)
    const hw = vw * s / 2, hh = vh * s / 2;
    px = Math.min(Math.max(px, h.x + h.w + pad - hw), h.x - pad + hw);
    py = Math.min(Math.max(py, h.y + h.h + pad - hh), h.y - pad + hh);
    // 그릴 때는 비디오 (0,0)이 놓일 자리: 거울이면 오른쪽 끝에서 시작
    return { x: m ? px + hw : px - hw, y: py - hh, s, m, found: !!box };
  }
  // 배경 여행 실시간: 0.15초마다 사람을 오려서 자리 맞추기
  function sceneLive(now) {
    const v = app.video, vw = v.videoWidth, vh = v.videoHeight, seg = segOf();
    if (!vw || seg.state !== 'ready') return null;
    if (now - S.lastDet > 150) {
      S.lastDet = now;
      const k = Math.min(1, 480 / vw), liveFr = document.createElement('canvas');   // 새 캔버스 (사람 모양은 사진마다 기억되므로)
      liveFr.width = Math.round(vw * k); liveFr.height = Math.round(vh * k);
      liveFr.getContext('2d').drawImage(v, 0, 0, liveFr.width, liveFr.height);
      const cut = cutPerson(liveFr);
      if (cut) { S.liveCut = cut; S.liveBox = personBox(segOf().mask(liveFr), liveFr.width, liveFr.height); S.liveK = k; }
    }
    if (!S.liveCut) return null;
    const t = sceneXf(S.liveBox, S.liveCut.width, S.liveCut.height, app.mirror(), S.C.poses[Math.min(S.i, 3)].floor);
    t.found = !!S.liveBox;
    return t;
  }
  function tick(now) {
    S.raf = requestAnimationFrame(tick);
    if (app.screen() !== 'costume' || $('#csLive').hidden) return;
    const scene = S.C.kind === 'scene';
    const t = scene ? sceneLive(now) : targetXf(now);
    if (t) {
      if (!S.xf || S.xf.m !== t.m) S.xf = { ...t };
      else { const k = 0.3; S.xf.x += (t.x - S.xf.x) * k; S.xf.y += (t.y - S.xf.y) * k; S.xf.s += (t.s - S.xf.s) * k; S.xf.found = t.found; }
    }
    const C = S.C, pi = Math.min(S.i, 3), P = C.poses[pi];
    const mk = maskOf(C, pi), cos = done[P.img], mask = mk && done[mk];
    if (!cos || (mk && !mask)) return;
    paint(lctx, C, pi, scene ? (S.liveCut || null) : (app.video.videoWidth ? app.video : null), S.xf, LIVE_SC, cos, mask);
    // 카운트다운 · 번쩍
    if (S.count != null) {
      lctx.save(); lctx.font = `900 ${Math.round(live.width * 0.34)}px ${FONT}`; lctx.textAlign = 'center'; lctx.textBaseline = 'middle';
      lctx.lineWidth = live.width * 0.03; lctx.strokeStyle = INK; lctx.lineJoin = 'round';
      lctx.strokeText(S.count, live.width / 2, live.height * 0.8); lctx.fillStyle = '#fff'; lctx.fillText(S.count, live.width / 2, live.height * 0.8);
      lctx.restore();
    }
    if (S.flash > 0) { lctx.fillStyle = `rgba(255,255,255,${S.flash})`; lctx.fillRect(0, 0, live.width, live.height); S.flash = Math.max(0, S.flash - 0.08); }
    if (scene) {
      const st = segOf().state, msg = st === 'failed' ? '' : st !== 'ready' || !S.liveCut ? tx('sceneWait') : !S.liveBox ? tx('sceneNone') : !S.liveBox.feet ? tx('sceneFar') : '';
      $('#csHint').textContent = msg; $('#csHint').hidden = !msg;
    } else $('#csHint').hidden = !!(S.xf && S.xf.found) || app.faces.state === 'failed';
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function shoot() {
    if (S.busy) return;
    if (S.i >= 4) { S.i = Math.max(0, S.shots.findIndex((x) => !x)); }   // 다 못 찍었는데 끝난 상태면 빈 칸부터
    S.busy = true; setButtons();
    try {
      await S.ready.catch(() => (S.ready = loadAll(S.C)));   // 처음에 못 받은 그림이 있으면 다시
      while (S.i < 4 && S.busy) {
        setMission(); renderSlots();
        for (let n = 3; n >= 1 && S.busy; n--) { S.count = n; await wait(800); }
        S.count = null;
        if (!S.busy) break;
        await capture(S.i);
        S.flash = 1; app.shutter();
        if (S.retake) { S.i = 4; break; }   // 한 컷만 다시 찍기
        S.i++;
        renderSlots();
        if (S.i < 4) { setMission(); await wait(900); }
      }
    } catch (e) {   // 문제가 생겨도 버튼이 멈춘 채로 남지 않게, 무슨 일인지 알려 준다
      console.error('costume shoot', e);
      app.toast((app.lang() === 'ko' ? '찍다가 문제가 생겼어요: ' : 'Something went wrong: ') + ((e && e.message) || e));
    } finally { S.busy = false; S.count = null; setButtons(); }
    if (S.retake && S.i === 4) { await wait(400); app.nav.back(); return; }   // 다시 찍은 컷 → 4×6으로 (겹창 닫기)
    if (S.shots.every(Boolean)) {
      if (app.stat) app.stat('char', S.C.id);
      if (S.bg && S.C.kind !== 'scene') { const seg = segOf(); if (seg.state !== 'ready') { app.toast(tx('bgWork')); try { await seg.load(); } catch {} } for (let i = 0; i < 4; i++) await renderShot(i); }
      finish();
    }
  }
  // 지금 화면의 비디오 한 장을 그대로 떠서 보관 (나중에 원본 크기로 다시 그린다)
  async function capture(i) {
    const v = app.video;
    const fr = document.createElement('canvas'); fr.width = v.videoWidth || 4; fr.height = v.videoHeight || 3;
    if (v.videoWidth) fr.getContext('2d').drawImage(v, 0, 0);
    const xf = S.C.kind === 'scene' ? null : S.xf ? { ...S.xf, r: 0 } : null;   // 배경 여행은 큰 사진에서 다시 맞춘다
    S.shots[i] = { frame: v.videoWidth ? fr : null, xf, xf0: xf && { ...xf }, cut: null, card: null, thumb: '' };
    await renderShot(i);
  }
  // 컷 한 장을 원본 크기로 다시 그린다 (배경 지우기 · 편집 반영)
  async function renderShot(i) {
    const sh = S.shots[i], scene = S.C.kind === 'scene';
    if (scene && sh.frame && !sh.cut) {   // 온몸 오리기 (사람 찾기가 안 되면 사진 전체를 스티커로)
      const seg = segOf();
      if (seg.state !== 'ready') { app.toast(tx('sceneWait')); try { await seg.load(); } catch {} }
      sh.cut = cutPerson(sh.frame);
      if (!sh.xf) {
        const box = sh.cut ? personBox(segOf().mask(sh.frame), sh.frame.width, sh.frame.height) : null;
        sh.xf = sceneXf(box, sh.frame.width, sh.frame.height, app.mirror(), S.C.poses[i].floor); sh.xf0 = { ...sh.xf };
      }
    } else if (S.bg && sh.frame && !sh.cut) sh.cut = cutPerson(sh.frame);
    if (!sh.card) { sh.card = document.createElement('canvas'); sh.card.width = W; sh.card.height = H; }
    await drawCard(sh.card.getContext('2d'), S.C, i, (S.bg || scene) && sh.cut ? sh.cut : sh.frame, sh.xf, 1);
    const th = document.createElement('canvas'); th.width = 160; th.height = 240; th.getContext('2d').drawImage(sh.card, 0, 0, 160, 240);
    sh.thumb = th.toDataURL('image/jpeg', 0.8);
  }
  const segOf = () => window.__posepopFakeSeg || app.seg;   // 테스트에서는 가짜 사람 찾기
  // 사람만 남긴 사진 (배경은 투명 → 그릴 때 의상 안쪽 색이 보인다)
  function cutPerson(frame) {
    const seg = segOf();
    if (!seg || seg.state !== 'ready') return null;
    let mask; try { mask = seg.mask(frame); } catch (e) { console.warn('segment', e); return null; }
    const c = document.createElement('canvas'); c.width = frame.width; c.height = frame.height;
    const x = c.getContext('2d'); x.drawImage(frame, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(mask, 0, 0, c.width, c.height);
    return c;
  }

  // ---------- 4×6 완성 ----------
  let sheet = null;   // 저장할 4×6 사진 (export.js)
  function composeSheet(withDeco = true) {
    const C = S.C, o = document.createElement('canvas'); o.width = SHEET.W; o.height = SHEET.H;
    const x = o.getContext('2d');
    x.fillStyle = C.sheetBg; x.fillRect(0, 0, SHEET.W, SHEET.H);
    S.shots.forEach((s, i) => {
      const cx = 26 + (i % 2) * 588, cy = 26 + Math.floor(i / 2) * 868;
      x.save(); x.beginPath(); x.roundRect(cx, cy, 560, 840, 30); x.clip(); x.drawImage(s.card, cx, cy, 560, 840); x.restore();
      x.lineWidth = 6; x.strokeStyle = '#fff'; x.beginPath(); x.roundRect(cx, cy, 560, 840, 30); x.stroke();
    });
    const d = new Date();
    x.fillStyle = C.foot; x.font = `800 40px ${FONT}`; x.textAlign = 'center';
    x.fillText(`${C.title} · PosePop · ${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`, 600, 1776);
    if (withDeco && S.deco.length) app.deco.render(x, S.deco);
    return o;
  }
  async function finish() {
    if (S.deco.length) await app.deco.prepare(S.deco);
    const o = composeSheet();
    renderEditRow();
    const photo = await app.exporter.make(o, { title: S.C.title, suffix: S.C.id });   // 꾸미거나 고칠 때마다 새 사진 (다시 저장해야 함)
    if (sheet) sheet.release();
    sheet = photo; sheet.for = S.shots;
    $('#csSheet').src = sheet.url;
    $('#csLive').hidden = true; $('#csDone').hidden = false;
    window.scrollTo(0, 0);
  }
  // 4×6 위의 컷을 누르면: [다시 찍기] [얼굴 위치 고치기] (네컷 결과 화면과 같은 방식)
  function renderEditRow() {
    const box = $('#csHits'); box.innerHTML = '';
    const tip = $('#csTip'); tip.textContent = tx('tapCut');
    S.shots.forEach((sh, i) => {
      const x = 26 + (i % 2) * 588, y = 26 + Math.floor(i / 2) * 868;   // composeSheet 와 같은 자리
      const hit = document.createElement('div'); hit.className = 'cut-hit';
      Object.assign(hit.style, { left: x / 12 + '%', top: y / 18 + '%', width: 560 / 12 + '%', height: 840 / 18 + '%' });
      const menu = document.createElement('div'); menu.className = 'cut-menu';
      for (const [icon, label, go] of [[app.icons.retake, tx('retake'), () => retake(i)], [app.icons.adjust, tx(S.C.kind === 'scene' ? 'fixPerson' : 'fixFace'), () => openEdit(i)]]) {
        const b = document.createElement('button'); b.type = 'button'; b.innerHTML = icon;
        b.setAttribute('aria-label', label); b.title = label;
        b.onclick = (e) => { e.stopPropagation(); go(); };
        menu.append(b);
      }
      hit.append(menu);
      hit.onclick = (e) => {
        e.stopPropagation(); tip.hidden = true;
        const was = hit.classList.contains('on');
        box.querySelectorAll('.cut-hit').forEach((h) => h.classList.remove('on'));
        if (!was) hit.classList.add('on');
      };
      box.append(hit);
    });
    const scene = S.C.kind === 'scene';   // 배경 여행: 같은 스위치로 '스티커 테두리' 켜고 끄기
    $('#csBgLabel').textContent = tx(scene ? 'sticker' : 'bg');
    $('#csBg').checked = scene ? S.sticker : S.bg;
  }
  // 한 컷만 다시 찍기: 촬영 화면으로 가서 그 컷만 찍고 4×6으로 돌아온다 (뒤로 가면 그대로 돌아옴)
  function retake(i) {
    S.i = i; S.retake = true; S.xf = null;
    $('#csDone').hidden = true; $('#csLive').hidden = false;
    renderSlots(); setMission(); setButtons();
    requestAnimationFrame(fitLive);
    app.nav.overlay({
      close: () => { if (S.busy) return false; S.retake = false; S.i = 4; finish(); return true; },
      swipe: () => !S.busy, el: $('#csLive'),
    });
  }
  async function setBg(on) {
    const seg = segOf();
    if (on && seg.state !== 'ready') {
      app.toast(tx('bgWork'));
      try { await seg.load(); } catch {}
      if (seg.state !== 'ready') { app.toast(tx('bgFail')); $('#csBg').checked = false; return; }
    }
    S.bg = on; app.store.set('csBg', on);
    for (let i = 0; i < 4; i++) await renderShot(i);
    await finish();
  }

  // ---------- 컷 편집 (얼굴 옮기기 · 크기 · 기울기) ----------
  const E = { i: -1 };
  const ec = $('#csEditCanvas'), ex = ec.getContext('2d'), ESC = ec.width / W;
  function openEdit(i) {
    if (!S.shots[i] || !S.shots[i].xf) return;
    E.i = i; $('#csDone').hidden = true; $('#csEdit').hidden = false;
    app.nav.overlay({ close: closeEdit, swipe: true, el: $('#csEdit') });   // 뒤로 가기 · 밀기 · 완료 = 편집 닫기
    $('#csEditTitle').textContent = tx(S.C.kind === 'scene' ? 'editTitleScene' : 'editTitle');
    for (const b of document.querySelectorAll('#csEdit [data-cs]')) b.textContent = tx(b.dataset.cs);
    drawEdit();
  }
  function drawEdit() {
    const sh = S.shots[E.i], C = S.C, P = C.poses[E.i];
    const mk = maskOf(C, E.i), cos = done[P.img], mask = mk && done[mk];
    if (!cos || (mk && !mask)) return;
    paint(ex, C, E.i, (S.bg || C.kind === 'scene') && sh.cut ? sh.cut : sh.frame, sh.xf, ESC, cos, mask);
  }
  function zoomBy(k) {   // 얼굴 자리 가운데를 기준으로 키우고 줄이기
    const xf = S.shots[E.i].xf, h = holeOf(S.C, E.i), hx = h.x + h.w / 2, hy = h.y + h.h / 2;
    xf.x = hx + (xf.x - hx) * k; xf.y = hy + (xf.y - hy) * k; xf.s *= k; drawEdit();
  }
  const EDIT = {
    smaller: () => zoomBy(1 / 1.06), bigger: () => zoomBy(1.06),
    rotL: () => { S.shots[E.i].xf.r -= 4; drawEdit(); }, rotR: () => { S.shots[E.i].xf.r += 4; drawEdit(); },
    reset: () => { const sh = S.shots[E.i]; sh.xf = { ...sh.xf0 }; drawEdit(); },
    done: () => app.nav.back(),
  };
  for (const b of document.querySelectorAll('#csEdit [data-cs]')) b.onclick = () => EDIT[b.dataset.cs]();
  async function closeEdit() { if (E.i < 0) return; const i = E.i; E.i = -1; await renderShot(i); $('#csEdit').hidden = true; await finish(); }
  // 끌기 = 옮기기 · 두 손가락 = 손가락 가운데를 기준으로 키우기 (gesture.js). 좌표는 카드 픽셀
  let eb = null;
  window.PosePopGesture(ec, {
    map: (e) => { const r = ec.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; },
    down: () => E.i >= 0,
    begin: () => { const xf = S.shots[E.i].xf; eb = { x: xf.x, y: xf.y, s: xf.s }; },
    move: ({ k, c, c0 }) => {
      const xf = S.shots[E.i].xf;
      xf.s = eb.s * k; xf.x = c[0] + (eb.x - c0[0]) * k; xf.y = c[1] + (eb.y - c0[1]) * k;
      drawEdit();
    },
    wheel: (k) => { if (E.i >= 0) zoomBy(k); },
  });
  $('#csBg').onchange = async (e) => {
    if (S.C.kind !== 'scene') return setBg(e.target.checked);
    S.sticker = e.target.checked; app.store.set('tripSticker', S.sticker);
    for (let i = 0; i < 4; i++) await renderShot(i);
    await finish();
  };

  const save = async () => { if (await app.exporter.save(sheet) && app.stat) app.stat('char_save', S.C.id); };

  $('#csShoot').onclick = shoot;
  $('#csBack').onclick = () => app.nav.back();
  $('#csFlip').onclick = () => { if (!S.busy) app.flipCam(); };   // 카메라 앞/뒤 (찍는 중에는 그대로)
  // 한 화면에 다 들어가게: 캐릭터 그림 크기를 남은 높이에 맞춘다 (촬영 버튼이 늘 보이게)
  function fitLive() {
    if ($('#csLive').hidden || app.screen() !== 'costume') return;
    const stage = $('#csLive .cs-stage'), top = stage.getBoundingClientRect().top;
    const rest = $('#csMission').offsetHeight + $('#csLive .cs-bottom').offsetHeight + 28;
    const h = Math.max(220, window.innerHeight - top - rest);
    live.style.width = Math.min(stage.clientWidth, h * 2 / 3) + 'px';
  }
  window.addEventListener('resize', fitLive);
  $('#csHome').onclick = () => app.nav.back();
  $('#csAgain').onclick = () => open(S.C.id);
  $('#csSave').onclick = save;
  $('#csDeco').onclick = () => app.deco.open(composeSheet(false), S.deco, (items) => { S.deco = items; finish(); });
  $('#csZoom').onclick = (e) => { e.stopPropagation(); if (sheet && app.zoom) app.zoom(sheet.url); };
  document.addEventListener('click', () => document.querySelectorAll('#csHits .cut-hit.on').forEach((h) => h.classList.remove('on')));

  return {
    list: LIST,
    name: (C) => C.name[app.lang()],
    sub: () => tx('poses'),
    drawThumb, open, leave,
    busy: () => S.busy,
    unsaved: () => S.shots.some(Boolean) && !(sheet && sheet.for === S.shots && sheet.saved),   // 찍은 사진이 있는데 아직 저장 안 함
    done: () => S.shots.every(Boolean),   // 4컷 다 찍음
    save: () => save(),
    stop: () => { S.busy = false; S.count = null; },
    refreshText: () => { if (S.C) { setMission(); setButtons(); renderSlots(); } },
    _state: S,
  };
};
