/* 포즈팝 (PosePop) — 소품 보고 포즈 잡는 네컷 */
(() => {
  'use strict';
  const APP_VERSION = '2.26.0';
  const { PROPS, THEMES, FRAME_COLORS, FONT, INK } = window.PosePopArt;
  const FRAMES = window.PosePopFrames || {};
  const CFG = window.POSEPOP_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  const CUT_W = 1080, CUT_H = 810;          // 컷 1장 (4:3)
  const PREV_W = 720, PREV_H = 540;         // 미리보기
  // 1200×3600 = 2×6인치 (600dpi). 위 여백 165(=7mm), 양옆 104, 컷 992×744(4:3), 컷 간격 30, 아래 글씨 369(=15.6mm)
  const STRIP = { W: 1200, H: 3600, pad: 104, top: 165, gap: 30 };
  // 소리 감지: 주변 소음(기준)보다 몇 dB 더 커져야 찍을지. 6dB ≈ 소리 크기 2배
  //   민감 +8dB (말소리 정도) / 보통 +16dB (크게 말하기) / 둔하게 +26dB (소리 지르기)
  const SOUND_MARGIN = { high: 8, mid: 16, low: 26 };
  const METER_MAX = 34;          // 막대 끝 = 기준보다 34dB 큰 소리
  const SOUND_HOLD = 3;          // 약 0.1초 이상 이어져야 (딸깍 소리에 안 찍히게)
  const ARM_DELAY = 1200;                   // 소품이 나온 뒤 이 시간(ms)이 지나야 소리 감지
  const ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];

  // ---------- 저장된 설정 ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('posepop.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('posepop.' + k, JSON.stringify(v)); } catch { /* 저장 불가 환경 */ } },
  };
  let lang = store.get('lang', (navigator.language || 'ko').toLowerCase().startsWith('ko') ? 'ko' : 'en');
  let timerSec = store.get('timer', 5);
  let soundMode = store.get('sound', 'mid');
  let facing = store.get('facing', 'user');
  let faceMode = store.get('face', 'on');
  let frameColor = store.get('frameColor', 'white');
  const frameBgs = store.get('frameBgs', {});   // 꾸밈 프레임별로 고른 바탕색

  // ---------- 문구 ----------
  const TEXT = {
    ko: {
      appSub: '소품 보고 포즈 잡는 네컷', bgLabel: '배경', bgKeep: '그대로', bgRemove: '지우기', bgWorking: '배경 지우는 중…', bgFail: '배경 지우기를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.', filter: '필터', fNone: '원본', fSoft: '뽀샤시', fMono: '흑백', fFilm: '필름', caption: '문구', frameColor: '프레임 색', pickTheme: '테마를 골라주세요', tabProps: '소품 테마', tabFrames: '꾸밈 프레임', props4: '컷마다 새 소품 4종',
      start: '촬영 시작', stop: '멈추기', retakeN: (n) => `${n}컷 다시 찍기`,
      camera: '카메라', front: '앞', rear: '뒤', faceFollow: '얼굴 따라가기', on: '켜기', faceLoading: '얼굴 인식 준비 중…', faceCount: (n) => `얼굴 ${n}명`, faceFail: '얼굴 인식을 불러오지 못했어요. 소품은 정해진 자리에 나와요.', timer: '타이머', sec: (s) => `${s}초`, kimchi: '소리 감지',
      off: '끄기', low: '둔하게', mid: '보통', high: '민감',
      remote: '원격제어', back: '테마 바꾸기', settings: '설정',
      hintIdle: '시작하면 컷마다 새 소품이 나와요', hintPlain: '시작하면 4컷을 연달아 찍어요', hintRetake: (n) => `${n}컷만 다시 찍어요`,
      kimchiShout: '찰칵!', cutLabel: (i) => `${i} / 4`,
      camError: '카메라를 켤 수 없어요. 설정 > Safari > 카메라에서 허용해 주세요.',
      micDenied: '마이크 권한이 없어 소리 감지는 꺼져요. 카운트다운으로 찍어요.',
      save: '저장 및 공유', tapToEdit: '사진을 클릭하여\n수정하기', saveHint: '공유 메뉴가 뜨면 ‘이미지 저장’을 누르세요. 위 사진을 길게 눌러도 저장돼요.',
      share: '공유하기', combineBtn: '다른 네컷과 합쳐서 4×6 만들기', combineHome: '4×6 인화 만들기 · 네컷 두 장 합치기', combineTitle: '4×6 인화 만들기', combineHow: '아래 종이의 왼쪽·오른쪽 칸을 눌러 사진 앱에 저장한 네컷을 골라주세요.', pickLeft: '왼쪽 고르기', pickRight: '오른쪽 고르기', combineSave: '4×6 인화용 저장', combineNeed: '두 장을 모두 골라주세요', combineHint: '인화 후 가운데 표시를 따라 자르면 2×6 두 장이 돼요.', print: '4×6 인화용 만들기 (같은 네컷 2장)', printHint: '4×6 인화지에 2장이 나란히 들어가요. 인화 후 가운데를 자르면 2×6 네컷 두 장이 돼요.', paperW: '4인치 · 10.2cm', paperH: '6인치 · 15.2cm', cropHint: '빨간 점선 바깥(약 1.5mm)은 인화소에서 잘릴 수 있어요.', again: '처음으로', retake: '다시 찍기', adjust: '소품 조정', cut: (n) => `${n}컷`,
      editTitle: '소품을 끌어서 옮기고, 두 손가락으로 크기와 각도를 바꿔요',
      smaller: '작게', bigger: '크게', rotL: '왼쪽 회전', rotR: '오른쪽 회전', reset: '원래대로', done: '완료',
      remoteTitle: '리모컨 촬영', connect: '📲 다른 전화기 연결', connectTitle: '다른 전화기 연결', connectAsk: '어떻게 찍을까요?', remoteCardDesc: '이 폰은 세워두고, 다른 전화기로 화면을 보며 찰칵', sameSpot: '같은 자리에서', duoCardDesc: '멀리 있는 친구와 한 네컷에 나란히, 목소리로 대화하며', farAway: '멀리 있어도', rStep1: '<b>이 폰</b>은 다 같이 보이게 세워두세요', rStep2: '<b>다른 전화기</b> 카메라로 아래 QR을 찍으세요', rStep3: '다른 전화기 화면을 보며 포즈 잡고 촬영 버튼을 누르세요', remoteLinkedBtn: '📲 리모컨 연결됨', qrNearby: '옆에 있으면 QR로', remoteCode: '방 코드', duoOpen: '멀리 있는 친구와 같이 찍기', duoTitle: '멀리서 같이 찍기', duoHow: '친구에게 링크를 보내면, 친구가 열자마자 한 화면에 나란히 나와요. 목소리로 대화도 돼요.', duoShare: '💬 친구에게 링크 보내기', duoEnd: '같이 찍기 끝내기', duoWaiting: '친구를 기다리는 중…', duoConnecting: '친구와 연결하는 중…', duoLinked: '● 친구와 연결됨', duoMe: '나', duoFriend: '친구', duoLost: '친구와 연결이 끊겼어요', duoJoined: '친구가 들어왔어요!', duoNoServer: '중계 서버 주소가 없어서 같이 찍기를 쓸 수 없어요.', duoShareText: '포즈팝에서 같이 네컷 찍자!', hostPicks: '테마는 방장이 골라요', hostLeads: '같이 찍는 동안은 방장이 진행해요', duoLeave: '같이 찍기 끝내기', duoLeaveAsk: '같이 찍기를 끝낼까요?', duoLeft: '친구가 같이 찍기에서 나갔어요', duoEnded: '같이 찍기가 끝났어요. 이제 마음대로 쓸 수 있어요.', duoSavePrompt: '방장이 네컷을 저장했어요. 내 폰에도 저장할까요?', duoActive: '👯 같이 찍기 중', duoResend: '링크 다시 보내기', duoNotYet: '친구가 아직 안 들어왔어요', duoNotYetBody: '혼자 찍으면 같이 찍기가 꺼져요.', duoSoloShoot: '혼자 찍기', duoSolo: '친구가 나가서 혼자 찍기로 돌아왔어요', duoAutoEnd: '친구가 없어서 같이 찍기를 끝냈어요', duoSaveNow: '저장하기', later: '나중에', guestSavedOk: '친구 저장 완료 ✓', guestNotSaved: '친구가 아직 네컷을 저장하지 않았어요', guestNotSavedBody: '넘어가면 친구 폰의 네컷이 사라져요.', waitFriend: '기다리기', goAnyway: '그래도 넘어가기', micOn: '마이크 켜짐', micOff: '마이크 꺼짐', micDenied2: '마이크를 쓸 수 없어서 영상만 연결해요', themeChangedLater: (n) => `방장이 '${n}' 테마로 바꿨어요. 저장하고 촬영 화면으로 가면 바뀌어요.`,
      remoteHow: '다른 폰 카메라로 QR코드를 찍으세요. 두 폰 모두 같은 와이파이에 연결해 주세요.',
      remoteWaiting: '● 리모컨 전화기를 기다리는 중…', remoteConnected: (n) => `${n}대 연결됨`,
      remoteReconnect: '중계 서버에 다시 연결하는 중…',
      remoteNeedSetup: '아직 중계 서버 주소가 없어요. config.js에 Cloudflare 주소를 넣어주세요 (README 참고).',
      kakaoShare: '카톡으로 알리기', appQR: 'QR코드', appQRTitle: '포즈팝 QR코드', appQRHow: '다른 사람 폰 카메라로 찍으면 포즈팝이 열려요.', shareText: '소품 보고 포즈 잡는 네컷 앱, 포즈팝! 같이 찍어요 📸', linkCopied: '링크를 복사했어요. 카톡에 붙여넣어 주세요.',
      close: '닫기', leaveConfirm: '찍은 사진이 사라져요. 테마 화면으로 갈까요?', leaveTitle: '찍은 사진이 사라져요', leaveBody: '테마 화면으로 가면 지금까지 찍은 컷이 지워져요.', leaveStay: '계속 찍기', leaveGo: '나가기', unsavedTitle: '아직 저장하지 않았어요', unsavedBody: '나가면 이 네컷이 사라져요.', unsavedSave: '저장 및 공유', unsavedGo: '그냥 나가기',
      saved: '저장 메뉴를 열었어요', downloaded: '이미지를 내려받았어요', shareFail: '공유할 수 없는 환경이에요. 사진을 길게 눌러 저장해 주세요.',
    },
    en: {
      appSub: 'Pose with the props, four cuts', bgLabel: 'Background', bgKeep: 'Keep', bgRemove: 'Remove', bgWorking: 'Removing background…', bgFail: 'Could not load background removal. Check your connection.', filter: 'Filter', fNone: 'Original', fSoft: 'Soft', fMono: 'B&W', fFilm: 'Film', caption: 'Text', frameColor: 'Frame color', pickTheme: 'Pick a theme', tabProps: 'Props', tabFrames: 'Frames', props4: '4 new props, one per cut',
      start: 'Start', stop: 'Stop', retakeN: (n) => `Retake cut ${n}`,
      camera: 'Camera', front: 'Front', rear: 'Back', faceFollow: 'Face tracking', on: 'On', faceLoading: 'Loading face tracking…', faceCount: (n) => `${n} face${n > 1 ? 's' : ''}`, faceFail: "Couldn't load face tracking. Props will stay in place.", timer: 'Timer', sec: (s) => `${s}s`, kimchi: 'Sound trigger',
      off: 'Off', low: 'Low', mid: 'Mid', high: 'High',
      remote: 'Remote', back: 'Change theme', settings: 'Settings',
      hintIdle: 'A new prop pops up for every cut', hintPlain: 'Press start to take four shots in a row', hintRetake: (n) => `Retaking cut ${n}`,
      kimchiShout: 'Snap!', cutLabel: (i) => `${i} / 4`,
      camError: "Can't open the camera. Allow it in Settings > Safari > Camera.",
      micDenied: 'No microphone access, so the sound trigger is off. The countdown will take the photo.',
      save: 'Save & Share', tapToEdit: 'Tap a photo\nto edit', saveHint: 'In the share menu, tap “Save Image”. You can also long-press the photo above.',
      share: 'Share', combineBtn: 'Combine with another strip for 4×6', combineHome: 'Make a 4×6 print · combine two strips', combineTitle: 'Make a 4×6 print', combineHow: 'Tap the left or right half of the paper below to pick strips saved in Photos.', pickLeft: 'Pick left', pickRight: 'Pick right', combineSave: 'Save for 4×6 print', combineNeed: 'Pick both strips first', combineHint: 'After printing, cut along the middle marks for two 2×6 strips.', print: 'Make a 4×6 print (same strip ×2)', paperW: '4 in · 10.2 cm', paperH: '6 in · 15.2 cm', cropHint: 'The area outside the red dashed line (~1.5 mm) may be trimmed by the photo lab.', printHint: 'Two strips side by side on one 4×6 print. Cut down the middle for two 2×6 strips.', again: 'Start over', retake: 'Retake', adjust: 'Adjust props', cut: (n) => `Cut ${n}`,
      editTitle: 'Drag props to move them. Use two fingers to resize and rotate.',
      smaller: 'Smaller', bigger: 'Bigger', rotL: 'Rotate L', rotR: 'Rotate R', reset: 'Reset', done: 'Done',
      remoteTitle: 'Remote shooting', connect: '📲 Connect another phone', connectTitle: 'Connect another phone', connectAsk: 'How do you want to shoot?', remoteCardDesc: 'Stand this phone up and shoot while watching on another phone', sameSpot: 'Same place', duoCardDesc: 'Side by side with a faraway friend in one strip, talking by voice', farAway: 'Far away', rStep1: 'Stand <b>this phone</b> up so everyone is in view', rStep2: 'Scan the QR below with the <b>other phone</b>’s camera', rStep3: 'Pose while watching the other phone and tap the shutter', remoteLinkedBtn: '📲 Remote connected', qrNearby: 'Nearby? Use the QR', remoteCode: 'Room code', duoOpen: 'Shoot together with a faraway friend', duoTitle: 'Shoot together from afar', duoHow: 'Send your friend the link. As soon as they open it, you appear side by side. You can talk by voice too.', duoShare: '💬 Send link to friend', duoEnd: 'Stop shooting together', duoWaiting: 'Waiting for your friend…', duoConnecting: 'Connecting to your friend…', duoLinked: '● Connected with friend', duoMe: 'Me', duoFriend: 'Friend', duoLost: 'Lost connection with your friend', duoJoined: 'Your friend joined!', duoNoServer: 'Shooting together needs the relay server address.', duoShareText: 'Let’s take a four-cut photo together on PosePop!', hostPicks: 'The host picks the theme', hostLeads: 'The host leads while shooting together', duoLeave: 'Stop shooting together', duoLeaveAsk: 'Stop shooting together?', duoLeft: 'Your friend left', duoEnded: 'Shooting together ended. Everything is unlocked.', duoSavePrompt: 'The host saved the strip. Save it on your phone too?', duoActive: '👯 Shooting together', duoResend: 'Send link again', duoNotYet: 'Your friend hasn’t joined yet', duoNotYetBody: 'Shooting alone turns off shooting together.', duoSoloShoot: 'Shoot alone', duoSolo: 'Your friend left. Back to solo shooting.', duoAutoEnd: 'No friend joined, so shooting together ended', duoSaveNow: 'Save', later: 'Later', guestSavedOk: 'Friend saved ✓', guestNotSaved: 'Your friend hasn’t saved yet', guestNotSavedBody: 'If you move on, the strip on your friend’s phone will be lost.', waitFriend: 'Wait', goAnyway: 'Move on anyway', micOn: 'Mic on', micOff: 'Mic off', micDenied2: 'Mic unavailable, video only', themeChangedLater: (n) => `The host switched to '${n}'. It will change when you go back to the camera.`,
      remoteHow: 'Scan the QR code with the other phone. Both phones should be on the same Wi-Fi.',
      remoteWaiting: '● Waiting for the remote phone…', remoteConnected: (n) => `${n} connected`,
      remoteReconnect: 'Reconnecting to the relay server…',
      remoteNeedSetup: 'The relay server address is not set yet. Put your Cloudflare address in config.js (see README).',
      kakaoShare: 'Share on KakaoTalk', appQR: 'QR code', appQRTitle: 'PosePop QR code', appQRHow: 'Scan with another phone’s camera to open PosePop.', shareText: 'PosePop — a four-cut photo app where you pose with props! 📸', linkCopied: 'Link copied. Paste it in your chat.',
      close: 'Close', leaveConfirm: 'Your photos will be discarded. Go back to themes?', leaveTitle: 'Your photos will be lost', leaveBody: 'Going back to themes clears the cuts you took.', leaveStay: 'Keep shooting', leaveGo: 'Leave', unsavedTitle: "You haven't saved yet", unsavedBody: 'This strip will be lost if you leave.', unsavedSave: 'Save & Share', unsavedGo: 'Leave anyway',
      saved: 'Save menu opened', downloaded: 'Image downloaded', shareFail: "Sharing isn't available here. Long-press the photo to save it.",
    },
  };
  const t = (k, ...a) => { const v = TEXT[lang][k]; return typeof v === 'function' ? v(...a) : v; };

  // ---------- 상태 ----------
  let theme = THEMES[0];
  let screen = 'home';
  let stream = null;
  let shots = [null, null, null, null];     // { photo: canvas, props: [...] }
  let sessionDate = new Date();
  let photoFilter = store.get('filter', 'none');
  let bgMode = store.get('bg', 'keep');            // 배경 지우기: keep | remove   // 완성 네컷 사진 필터
  let customTitle = '';                             // 네컷 아래 글귀를 내 문구로 (비우면 테마 글귀)
  const titleOf = (th) => (customTitle.trim() || (th.title ? th.title[lang] : ''));
  let shooting = false, abortShoot = false;
  let pendingIndices = [0, 1, 2, 3];        // 다음 '시작'에 찍을 컷
  let curCut = 0;
  const overlay = { count: null, shout: 0, flash: 0 };
  let level = 0, ambientDb = -60, audioCtx = null, analyser = null, audioBuf = null, micOK = false;
  let wakeLock = null, camIdleTimer = null;
  let stripCanvas = null, stripFile = null, stripURL = null, stripSaved = false;

  const video = $('#video');
  const preview = $('#preview'), pctx = preview.getContext('2d');

  // ---------- 소품 이미지 ----------
  const imgCache = new Map();
  function propImg(name) {
    const key = name + '|' + lang;
    let img = imgCache.get(key);
    if (!img) {
      img = new Image();
      img.decoding = 'async';
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(PROPS[name].svg(lang));
      imgCache.set(key, img);
    }
    return img;
  }
  // 꾸밈 프레임의 손글씨 글꼴: 캔버스에 쓰기 전에 필요한 글자를 미리 받아둔다
  const fontWait = {};
  function loadHandFont(th) {
    if (!th.frame || !document.fonts) return null;
    const txt = th.title.ko + th.title.en + '찰칵!귀여워최고야사랑해SnapsoCuteBestLoveya0123456789.,·ISO';
    if (!fontWait[th.id]) fontWait[th.id] = Promise.race([document.fonts.load('60px "Nanum Pen Script"', txt), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
    return fontWait[th.id];
  }
  function preloadTheme(th) {
    const handFont = loadHandFont(th);
    const names = new Set(th.cuts.flat().concat(th.pool ? th.pool.flatMap((o) => o.cut) : []).map((p) => p.p).concat(th.icon ? [th.icon] : [], th.decor || []));
    // 같은 그림(반짝이 등)을 여러 테마가 함께 기다려도 모두 깨어나도록 addEventListener 사용
    return Promise.all([...names].map((n) => {
      const im = propImg(n);
      if (im.complete) return null;
      return new Promise((r) => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); });
    }).concat(handFont ? [handFont] : [], [charReady]));
  }
  const clone = (o) => JSON.parse(JSON.stringify(o));
  // 컷 메뉴 아이콘 (선 아이콘, 소품 조정은 Lucide 'wand-sparkles' ISC 라이선스)
  const svgIcon = (d) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON_RETAKE = svgIcon('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><path d="M15.2 15.5a3.4 3.4 0 1 1-.5-4.2"/><path d="M15 9.6v1.9h-1.9"/>');
  // 소품 조정 도구 아이콘 (Lucide, ISC 라이선스)
  const EDIT_ICONS = {
    smaller: svgIcon('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M8 11h6"/>'),
    bigger: svgIcon('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M8 11h6"/><path d="M11 8v6"/>'),
    rotL: svgIcon('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'),
    rotR: svgIcon('<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>'),
    reset: svgIcon('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/>'),
    done: svgIcon('<path d="M20 6 9 17l-5-5"/>'),
  };
  const ICON_ADJUST = svgIcon('<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>');
  function frameHex(th = theme) {
    if (th.frame) { const F = FRAMES[th.frame]; return F && F.bgs && F.bgs.includes(frameBgs[th.id]) ? frameBgs[th.id] : th.bg; }
    if (!th.plain) return th.bg;
    return (FRAME_COLORS.find((c) => c.id === frameColor) || FRAME_COLORS[0]).hex;
  }
  function isDark(hex) {
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return 0.299 * r + 0.587 * g + 0.114 * b < 110;
  }

  function drawProps(ctx, props, W, H, shadow = true) {
    for (const pr of props) {
      const def = PROPS[pr.p]; const img = propImg(pr.p);
      if (!img.complete || !img.naturalWidth) continue;
      const w = pr.w * W, h = w * def.h / def.w;
      ctx.save();
      ctx.translate(pr.x * W, pr.y * H);
      ctx.rotate((pr.r || 0) * Math.PI / 180);
      if (pr.flip) ctx.scale(-1, 1);
      if (shadow) { ctx.shadowColor = 'rgba(60,40,80,.28)'; ctx.shadowBlur = W * 0.012; ctx.shadowOffsetY = W * 0.006; }
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  }

  // 사진 없이 보여줄 주인공 (테마 카드·썸네일용): 소품 테마는 포피, 꾸밈 프레임 테마는 조이
  const CHAR_IMG = {};
  const charReady = Promise.all(Object.entries(window.PosePopArt.CHARS || {}).map(([k, s]) => new Promise((r) => {
    const im = new Image(); im.onload = r; im.onerror = r;
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); CHAR_IMG[k] = im;
  })));
  function drawDummy(ctx, W, H, bg, who = 'poppy') {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const im = CHAR_IMG[who];
    if (im && im.complete && im.naturalWidth) { ctx.drawImage(im, 0, 0, W, H); return; }
    ctx.fillStyle = '#c9b6f2'; ctx.beginPath(); ctx.ellipse(W * .5, H * 1.02, W * .3, H * .3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f6dccb'; ctx.beginPath(); ctx.ellipse(W * .5, H * .47, W * .13, H * .19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(W * .46, H * .45, W * .009, 0, 7); ctx.arc(W * .54, H * .45, W * .009, 0, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = W * .006; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(W * .5, H * .53, W * .03, .2, Math.PI - .2); ctx.stroke();
  }

  // ---------- 화면 전환 ----------
  function show(name) {
    screen = name;
    if (typeof sendRemoteState === 'function') sendRemoteState();
    if (typeof duoAfterShow === 'function') duoAfterShow(name);
    if (name === 'home') requestAnimationFrame(() => { fitFrameNames(); placeTrack(); fitHeight(); });
    for (const s of ['home', 'camera', 'result', 'edit', 'combine']) $('#' + s).hidden = s !== name;
    window.scrollTo(0, 0);
    // 원격 보기 중에는 카메라를 계속 켜둬서 다른 폰 화면이 끊기지 않게 한다
    // 카메라는 화면을 떠나도 1분 동안 켜둔다. 다시 들어올 때 아이폰이 권한을 또 묻지 않게.
    clearTimeout(camIdleTimer);
    if (name === 'camera' && duo.pendingTheme && !duo.applying) { const m = duo.pendingTheme; setTimeout(() => duoApplyTheme(m), 0); }
    if (name === 'camera') { startCamera(); requestWakeLock(); preloadSegmenter(); if (faceMode === 'on' && !theme.plain) loadFaceDetector(); }
    else if (!remote.active && !duo.on) { releaseWakeLock(); camIdleTimer = setTimeout(() => { if (screen !== 'camera' && !remote.active && !duo.on) stopCamera(); }, 60000); }
  }

  // ---------- 문구 적용 ----------
  function applyText() {
    document.documentElement.lang = lang;
    $$('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    $$('[data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
    $('#btnRemote').textContent = t('connect');
    $('#btnBack').textContent = t('back');
    $('#btnSave').textContent = t('save');
    $('#btnPrint').textContent = t('print');
    $('#btnCombineFromResult').textContent = t('combineBtn');
    $('#btnCombineHome').textContent = t('combineHome');
    $('#btnSettingsClose').textContent = t('close');
    $('#btnPickL').textContent = t('pickLeft');
    $('#btnPickR').textContent = t('pickRight');
    $('#btnCombineSave').textContent = t('combineSave');
    $('#btnEditDone').setAttribute('aria-label', t('done')); $('#btnEditDone').title = t('done');
    $('#btnRemoteClose').textContent = t('close');
    $('#btnConnectClose').textContent = t('close');
    ['rStep1', 'rStep2', 'rStep3'].forEach((k) => { $('#' + k).innerHTML = t(k); });
    $('#btnDuo') && ($('#btnDuo').textContent = t('duoOpen')); $('#btnDuoResend').textContent = t('duoResend'); $('#btnDuoLeave').textContent = t('duoLeave'); $('#btnDuoShare').textContent = t('duoShare'); $('#btnDuoEnd').textContent = t('duoEnd'); $('#btnDuoClose').textContent = t('close');
    renderSegs();
    $$('[data-edit]').forEach((b) => { b.setAttribute('aria-label', t(b.dataset.edit)); b.title = t(b.dataset.edit); });
    updateStartButton();
    renderThemes();
    renderColors();
    if (screen === 'result') buildResult();
    if (screen === 'combine') drawCombine();
    updateRemoteStatus();
  }

  // ---------- 1. 테마 ----------
  // 첫 화면 탭: 소품 테마 / 꾸밈 프레임 (마지막으로 본 탭 기억)
  let homeTab = store.get('homeTab', 'props');
  const tabOf = (th) => (th.frame || th.plain) ? 'frames' : 'props';
  function renderThemeTabs() {
    const box = $('#themeTabs'); box.innerHTML = '';
    const pill = document.createElement('span'); pill.className = 'tab-pill'; box.append(pill);   // 움직이는 물방울
    for (const [id, key] of [['props', 'tabProps'], ['frames', 'tabFrames']]) {
      const b = document.createElement('button'); b.type = 'button';
      if (id === homeTab) b.className = 'on';
      const n = document.createElement('span'); n.className = 'n'; n.textContent = THEMES.filter((th) => tabOf(th) === id).length;
      b.append(t(key) + ' ', n);
      b.onclick = () => { if (homeTab !== id) goTab(id); };
      box.append(b);
    }
  }
  // 꾸밈 프레임 카드 이름 + (제목)을 한 줄에 맞추기: 가장 긴 카드에 맞춰 모든 카드 글자를 똑같이 줄인다
  function fitFrameNames() { fitNames('props'); fitNames('frames'); }
  function fitNames(tab) {   // 탭마다 따로: 그 탭에서 가장 긴 카드에 맞춰 같은 크기로
    const names = $$(`#themesTrack > .themes[data-tab="${tab}"] .theme-card .name`);
    if (!names.length || !names[0].clientWidth) return;
    names.forEach((n) => { n.style.fontSize = ''; });
    names[0].closest('.themes').classList.remove('two-line');
    const base = parseFloat(getComputedStyle(names[0]).fontSize);
    let scale = 1;
    names.forEach((n) => { if (n.scrollWidth > n.clientWidth) scale = Math.min(scale, n.clientWidth / n.scrollWidth); });
    const px = Math.floor(base * scale * 10) / 10, pane = names[0].closest('.themes');
    // 너무 작아지면(영어처럼 글귀가 긴 경우) 줄이지 않고 글귀를 이름 아래 둘째 줄로
    pane.classList.toggle('two-line', px < 11.5);
    if (scale < 1 && px >= 11.5) names.forEach((n) => { n.style.fontSize = px + 'px'; });
  }
  function renderThemes() {
    renderThemeTabs();
    requestAnimationFrame(() => { fitFrameNames(); if (typeof placeTrack === 'function') placeTrack(); fitHeight(); });
    for (const pane of $$('#themesTrack > .themes')) pane.innerHTML = '';
    for (const th of THEMES) {
      const box = $(`#themesTrack > .themes[data-tab="${tabOf(th)}"]`);
      const card = document.createElement('button');
      card.type = 'button'; card.className = 'theme-card';
      const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300;
      const name = document.createElement('div'); name.className = 'name'; name.textContent = th.name[lang];
      if (th.title) {   // 네컷 아래에 들어가는 글귀도 함께 보여주기
        const sub = document.createElement('span'); sub.className = 'sub'; sub.textContent = `(${th.title[lang]})`;
        name.append(' ', sub);
      }
      const icons = document.createElement('div'); icons.className = 'icons';
      if (th.frame) {
        FRAMES[th.frame].bgs.forEach((hex) => { const d = document.createElement('span'); d.className = 'dot'; d.style.background = hex; icons.append(d); });
      } else if (th.plain) {
        FRAME_COLORS.forEach((c) => { const d = document.createElement('span'); d.className = 'dot'; d.style.background = c.hex; icons.append(d); });
      } else {
        th.cuts.forEach((c) => { const im = document.createElement('img'); im.alt = ''; im.src = propImg(c[0].p).src; icons.append(im); });
        if (th.pool && th.pool.length > th.cuts.length) {   // 랜덤으로 더 나오는 소품 수
          const more = document.createElement('span'); more.className = 'more'; more.textContent = '+' + (th.pool.length - th.cuts.length);
          icons.classList.add('has-more'); icons.append(more);
        }
      }
      card.append(cv, name, icons);
      card.onclick = () => chooseTheme(th);
      box.append(card);
      preloadTheme(th).then(() => {
        const c = cv.getContext('2d');
        if (th.frame) {   // 꾸밈 프레임: 첫 컷 부분을 잘라서 보여주기
          const strip = composeStrip(th, dummyShots(), new Date());
          c.drawImage(strip, 0, 40, 1200, 900, 0, 0, 400, 300);
        } else if (th.plain) {   // 프레임만: 색 테두리 안에 사진 자리
          c.fillStyle = frameHex(th); c.fillRect(0, 0, 400, 300);
          c.save(); roundRect(c, 28, 28, 344, 244, 14); c.clip(); c.translate(28, 28); c.scale(344 / 400, 244 / 300); drawDummy(c, 400, 300, '#efe6f3', 'joy'); c.restore();
          c.strokeStyle = 'rgba(74,63,85,.15)'; c.lineWidth = 2; c.strokeRect(1, 1, 398, 298);
        } else { drawDummy(c, 400, 300, th.bg); drawProps(c, th.cuts[0], 400, 300); }
      });
    }
  }
  // 소품 묶음(pool)이 있는 테마는 촬영할 때마다 4개를 무작위로 고른다. 머리 위 소품은 최대 2개.
  function pickCuts(th) {
    const bag = th.pool.slice();
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    const out = []; let heads = 0;
    for (const o of bag) {
      if (out.length === 4) break;
      if (o.slot === 'head' && heads >= 2) continue;
      if (o.slot === 'head') heads++;
      out.push(o.cut);
    }
    return out;
  }
  async function chooseTheme(th) {
    if (duo.on && !duo.host && !duo.applying) { toast(t('hostPicks')); return; }   // 같이 찍을 때 테마는 방장만
    if (duo.on && duo.host && duo.linked && duo.hasResult && !duo.guestSaved && !duo.gatePass) { duoGate(() => { duo.gatePass = true; chooseTheme(th).finally(() => { duo.gatePass = false; }); }); return; }
    if (duo.on && duo.host) duo.hasResult = false;
    theme = th.pool ? { ...th, cuts: pickCuts(th) } : th;
    shots = [null, null, null, null];
    pendingIndices = [0, 1, 2, 3];
    sessionDate = new Date(); customTitle = '';
    scatterDecor();
    await preloadTheme(th);
    renderSlots();
    renderColors();
    renderSegs();
    updateStartButton();
    if (!duo.applying) duoSend({ t: 'theme', id: th.id, cuts: theme.cuts });
    if (duo.applying && history.state && history.state.s !== 'home') history.replaceState({ s: 'camera' }, '');   // 친구 폰: 방장이 바꾼 테마는 뒤로 가기 기록을 쌓지 않게
    else history.pushState({ s: 'camera' }, '');
    show('camera');
  }

  // 프레임 색 고르기 (프레임만 테마)
  function renderColors() {
    for (const box of $$('.colors')) {
      box.hidden = !theme.plain; box.innerHTML = '';
      if (box.hidden) continue;
      if (theme.frame && FRAMES[theme.frame]) {   // 꾸밈 프레임: 어울리는 바탕색 5가지
        const label = document.createElement('span'); label.textContent = t('frameColor'); box.append(label);
        const cur = frameHex();
        for (const hex of FRAMES[theme.frame].bgs) {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'swatch' + (hex === cur ? ' on' : '');
          b.style.background = hex; b.setAttribute('aria-label', hex);
          b.onclick = async () => {
            frameBgs[theme.id] = hex; store.set('frameBgs', frameBgs); renderColors(); renderSlots(); renderThemes();
            if (screen === 'result') await buildResult();
          };
          box.append(b);
        }
        continue;
      }
      const label = document.createElement('span'); label.textContent = t('frameColor'); box.append(label);
      for (const c of FRAME_COLORS) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'swatch' + (c.id === frameColor ? ' on' : '');
        b.style.background = c.hex; b.title = c.name[lang]; b.setAttribute('aria-label', c.name[lang]);
        b.onclick = async () => {
          frameColor = c.id; store.set('frameColor', frameColor); renderColors();
          if (screen === 'result') await buildResult();
        };
        box.append(b);
      }
    }
  }

  // ---------- 2. 카메라 ----------
  async function startCamera() {
    if (stream) {
      // 켜둔 카메라가 살아 있으면 다시 재생만, 멈췄거나 끊겼으면 새로 연결
      const tr = stream.getVideoTracks()[0];
      if (tr && tr.readyState === 'live' && !tr.muted) { video.play().catch(() => {}); return; }
      stopCamera();
    }
    const wantAudio = soundMode !== 'off';
    const vid = { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1440 } };
    micOK = false;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: vid, audio: wantAudio ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false } : false });
      micOK = wantAudio;
    } catch (e) {
      if (wantAudio) {
        try { stream = await navigator.mediaDevices.getUserMedia({ video: vid, audio: false }); toast(t('micDenied')); }
        catch (e2) { toast(t('camError')); console.error(e2); return; }
      } else { toast(t('camError')); console.error(e); return; }
    }
    if (screen !== 'camera' && !remote.active && !duo.on) { stopCamera(); return; }
    video.srcObject = stream;
    try { await video.play(); } catch { /* 자동재생은 muted라 대부분 통과 */ }
    setupAudio();
    duoSwapTrack();
  }
  function stopCamera() {
    if (stream) stream.getTracks().forEach((tr) => tr.stop());
    stream = null; video.srcObject = null; analyser = null; micOK = false;
  }

  function setupAudio() {
    analyser = null;
    if (!micOK || !stream || !stream.getAudioTracks().length) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const src = audioCtx.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
      analyser = audioCtx.createAnalyser(); analyser.fftSize = 1024;
      src.connect(analyser);
      audioBuf = new Float32Array(analyser.fftSize);
    } catch (e) { console.warn('audio', e); analyser = null; }
  }
  function readLevel() {
    if (!analyser) { level = 0; return; }
    analyser.getFloatTimeDomainData(audioBuf);
    let s = 0; for (let i = 0; i < audioBuf.length; i++) s += audioBuf[i] * audioBuf[i];
    const rms = Math.sqrt(s / audioBuf.length);
    const db = 20 * Math.log10(Math.max(rms, 1e-5));          // -100 ~ 0 dBFS
    // 주변 소음은 천천히 따라가고, 큰 소리는 기준에 섞지 않는다
    if (db < ambientDb + 6) ambientDb += (db - ambientDb) * 0.03;
    else ambientDb += 0.02;
    ambientDb = Math.max(-75, Math.min(-20, ambientDb));
    const over = Math.max(0, db - ambientDb);
    level = Math.max(over, level - 1.2);                       // 막대가 부드럽게 내려가도록
  }

  function coverRect(vw, vh, aspect) {
    let sw = vw, sh = vw / aspect;
    if (sh > vh) { sh = vh; sw = vh * aspect; }
    return [(vw - sw) / 2, (vh - sh) / 2, sw, sh];
  }
  function drawVideo(ctx, W, H) {
    if (!video.videoWidth) { ctx.fillStyle = '#2d2633'; ctx.fillRect(0, 0, W, H); return false; }
    const [sx, sy, sw, sh] = coverRect(video.videoWidth, video.videoHeight, W / H);
    ctx.save();
    if (facing === 'user') { ctx.translate(W, 0); ctx.scale(-1, 1); }   // 셀카는 거울처럼, 저장본도 똑같이
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, W, H);
    ctx.restore();
    return true;
  }
  // ---------- 장식 흩뿌리기: 컷마다 작은 장식을 가장자리 쪽 무작위 자리에 (얼굴 자리와 기존 소품은 피해서) ----------
  let decor = [[], [], [], []];
  function scatterDecor() {
    decor = [0, 1, 2, 3].map((i) => {
      const kinds = theme.decor || [];
      if (!kinds.length) return [];
      const placed = [], fixed = theme.cuts[i];
      const n = 3 + Math.floor(Math.random() * 3);   // 3~5개
      for (let tries = 0; placed.length < n && tries < 200; tries++) {
        const x = 0.05 + Math.random() * 0.9, y = 0.06 + Math.random() * 0.88;
        if (Math.abs(x - 0.5) < 0.27 && y > 0.12) continue;                         // 가운데(얼굴 자리)는 비우기
        const near = (p, gap) => Math.hypot((p.x - x), (p.y - y) * 0.75) < gap;
        if (fixed.some((p) => near(p, p.w * 0.6 + 0.06))) continue;                  // 원래 소품과 겹치지 않게
        if (placed.some((p) => near(p, 0.12))) continue;                              // 장식끼리 붙지 않게
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        const size = (0.05 + Math.random() * 0.04) * (kind === 'confetti' ? 1.6 : 1);   // 꽃가루는 조각이 작아서 조금 크게
        placed.push({ p: kind, x, y, w: size, r: Math.round(Math.random() * 60 - 30) });
      }
      return placed;
    });
  }
  function baseProps(i) { return theme.cuts[i].concat(decor[i] || []); }
  function propsFor(i) { return shots[i] ? shots[i].props : baseProps(i); }

  // ---------- 얼굴 따라가기 (MediaPipe Face Detector, 폰 안에서만 처리) ----------
  // 얼굴에 붙는 소품. 나머지(선물상자, 풍선, 말풍선 등)는 정해진 자리에 그대로 둔다.
  const FACE_PROPS = new Set(['santaHat', 'antlers', 'redNose', 'earmuffs', 'partyHat', 'crown', 'catEars', 'dogEars', 'dogNose',
    'bunnyEars', 'bearEars', 'mustache', 'bigGlasses', 'afro', 'halo', 'wing', 'santaBeard', 'elfHat', 'elfEars', 'scarf', 'heartBoppers', 'heartGlasses', 'kissLips']);
  // 테마 소품 위치를 정할 때 기준으로 삼은 얼굴 (카드 그림 속 얼굴): 얼굴 상자 가운데와 너비, 컷 비율 기준
  const REF_FACE = { x: 0.5, y: 0.5, w: 0.22 };
  const FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
  const FACE_LIBS = ['https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1', 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'];
  const face = { det: null, state: 'idle', list: [], lastSeen: 0, lastRun: 0 };
  async function loadFaceDetector() {
    if (face.state !== 'idle') return;
    face.state = 'loading';
    for (const base of FACE_LIBS) {
      try {
        const v = await import(base + '/vision_bundle.mjs');
        const files = await v.FilesetResolver.forVisionTasks(base + '/wasm');
        const opts = (delegate) => ({ baseOptions: { modelAssetPath: FACE_MODEL, delegate }, runningMode: 'VIDEO', minDetectionConfidence: 0.5 });
        try { face.det = await v.FaceDetector.createFromOptions(files, opts('GPU')); }
        catch { face.det = await v.FaceDetector.createFromOptions(files, opts('CPU')); }
        face.state = 'ready';
        return;
      } catch (e) { console.warn('face tracking', base, e); }
    }
    face.state = 'failed';
    if (screen === 'camera') toast(t('faceFail'));
  }
  function faceActive() { return faceMode === 'on' && !theme.plain && face.list.length > 0; }
  function updateFaces(now) {
    if (window.__posepopFakeFaces) { face.list = window.__posepopFakeFaces; return; }   // 테스트용
    if (faceMode !== 'on' || theme.plain || face.state !== 'ready' || !video.videoWidth) { face.list = []; return; }
    if (now - face.lastRun < 66) return;
    face.lastRun = now;
    let res;
    try { res = face.det.detectForVideo(video, now); } catch { return; }
    const vw = video.videoWidth, vh = video.videoHeight;
    const [sx, sy, sw, sh] = coverRect(vw, vh, CUT_W / CUT_H);
    const mirror = facing === 'user';
    const toCut = (px, py) => { let x = (px - sx) / sw; const y = (py - sy) / sh; if (mirror) x = 1 - x; return { x, y }; };
    const found = [];
    for (const d of (res && res.detections) || []) {
      const b = d.boundingBox; if (!b) continue;
      const c = toCut(b.originX + b.width / 2, b.originY + b.height / 2);
      if (c.x < -0.05 || c.x > 1.05 || c.y < -0.05 || c.y > 1.05) continue;
      let roll = 0;
      const k = d.keypoints;
      if (k && k.length >= 2) {   // 두 눈을 이은 선의 기울기 = 고개 기울기
        const e1 = toCut(k[0].x * vw, k[0].y * vh), e2 = toCut(k[1].x * vw, k[1].y * vh);
        const L = e1.x < e2.x ? e1 : e2, R = e1.x < e2.x ? e2 : e1;
        roll = Math.atan2((R.y - L.y) * CUT_H, (R.x - L.x) * CUT_W) * 180 / Math.PI;
        if (Math.abs(roll) > 40) roll = 0;
      }
      found.push({ x: c.x, y: c.y, w: b.width / sw, roll });
    }
    found.sort((p, q) => q.w - p.w); found.length = Math.min(found.length, 4);   // 큰 얼굴 4명까지
    found.sort((p, q) => p.x - q.x);
    if (found.length) {
      const same = face.list.length === found.length;
      face.list = found.map((f, i) => {   // 떨림을 줄이도록 부드럽게 따라가기
        const o = same ? face.list[i] : null; if (!o) return f;
        const s = 0.55;
        return { x: o.x + (f.x - o.x) * s, y: o.y + (f.y - o.y) * s, w: o.w + (f.w - o.w) * s, roll: o.roll + (f.roll - o.roll) * s };
      });
      face.lastSeen = now;
    } else if (now - face.lastSeen > 600) face.list = [];
  }
  // 얼굴마다 소품을 붙인 배치 (얼굴이 없으면 원래 자리)
  function livePropsFor(i) {
    if (!faceActive()) return propsFor(i);
    const ratio = CUT_H / CUT_W, out = [];
    for (const pr of baseProps(i)) {
      if (!FACE_PROPS.has(pr.p)) { out.push({ ...pr }); continue; }
      const ox = (pr.x - REF_FACE.x) / REF_FACE.w, oy = (pr.y - REF_FACE.y) * ratio / REF_FACE.w, sc = pr.w / REF_FACE.w;
      for (const f of face.list) {
        const a = f.roll * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
        const rx = ox * cos - oy * sin, ry = ox * sin + oy * cos;
        out.push({ ...pr, x: f.x + rx * f.w, y: f.y + ry * f.w / ratio, w: sc * f.w, r: (pr.r || 0) + f.roll });
      }
    }
    return out;
  }

  function outlinedText(ctx, s, x, y, size, fill) {
    ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = '#fff'; ctx.strokeText(s, x, y);
    ctx.fillStyle = fill; ctx.fillText(s, x, y);
  }

  function renderPreview() {
    const W = PREV_W, H = PREV_H, ctx = pctx;
    const idx = shooting ? curCut : pendingIndices[0];
    const two = duo.on;   // 친구를 초대한 순간부터 두 사람 화면 (친구 자리는 기다리는 동안 빈칸)
    const ok = two ? drawDuo(ctx, W, H, idx) : drawVideo(ctx, W, H);
    if (!two) drawProps(ctx, livePropsFor(idx), W, H);
    const rs = $('#btnDuoResend'); if (rs) rs.hidden = !(duo.on && duo.host && !duo.linked && screen === 'camera');
    if (theme.frame && FRAMES[theme.frame]) {   // 꾸밈 프레임: 사진이 들어갈 창 밖은 흐리게
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); FRAMES[theme.frame].shape(ctx, idx, 0, 0, W, H);
      ctx.fillStyle = frameHex(); ctx.globalAlpha = 0.62; ctx.fill('evenodd');
      ctx.globalAlpha = 1; ctx.beginPath(); FRAMES[theme.frame].shape(ctx, idx, 0, 0, W, H);
      ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke(); ctx.restore();
    }
    // 얼굴 따라가기 상태
    if (!duo.on && faceMode === 'on' && !theme.plain && (face.state === 'loading' || face.list.length)) {
      const label = face.state === 'loading' ? t('faceLoading') : t('faceCount', face.list.length);
      ctx.save(); ctx.font = `400 20px ${FONT}`; const lw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(255,255,255,.9)'; roundRect(ctx, W - lw - 46, 14, lw + 32, 40, 20); ctx.fill();
      ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, W - lw / 2 - 30, 35); ctx.restore();
    }
    // 컷 번호
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; roundRect(ctx, 14, 14, 92, 40, 20); ctx.fill();
    ctx.font = `400 22px ${FONT}`; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t('cutLabel', idx + 1), 60, 35);
    ctx.restore();
    if (shooting && overlay.count != null) outlinedText(ctx, String(overlay.count), W / 2, H / 2, 170, theme.accent);
    if (!shooting && ok && !duo.on) {
      const msg = pendingIndices.length === 1 ? t('hintRetake', pendingIndices[0] + 1) : t(theme.plain ? 'hintPlain' : 'hintIdle');
      ctx.font = `400 22px ${FONT}`; const tw = ctx.measureText(msg).width;
      ctx.fillStyle = 'rgba(74,63,85,.72)'; roundRect(ctx, W / 2 - tw / 2 - 16, H - 58, tw + 32, 40, 20); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(msg, W / 2, H - 38);
    }
    const now = performance.now();
    if (overlay.shout > now) outlinedText(ctx, t('kimchiShout'), W / 2, H * 0.5, 96, theme.accent);
    if (overlay.flash > now) { ctx.fillStyle = `rgba(255,255,255,${(overlay.flash - now) / 350})`; ctx.fillRect(0, 0, W, H); }
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // 화면이 멈춘 채로 찍히지 않게: 카메라 영상이 2초 넘게 안 움직이면 다시 연결
  const freeze = { t: 0, at: 0, restarting: false };
  function watchFreeze(now) {
    if (screen !== 'camera' || !stream || !video.videoWidth || freeze.restarting) { freeze.at = now; return; }
    if (video.paused) video.play().catch(() => {});
    if (video.currentTime !== freeze.t) { freeze.t = video.currentTime; freeze.at = now; return; }
    if (now - freeze.at > 2000) {
      freeze.restarting = true; freeze.at = now;
      stopCamera();
      startCamera().finally(() => { freeze.restarting = false; freeze.at = performance.now(); });
    }
  }
  function loop() {
    requestAnimationFrame(loop);
    watchFreeze(performance.now());
    readLevel();
    if (screen === 'camera' || remote.active) updateFaces(performance.now());
    if (screen === 'camera' || remote.active || duo.on) renderPreview();
    if (screen === 'camera') {
      const th = SOUND_MARGIN[soundMode] || METER_MAX;
      const on = micOK && soundMode !== 'off';
      $('#meterWrap').style.opacity = on ? 1 : 0.35;
      $('#meterBar').style.width = on ? Math.min(100, level / METER_MAX * 100) + '%' : '0%';
      $('#meterBar').style.background = on && level > th ? '#f4877f' : '#8fd3a8';
      $('#meterLine').style.left = (th / METER_MAX * 100) + '%';
    }
  }

  // 썸네일 슬롯
  function renderSlots() {
    const box = $('#slots'); box.innerHTML = '';
    shots.forEach((s, i) => {
      const d = document.createElement('div'); d.className = 'slot';
      if ((shooting && i === curCut) || (!shooting && i === pendingIndices[0])) d.classList.add('active');
      const cv = document.createElement('canvas'); cv.width = 240; cv.height = 180;
      const c = cv.getContext('2d');
      if (s) { c.drawImage(s.photo, 0, 0, 240, 180); drawProps(c, s.props, 240, 180, false); }
      else { drawDummy(c, 240, 180, theme.plain ? '#efe6f3' : theme.bg, theme.plain ? 'joy' : 'poppy'); c.globalAlpha = 0.9; drawProps(c, theme.cuts[i], 240, 180, false); }
      if (theme.frame && FRAMES[theme.frame]) {   // 꾸밈 프레임: 창 모양 미리 보기
        c.globalAlpha = 0.7; c.beginPath(); c.rect(0, 0, 240, 180); FRAMES[theme.frame].shape(c, i, 0, 0, 240, 180);
        c.fillStyle = frameHex(); c.fill('evenodd'); c.globalAlpha = 1;
      }
      const lab = document.createElement('span'); lab.textContent = i + 1;
      d.append(cv, lab); box.append(d);
    });
  }

  function updateStartButton() {
    const b = $('#btnStart');
    const label = shooting ? t('stop') : (pendingIndices.length === 1 && shots.some(Boolean)) ? t('retakeN', pendingIndices[0] + 1) : t('start');
    b.querySelector('.label').textContent = label;
    b.classList.toggle('stop', shooting);
    $('#btnBack').disabled = shooting || (duo.on && !duo.host);
    $('#btnBack').textContent = duo.on && !duo.host ? t('hostPicks') : t('back');
    if (!remote.active || duo.on) $('#btnRemote').textContent = duo.on ? (duo.host ? t('duoActive') : t('duoLeave')) : t('connect');
    $('.panel').classList.toggle('disabled', shooting);
    sendRemoteState();
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function countdown() {
    const start = performance.now();
    const armedAt = start + ARM_DELAY;
    let held = 0;
    return new Promise((resolve) => {
      const tick = () => {
        if (abortShoot) return resolve('abort');
        const now = performance.now();
        const el = (now - start) / 1000;
        overlay.count = Math.max(1, Math.ceil(timerSec - el));
        const th = duo.on && duo.linked ? 0 : SOUND_MARGIN[soundMode];
        held = micOK && th && now > armedAt && level > th ? held + 1 : 0;
        if (held >= SOUND_HOLD) {
          overlay.count = null; overlay.shout = now + 700; return resolve('sound');
        }
        if (el >= timerSec) { overlay.count = null; return resolve('timer'); }
        setTimeout(tick, 33);
      };
      tick();
    });
  }
  function capture(i) {
    if (duo.on && duo.linked) { duoCapture(i); return; }
    const cv = document.createElement('canvas'); cv.width = CUT_W; cv.height = CUT_H;
    drawVideo(cv.getContext('2d'), CUT_W, CUT_H);
    const props = faceActive() ? livePropsFor(i) : (shots[i] ? shots[i].props : clone(baseProps(i)));
    shots[i] = { photo: cv, props: clone(props) };
    overlay.flash = performance.now() + 350;
    shutterSound();
  }
  function shutterSound() {
    try {
      if (!audioCtx) return;
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'triangle'; o.frequency.value = 1400; g.gain.value = 0.15;
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
      o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.13);
    } catch { /* 소리 없이 진행 */ }
  }

  async function runSession() {
    if (!video.videoWidth) { toast(t('camError')); return; }
    shooting = true; abortShoot = false; updateStartButton();
    const list = pendingIndices.slice();
    if (list.length === 4) sessionDate = new Date();
    if (duo.on) list.forEach((i) => { duo.photos[i] = {}; });   // 이번에 찍을 컷만 새로
    if (duo.on && list.length === 4) { duo.guestSaved = false; duo.hasResult = false; }
    for (const i of list) {
      curCut = i; renderSlots();
      const how = await countdown();
      if (how === 'abort') break;
      capture(i);
      renderSlots();
      await sleep(900);
    }
    overlay.count = null;
    shooting = false;
    const missing = [0, 1, 2, 3].filter((i) => !shots[i]);
    pendingIndices = missing.length ? missing : [0, 1, 2, 3];
    updateStartButton(); renderSlots();
    if (!abortShoot && !missing.length) { scatterDecor(); if (duo.on) { duo.hasResult = true; duo.guestSaved = false; }   // 다음에 다시 찍을 때는 새 자리에
      await buildResult(); history.replaceState({ s: 'result' }, ''); show('result'); }
  }

  // ---------- 3. 결과 ----------
  function seeded(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function drawPattern(ctx, W, H, n = 140) {
    const rnd = seeded(theme.id.length * 999 + 7);
    ctx.save();
    for (let k = 0; k < n; k++) {
      const x = rnd() * W, y = rnd() * H, s = 6 + rnd() * 10;
      ctx.globalAlpha = 0.55;
      switch (theme.pattern) {
        case 'snow': ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, s / 2, 0, 7); ctx.fill(); break;
        case 'confetti': ctx.fillStyle = ['#f4877f', '#ffe08a', '#a8d4f5', '#c9b6f2'][k % 4]; ctx.save(); ctx.translate(x, y); ctx.rotate(rnd() * 3); ctx.fillRect(-s / 2, -s / 4, s, s / 2); ctx.restore(); break;
        case 'paws': ctx.fillStyle = '#e9cfa8'; ctx.beginPath(); ctx.arc(x, y, s * .55, 0, 7); ctx.arc(x - s * .6, y - s * .7, s * .25, 0, 7); ctx.arc(x, y - s * .95, s * .25, 0, 7); ctx.arc(x + s * .6, y - s * .7, s * .25, 0, 7); ctx.fill(); break;
        case 'stars': ctx.fillStyle = '#fff'; ctx.font = `${s * 2}px ${FONT}`; ctx.fillText('✦', x, y); break;
        case 'hearts': ctx.fillStyle = '#fff'; ctx.font = `${s * 2}px ${FONT}`; ctx.fillText('♥', x, y); break;
      }
    }
    ctx.restore();
  }
  function formatDate(d) {
    return lang === 'ko'
      ? `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
      : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }
  let dummyCache = null;
  function dummyShots() {
    if (!dummyCache) { const d = document.createElement('canvas'); d.width = CUT_W; d.height = CUT_H; drawDummy(d.getContext('2d'), CUT_W, CUT_H, '#efe6f3', 'joy'); dummyCache = d; }
    return [0, 1, 2, 3].map(() => ({ photo: dummyCache, props: [] }));
  }
  // ---------- 사진 필터 (완성 네컷에만) ----------
  // 픽셀을 직접 바꿔서 아이폰 사파리 어디서나 똑같이 나오게 한다. 컷마다 한 번만 계산해 두고 다시 쓴다.
  const FILTERS = ['none', 'soft', 'mono', 'film'];
  const filterCache = new WeakMap();
  function filtered(photo) {
    if (photoFilter === 'none' || !photo || !photo.width) return photo;
    let m = filterCache.get(photo); if (!m) { m = {}; filterCache.set(photo, m); }
    if (m[photoFilter]) return m[photoFilter];
    const c = document.createElement('canvas'); c.width = photo.width; c.height = photo.height;
    const x = c.getContext('2d'); x.drawImage(photo, 0, 0);
    let img; try { img = x.getImageData(0, 0, c.width, c.height); } catch { return photo; }
    const d = img.data, cl = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2];
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      if (photoFilter === 'soft') {          // 뽀샤시: 밝게, 대비 살짝 낮게, 볼빛 분홍기
        r = (r - 128) * 0.9 + 128 + 18; g = (g - 128) * 0.9 + 128 + 12; b = (b - 128) * 0.9 + 128 + 14;
        r = l + (r - l) * 1.05 + 4; g = l + (g - l) * 1.05; b = l + (b - l) * 1.05 + 2;
      } else if (photoFilter === 'mono') {   // 흑백: 또렷한 흑백
        const v = (l - 128) * 1.12 + 128 + 4; r = g = b = v;
      } else if (photoFilter === 'film') {   // 필름: 따뜻한 색, 빛바랜 어두운 곳, 약한 입자
        r = l + (r - l) * 0.78; g = l + (g - l) * 0.78; b = l + (b - l) * 0.78;
        r = r * 0.9 + 22 + 10; g = g * 0.9 + 18 + 2; b = b * 0.88 + 16 - 8;
        const n = (rnd() - 0.5) * 16; r += n; g += n; b += n;
      }
      d[i] = cl(r); d[i + 1] = cl(g); d[i + 2] = cl(b);
    }
    x.putImageData(img, 0, 0);
    if (photoFilter === 'film') {            // 가장자리를 살짝 어둡게
      const gr = x.createRadialGradient(c.width / 2, c.height / 2, c.height * 0.45, c.width / 2, c.height / 2, c.width * 0.65);
      gr.addColorStop(0, 'rgba(40,20,10,0)'); gr.addColorStop(1, 'rgba(40,20,10,.28)');
      x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
    }
    m[photoFilter] = c; return c;
  }
  // ---------- 배경 지우기 (AI 사람 영역 찾기, 완성 네컷에만) ----------
  // 촬영 중에는 쓰지 않고, 결과 화면에서 '지우기'를 누를 때 네 장만 한 번 처리한다. 모델은 그때 처음 내려받는다.
  // 정교한 모델(머리카락·피부·옷·배경을 나눠 알려줌, 약 16MB)을 쓴다. 너무 느리면 SEG_USE를 'fast'로 되돌리기.
  const SEG_MODELS = {
    fine: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite',
    fast: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
  };
  const SEG_USE = 'fine';
  const SEG_MODEL = SEG_MODELS[SEG_USE];
  const seg = { tool: null, state: 'idle', wait: null };
  const maskCache = new WeakMap();     // 사진 → 사람 모양(알파) 캔버스
  const bgCache = new WeakMap();       // 사진 → { 배경색: 합친 캔버스 }
  function loadSegmenter() {
    if (window.__posepopFakeSeg) { seg.state = 'ready'; return Promise.resolve(); }   // 테스트용
    if (seg.wait) return seg.wait;
    seg.state = 'loading';
    seg.wait = (async () => {
      for (const base of FACE_LIBS) {
        try {
          const v = await import(base + '/vision_bundle.mjs');
          const files = await v.FilesetResolver.forVisionTasks(base + '/wasm');
          const opts = (delegate) => ({ baseOptions: { modelAssetPath: SEG_MODEL, delegate }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
          try { seg.tool = await v.ImageSegmenter.createFromOptions(files, opts('GPU')); }
          catch { seg.tool = await v.ImageSegmenter.createFromOptions(files, opts('CPU')); }
          seg.state = 'ready'; return;
        } catch (e) { console.warn('segmenter', base, e); }
      }
      seg.state = 'failed'; seg.wait = null;
    })();
    return seg.wait;
  }
  // 사진 한 장에서 사람 모양(흰=사람) 만들기
  function personMask(photo) {
    if (maskCache.has(photo)) return maskCache.get(photo);
    let w, h, data, multi = false;
    if (window.__posepopFakeSeg) ({ w, h, data } = window.__posepopFakeSeg(photo));
    else {
      const res = seg.tool.segment(photo);
      const ms = res.confidenceMasks, m = ms[0]; w = m.width; h = m.height;
      if (ms.length > 1) {   // 정교한 모델: 0번이 배경 → 사람 = 1 - 배경 (머리카락·피부·옷·안경 모두 포함)
        const bgArr = m.getAsFloat32Array(); data = new Float32Array(bgArr.length);
        for (let i = 0; i < bgArr.length; i++) data[i] = 1 - bgArr[i];
        multi = true;
      } else data = m.getAsFloat32Array().slice();
      res.close && res.close();
    }
    // 모델에 따라 사람/배경이 뒤바뀌어 나올 수 있어, 가운데가 사람이 되도록 맞춘다
    const at = (x, y) => data[Math.floor(y * (h - 1)) * w + Math.floor(x * (w - 1))];
    const center = (at(.5, .55) + at(.45, .7) + at(.55, .7)) / 3, corner = (at(.02, .02) + at(.98, .02)) / 2;
    const flip = !multi && center < corner;
    const small = document.createElement('canvas'); small.width = w; small.height = h;
    const sx = small.getContext('2d'), img = sx.createImageData(w, h);
    let p = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) p[i] = flip ? 1 - data[i] : data[i];
    // 1) 부드럽게: 가로·세로 상자 흐림 두 번 (계단 모양 가장자리 없애기)
    const blur = (src, r) => {
      const tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = r * 2 + 1;
      for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += src[y * w + Math.min(w - 1, Math.max(0, x))];
        for (let x = 0; x < w; x++) { tmp[y * w + x] = s / n; s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)]; } }
      for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (let y = 0; y < h; y++) { out[y * w + x] = s / n; s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
      return out;
    };
    p = blur(blur(p, 2), 1);
    // 2) 떨어진 작은 조각(배경 얼룩) 지우기: 가장 큰 사람 덩어리와, 그 15% 이상인 덩어리만 남김
    const lab = new Int32Array(w * h), sizes = [0], stack = [];
    for (let i = 0; i < w * h; i++) {
      if (lab[i] || p[i] < 0.5) continue;
      const id = sizes.length; let n = 0; lab[i] = id; stack.push(i);
      while (stack.length) {
        const j = stack.pop(); n++; const x = j % w, y = (j / w) | 0;
        for (const k of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, y > 0 ? j - w : -1, y < h - 1 ? j + w : -1]) {
          if (k >= 0 && !lab[k] && p[k] >= 0.5) { lab[k] = id; stack.push(k); }
        }
      }
      sizes.push(n);
    }
    const maxN = Math.max(0, ...sizes.slice(1));
    const keep = sizes.map((n, id) => id > 0 && n >= maxN * 0.15);
    // 남긴 덩어리 주변의 부드러운 가장자리는 살리고, 지운 덩어리는 통째로 0
    const kept = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) kept[i] = lab[i] && keep[lab[i]] ? 1 : 0;
    const near = blur(blur(kept, 3), 2);          // 남긴 덩어리 근처만 살리기 (지운 얼룩의 흐린 테두리까지 없애기)
    for (let i = 0; i < w * h; i++) p[i] *= Math.min(1, near[i] * 4);
    for (let i = 0; i < w * h; i++) {
      const v = Math.min(1, Math.max(0, (p[i] - 0.3) / 0.4)), s = v * v * (3 - 2 * v);   // 부드러운 계단 없는 경계
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = Math.round(s * 255);
    }
    sx.putImageData(img, 0, 0);
    const big = document.createElement('canvas'); big.width = photo.width; big.height = photo.height;
    const bx = big.getContext('2d'); bx.imageSmoothingQuality = 'high'; bx.drawImage(small, 0, 0, big.width, big.height);
    maskCache.set(photo, big); return big;
  }
  function cutBgColor(th) {
    if (th.frame || th.plain) { const c = frameHex(th); return c; }
    return th.bg;
  }
  // 배경을 지우고 테마 배경 + 흰 스티커 테두리로 다시 합친 사진
  function withBg(photo, th = theme) {
    if (bgMode !== 'remove' || seg.state !== 'ready' || !photo || !photo.width) return photo;
    const col = cutBgColor(th);
    let m = bgCache.get(photo); if (!m) { m = {}; bgCache.set(photo, m); }
    if (m[col]) return m[col];
    let mask; try { mask = personMask(photo); } catch (e) { console.warn('segment', e); return photo; }
    const W = photo.width, H = photo.height;
    const person = document.createElement('canvas'); person.width = W; person.height = H;
    const px = person.getContext('2d'); px.drawImage(photo, 0, 0); px.globalCompositeOperation = 'destination-in'; px.drawImage(mask, 0, 0);
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const o = out.getContext('2d');
    o.fillStyle = col; o.fillRect(0, 0, W, H);
    if (!th.frame && !th.plain && th.pattern && th.pattern !== 'none') drawPattern(o, W, H, 40);
    const ring = document.createElement('canvas'); ring.width = W; ring.height = H;   // 흰 테두리
    const rx = ring.getContext('2d'), R = Math.round(W * 0.016);
    for (let a = 0; a < 32; a++) { const t2 = a / 32 * Math.PI * 2; rx.drawImage(mask, Math.cos(t2) * R, Math.sin(t2) * R); }
    rx.globalCompositeOperation = 'source-in'; rx.fillStyle = '#fff'; rx.fillRect(0, 0, W, H);
    o.save(); o.shadowColor = 'rgba(74,63,85,.18)'; o.shadowBlur = W * 0.012; o.shadowOffsetY = W * 0.004; o.drawImage(ring, 0, 0); o.restore();
    o.drawImage(person, 0, 0);
    m[col] = out; return out;
  }
  // 전에 '지우기'를 써본 사람만, 카메라 화면에서 2초 뒤 조용히 미리 준비 (처음 3초 버벅임 숨기기)
  function preloadSegmenter() {
    if (seg.state !== 'idle' || !(store.get('bgUsed', false) || bgMode === 'remove')) return;
    setTimeout(() => { if (seg.state === 'idle') loadSegmenter(); }, 2000);
  }
  async function setBgMode(v) {
    if (v === 'remove' && seg.state !== 'ready') {
      toast(t('bgWorking'));
      await loadSegmenter();
      if (seg.state !== 'ready') { toast(t('bgFail')); bgMode = 'keep'; store.set('bg', 'keep'); renderFinish(); return; }
    }
    bgMode = v; store.set('bg', v); if (v === 'remove') store.set('bgUsed', true); renderFinish(); await buildResult();
  }
  function renderFinish() {
    const sb = $('#segBg');
    if (sb) {
      sb.innerHTML = '';
      for (const [v, k] of [['keep', 'bgKeep'], ['remove', 'bgRemove']]) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = t(k);
        if (v === bgMode) b.className = 'on';
        b.onclick = () => { if (bgMode !== v) setBgMode(v); };
        sb.append(b);
      }
    }
    const fseg = $('#segFilter'); if (!fseg) return; fseg.innerHTML = '';
    const names = { none: 'fNone', soft: 'fSoft', mono: 'fMono', film: 'fFilm' };
    for (const f of FILTERS) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = t(names[f]);
      if (f === photoFilter) b.className = 'on';
      b.onclick = async () => { if (photoFilter === f) return; photoFilter = f; store.set('filter', f); renderFinish(); await buildResult(); };
      fseg.append(b);
    }
    const inp = $('#captionInput');
    inp.placeholder = theme && theme.title ? theme.title[lang] : '';
    if (document.activeElement !== inp) inp.value = customTitle;
  }
  let captionTimer = 0;
  $('#captionInput').addEventListener('input', (e) => {
    customTitle = e.target.value.slice(0, 16);
    clearTimeout(captionTimer); captionTimer = setTimeout(() => buildResult(), 450);
  });
  $('#captionInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });

  // 꾸밈 프레임 네컷 (frames.js)
  function composeFrame(th, list, date) {
    const { W, H, pad, top, gap } = STRIP, F = FRAMES[th.frame];
    const cw = W - pad * 2, ch = Math.round(cw * 3 / 4), k = cw / 992;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const S = { INK, FONT, lang, bg: frameHex(th), title: titleOf(th), date: formatDate(date) };
    ctx.save(); F.page(ctx, W, H, S); ctx.restore();
    list.forEach((s, i) => {
      const r = { x: pad, y: top + i * (ch + gap), w: cw, h: ch, k };
      ctx.save(); F.back(ctx, i, r, S); ctx.restore();
      ctx.save(); ctx.beginPath(); F.shape(ctx, i, r.x, r.y, r.w, r.h); ctx.clip();
      if (s) { ctx.translate(r.x, r.y); ctx.drawImage(filtered(withBg(s.photo, th)), 0, 0, cw, ch); drawProps(ctx, s.props, cw, ch); }
      ctx.restore();
      ctx.save(); F.front(ctx, i, r, S); ctx.restore();
    });
    ctx.save(); F.footer(ctx, W, top + 4 * ch + 3 * gap, S); ctx.restore();
    return cv;
  }
  function composeStrip(th = theme, list = shots, date = sessionDate) {
    if (th.frame && FRAMES[th.frame]) return composeFrame(th, list, date);
    const { W, H, pad, top, gap } = STRIP;
    const cw = W - pad * 2, ch = Math.round(cw * 3 / 4);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const bg = frameHex(), dark = isDark(bg);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    if (theme.pattern !== 'none') drawPattern(ctx, W, H);
    shots.forEach((s, i) => {
      const y = top + i * (ch + gap);
      if (!theme.plain) {   // 테마 프레임은 흰 테두리, 프레임만은 깔끔하게
        ctx.save();
        ctx.shadowColor = 'rgba(74,63,85,.18)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
        ctx.fillStyle = '#fff'; roundRect(ctx, pad - 8, y - 8, cw + 16, ch + 16, 30); ctx.fill();
        ctx.restore();
      }
      ctx.save();
      roundRect(ctx, pad, y, cw, ch, 24); ctx.clip();
      ctx.translate(pad, y);
      if (s) { ctx.drawImage(filtered(withBg(s.photo, th)), 0, 0, cw, ch); drawProps(ctx, s.props, cw, ch); }
      ctx.restore();
    });
    // 아래 글씨
    const fy = top + 4 * ch + 3 * gap;   // 아래 글씨 영역 시작
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const title = titleOf(theme);
    const iconImg = theme.icon ? propImg(theme.icon) : null, idef = theme.icon ? PROPS[theme.icon] : null;
    const iw = 80, ih = idef ? iw * idef.h / idef.w : 0;
    let fs = 58; ctx.font = `900 ${fs}px ${FONT}`;   // 긴 문구는 글씨를 줄여 한 줄에
    const maxTw = W - pad * 2 - (iconImg ? (iw + 24) * 2 : 0);
    while (fs > 30 && ctx.measureText(title).width > maxTw) { fs -= 2; ctx.font = `900 ${fs}px ${FONT}`; }
    const tw = ctx.measureText(title).width;
    if (iconImg && iconImg.naturalWidth) {
      ctx.drawImage(iconImg, W / 2 - tw / 2 - iw - 24, fy + 140 - ih / 2, iw, ih);
      ctx.save(); ctx.translate(W / 2 + tw / 2 + 24 + iw, 0); ctx.scale(-1, 1); ctx.drawImage(iconImg, 0, fy + 140 - ih / 2, iw, ih); ctx.restore();
    }
    if (!theme.plain) { ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = '#fff'; ctx.strokeText(title, W / 2, fy + 140); }
    ctx.fillStyle = theme.plain ? (dark ? '#fff' : INK) : theme.accent; ctx.fillText(title, W / 2, fy + 140);
    ctx.font = `800 30px ${FONT}`; ctx.fillStyle = dark ? 'rgba(255,255,255,.75)' : 'rgba(74,63,85,.75)';
    ctx.fillText(`${formatDate(sessionDate)}  ·  PosePop`, W / 2, fy + 218);
    return cv;
  }
  // ---------- 사진 정보 (EXIF + XMP) ----------
  // 캔버스로 만든 JPG에는 사진 정보가 비어 있어서, 저장 전에 직접 넣는다.
  // 카메라 제조사·모델 = PosePop, 찍은 날짜·시간대, 설명, 키워드 PosePop
  // → Mac 사진 앱 스마트 앨범(카메라 모델이 PosePop / 키워드 PosePop)으로 자동 모으기
  async function addPhotoInfo(blob, date, title) {
    try {
      const buf = new Uint8Array(await blob.arrayBuffer());
      if (buf[0] !== 0xFF || buf[1] !== 0xD8) return blob;
      const p2 = (n) => String(n).padStart(2, '0');
      const dt = `${date.getFullYear()}:${p2(date.getMonth() + 1)}:${p2(date.getDate())} ${p2(date.getHours())}:${p2(date.getMinutes())}:${p2(date.getSeconds())}`;
      const tz = -date.getTimezoneOffset(), off = `${tz < 0 ? '-' : '+'}${p2(Math.floor(Math.abs(tz) / 60))}:${p2(Math.abs(tz) % 60)}`;
      const ascii = (str) => [...str].map((c) => (c.charCodeAt(0) < 128 ? c.charCodeAt(0) : 63)).concat(0);
      // TIFF (little endian): IFD0 → Exif IFD
      const ifd0 = [[0x010E, ascii('PosePop four-cut photo')], [0x010F, ascii('PosePop')], [0x0110, ascii('PosePop')], [0x0131, ascii('PosePop ' + APP_VERSION)], [0x0132, ascii(dt)], [0x8769, null]];
      const exif = [[0x9003, ascii(dt)], [0x9004, ascii(dt)], [0x9010, ascii(off)], [0x9011, ascii(off)]];
      const ifdSize = (list) => 2 + list.length * 12 + 4;
      const dataSize = (list) => list.reduce((n, [, v]) => n + (v && v.length > 4 ? v.length + (v.length & 1) : 0), 0);
      const ifd0At = 8, ifd0Data = ifd0At + ifdSize(ifd0), exifAt = ifd0Data + dataSize(ifd0), exifData = exifAt + ifdSize(exif);
      const tiff = new Uint8Array(exifData + dataSize(exif)), dv = new DataView(tiff.buffer);
      tiff.set([0x49, 0x49, 0x2A, 0x00]); dv.setUint32(4, ifd0At, true);
      const writeIfd = (at, list, dataAt) => {
        dv.setUint16(at, list.length, true); let e = at + 2, d = dataAt;
        for (const [tag, v] of list) {
          dv.setUint16(e, tag, true);
          if (!v) { dv.setUint16(e + 2, 4, true); dv.setUint32(e + 4, 1, true); dv.setUint32(e + 8, exifAt, true); }   // Exif IFD 위치
          else {
            dv.setUint16(e + 2, 2, true); dv.setUint32(e + 4, v.length, true);
            if (v.length <= 4) tiff.set(v, e + 8); else { dv.setUint32(e + 8, d, true); tiff.set(v, d); d += v.length + (v.length & 1); }
          }
          e += 12;
        }
        dv.setUint32(e, 0, true);
      };
      writeIfd(ifd0At, ifd0, ifd0Data); writeIfd(exifAt, exif, exifData);
      const seg = (marker, header, body) => {
        const len = 2 + header.length + body.length, out = new Uint8Array(2 + len);
        out.set([0xFF, marker, len >> 8, len & 255]); out.set(header, 4); out.set(body, 4 + header.length); return out;
      };
      const enc = new TextEncoder(), esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      const desc = esc('PosePop' + (title ? ' · ' + title : ''));
      const xmp = `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmp:CreatorTool="PosePop ${APP_VERSION}"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${desc}</rdf:li></rdf:Alt></dc:title><dc:description><rdf:Alt><rdf:li xml:lang="x-default">${desc}</rdf:li></rdf:Alt></dc:description><dc:subject><rdf:Bag><rdf:li>PosePop</rdf:li><rdf:li>포즈팝</rdf:li></rdf:Bag></dc:subject></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
      const app1 = seg(0xE1, enc.encode('Exif\0\0'), tiff);
      const xmpSeg = seg(0xE1, enc.encode('http://ns.adobe.com/xap/1.0/\0'), enc.encode(xmp));
      // 아이폰 사진 앱은 Exif가 SOI 바로 뒤에 있어야 잘 읽는다 → 브라우저가 붙인 APP0(JFIF)는 빼고 맨 앞에 넣는다
      let at = 2;
      if (buf[2] === 0xFF && buf[3] === 0xE0) at = 4 + ((buf[4] << 8) | buf[5]);
      return new Blob([buf.slice(0, 2), app1, xmpSeg, buf.slice(at)], { type: 'image/jpeg' });
    } catch (e) { console.warn('photo info', e); return blob; }
  }

  async function buildResult() {
    if (shots.some((s) => !s)) return;
    if (bgMode === 'remove' && seg.state !== 'ready') {
      loadSegmenter().then(() => {
        if (seg.state === 'ready') { if (screen === 'result' && bgMode === 'remove') buildResult(); }
        else { bgMode = 'keep'; store.set('bg', 'keep'); renderFinish(); }
      });
    }
    renderFinish();
    await preloadTheme(theme);
    stripCanvas = composeStrip();
    const d = sessionDate;
    const blob = await addPhotoInfo(await new Promise((r) => stripCanvas.toBlob(r, 'image/jpeg', 0.92)), d, titleOf(theme));
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
    stripFile = new File([blob], `posepop-${stamp}.jpg`, { type: 'image/jpeg' });
    if (duo.on && duo.host) duoSend({ t: 'look', filter: photoFilter, bg: bgMode, caption: customTitle, frameColor, frameBg: frameBgs[theme.id] || null, props: shots.map((s) => s && s.props) });
    stripSaved = false;
    if (stripURL) URL.revokeObjectURL(stripURL);
    stripURL = URL.createObjectURL(blob);
    $('#stripImg').src = stripURL;
    // 네컷 위에서 바로: 컷을 누르면 그 자리에 '다시 찍기 / 소품 조정'
    const box = $('#cutHits'); box.innerHTML = '';
    const tip = $('#editTip'); tip.textContent = t('tapToEdit'); tip.hidden = false;   // 컷을 누르면 사라지는 안내 말풍선
    const { W, H, pad, top, gap } = STRIP, cw = W - pad * 2, ch = Math.round(cw * 3 / 4);
    shots.forEach((s, i) => {
      const hit = document.createElement('div'); hit.className = 'cut-hit';
      Object.assign(hit.style, { left: pad / W * 100 + '%', top: (top + i * (ch + gap)) / H * 100 + '%', width: cw / W * 100 + '%', height: ch / H * 100 + '%' });
      const menu = document.createElement('div'); menu.className = 'cut-menu';
      const r = document.createElement('button'); r.type = 'button'; r.innerHTML = ICON_RETAKE;
      r.setAttribute('aria-label', t('retake')); r.title = t('retake');
      r.onclick = (e) => { e.stopPropagation(); pendingIndices = [i]; updateStartButton(); renderSlots(); history.replaceState({ s: 'camera' }, ''); show('camera'); };
      menu.append(r);
      if (!theme.plain) {
        const ad = document.createElement('button'); ad.type = 'button'; ad.innerHTML = ICON_ADJUST;
        ad.setAttribute('aria-label', t('adjust')); ad.title = t('adjust');
        ad.onclick = (e) => { e.stopPropagation(); openEdit(i); };
        menu.append(ad);
      }
      hit.append(menu);
      hit.onclick = (e) => {
        e.stopPropagation();
        tip.hidden = true;
        const was = hit.classList.contains('on');
        box.querySelectorAll('.cut-hit').forEach((h) => h.classList.remove('on'));
        if (!was) hit.classList.add('on');
      };
      box.append(hit);
    });
  }
  function shareFile(withTitle) {
    const file = stripFile;
    if (!file) return;
    const data = { files: [file] };
    if (withTitle) data.title = 'PosePop';
    if (navigator.canShare && navigator.canShare(data)) {
      navigator.share(data).then(() => { stripSaved = true; duoSaved(); }).catch((e) => { if (e.name !== 'AbortError') { console.warn(e); download(); } });
    } else download();
  }
  function download() {
    const url = stripURL, file = stripFile;
    if (!url) return;
    stripSaved = true; duoSaved();
    const a = document.createElement('a'); a.href = url; a.download = file.name;
    document.body.append(a); a.click(); a.remove();
    toast(t('downloaded'));
  }

  // ---------- 5. 네컷 두 장 합치기 (4×6 인화) ----------
  const combine = { imgs: [null, null], file: null, url: null, side: 0 };
  const ccv = $('#combineCanvas'), cctx = ccv.getContext('2d');
  // mode: 'none' 둘 다 비움 / 'left' 방금 찍은 네컷을 왼쪽에 / 'both' 같은 네컷 2장
  function openCombine(mode) {
    const cur = stripCanvas && shots.every(Boolean) ? stripCanvas : null;
    combine.imgs = [mode !== 'none' ? cur : null, mode === 'both' ? cur : null];
    combine.file = null;
    history.pushState({ s: 'combine' }, '');
    show('combine');
    if (window.__prepKakao) window.__prepKakao();   // 카톡 공유 도구 미리 불러두기
    drawCombine();
  }
  function placeStrip(ctx, img, x, w, h) {
    const iw = img.width, ih = img.height;
    ctx.fillStyle = '#fff'; ctx.fillRect(x, 0, w, h);
    const r = (iw / ih) / (w / h);
    let sw = iw, sh = ih, sx = 0, sy = 0, dw = w, dh = h, dx = x, dy = 0;
    if (r > 0.92 && r < 1.08) {          // 거의 같은 비율이면 꽉 채우기
      if (r > 1) { sw = ih * (w / h); sx = (iw - sw) / 2; } else { sh = iw / (w / h); sy = (ih - sh) / 2; }
    } else if (r > 1) { dh = w * ih / iw; dy = (h - dh) / 2; }   // 다르면 잘리지 않게 넣기
    else { dw = h * iw / ih; dx = x + (w - dw) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }
  function drawCombine() {
    const W = ccv.width, H = ccv.height, half = W / 2;
    cctx.fillStyle = '#f3ece7'; cctx.fillRect(0, 0, W, H);
    combine.imgs.forEach((img, i) => {
      if (img) placeStrip(cctx, img, i * half, half, H);
      else {
        cctx.save();
        cctx.strokeStyle = '#d9cdd9'; cctx.lineWidth = 16; cctx.setLineDash([60, 40]);
        roundRect(cctx, i * half + 90, 90, half - 180, H - 180, 60); cctx.stroke();
        cctx.fillStyle = '#9a8fa3'; cctx.font = `800 320px ${FONT}`; cctx.textAlign = 'center'; cctx.textBaseline = 'middle';
        cctx.fillText('+', i * half + half / 2, H / 2 - 160);
        cctx.font = `800 130px ${FONT}`; cctx.fillText(t(i ? 'pickRight' : 'pickLeft'), i * half + half / 2, H / 2 + 120);
        cctx.restore();
      }
    });
    cctx.strokeStyle = 'rgba(120,110,130,.45)'; cctx.lineWidth = 3;
    cctx.beginPath(); cctx.moveTo(half, 0); cctx.lineTo(half, 28); cctx.moveTo(half, H - 28); cctx.lineTo(half, H); cctx.stroke();
    const ready = combine.imgs.every(Boolean);
    $('#btnCombineSave').classList.toggle('waiting', !ready);
    combine.file = null;
    if (ready) {
      ccv.toBlob(async (raw) => {
        const d = new Date();
        const blob = await addPhotoInfo(raw, d, '4×6');
        const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
        combine.file = new File([blob], `posepop-${stamp}-4x6-mix.jpg`, { type: 'image/jpeg' });
        if (combine.url) URL.revokeObjectURL(combine.url);
        combine.url = URL.createObjectURL(blob);
      }, 'image/jpeg', 0.92);
    }
  }
  function pickSide(i) { combine.side = i; const inp = $('#filePick'); inp.value = ''; inp.click(); }
  $('#filePick').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => { combine.imgs[combine.side] = img; drawCombine(); };
    img.onerror = () => { URL.revokeObjectURL(url); toast(t('shareFail')); };
    img.src = url;
  });
  ccv.addEventListener('click', (e) => { const r = ccv.getBoundingClientRect(); pickSide(e.clientX - r.left > r.width / 2 ? 1 : 0); });
  $('#btnPickL').onclick = () => pickSide(0);
  $('#btnPickR').onclick = () => pickSide(1);
  $('#btnCombineSave').onclick = () => {
    if (!combine.file) { toast(t('combineNeed')); return; }
    const data = { files: [combine.file] };
    const dl = () => { const a = document.createElement('a'); a.href = combine.url; a.download = combine.file.name; document.body.append(a); a.click(); a.remove(); toast(t('downloaded')); };
    if (navigator.canShare && navigator.canShare(data)) navigator.share(data).catch((err) => { if (err.name !== 'AbortError') dl(); });
    else dl();
  };
  $('#btnSettings').onclick = () => openCombine('none');
  // 4×6 화면 아래: 포즈팝 알리기 (카톡 등 공유 화면) / 포즈팝 주소 QR코드
  const APP_URL = 'https://posepop.pages.dev/';
  // 카카오톡 공식 공유 (책봄·StepBible과 같은 카카오 앱. JavaScript 키는 웹에 공개해도 되는 키)
  const KAKAO_JS_KEY = 'f15dc7f92a79c3dae7855c1140eb819b';
  const KAKAO_SDK = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.2/kakao.min.js';
  const KAKAO_SDK_SRI = 'sha384-zt/G7/KfaRQ9dT/QIkS0ujMtzouJqzuSJcXVQu50x0rl/+mD1dc70AeOejVbMD9E';
  let kakaoReady = false, kakaoLoading = false;
  function prepKakao() {
    if (kakaoReady || kakaoLoading) return;
    kakaoLoading = true;
    const sc = document.createElement('script');
    sc.src = KAKAO_SDK; sc.integrity = KAKAO_SDK_SRI; sc.crossOrigin = 'anonymous';
    sc.onload = () => { try { if (!Kakao.isInitialized()) Kakao.init(KAKAO_JS_KEY); kakaoReady = true; } catch (e) { console.warn(e); } kakaoLoading = false; };
    sc.onerror = () => { kakaoLoading = false; };
    document.head.append(sc);
  }
  window.__prepKakao = prepKakao;
  $('#btnKakao').onclick = async () => {
    if (kakaoReady) {   // 주소 글씨 없이 그림·제목·[포즈팝 열기] 버튼 카드로 보내기
      try {
        const link = { mobileWebUrl: APP_URL, webUrl: APP_URL };
        Kakao.Share.sendDefault({
          objectType: 'feed',
          content: { title: lang === 'ko' ? '포즈팝 PosePop' : 'PosePop', description: t('shareText'), imageUrl: APP_URL + 'og-image.png', imageWidth: 1200, imageHeight: 630, link },
          buttons: [{ title: lang === 'ko' ? '포즈팝 열기' : 'Open PosePop', link }],
        });
        return;
      } catch (e) { console.warn(e); }
    }
    prepKakao();
    const data = { title: lang === 'ko' ? '포즈팝 PosePop' : 'PosePop', text: t('shareText'), url: APP_URL };
    if (navigator.share) { try { await navigator.share(data); } catch { /* 닫음 */ } return; }
    try { await navigator.clipboard.writeText(`${t('shareText')} ${APP_URL}`); toast(t('linkCopied')); } catch { prompt('', APP_URL); }
  };
  $('#btnAppQR').onclick = () => { drawQR(APP_URL, $('#appQr')); $('#appQrDlg').showModal(); };
  $('#btnAppQrClose').onclick = () => $('#appQrDlg').close();   // 프린터 버튼: 바로 4×6 인화 만들기
  $('#btnSettingsClose').onclick = () => $('#settingsDlg').close();
  $('#btnCombineHome').onclick = () => { $('#settingsDlg').close(); openCombine('none'); };
  $('#btnCombineFromResult').onclick = () => openCombine('left');

  // ---------- 4. 소품 조정 ----------
  const edit = { i: 0, sel: 0, pointers: new Map(), start: null };
  const ecv = $('#editCanvas'), ectx = ecv.getContext('2d');
  function openEdit(i) { edit.i = i; edit.sel = 0; history.pushState({ s: 'edit' }, ''); show('edit'); renderEdit(); }
  function renderEdit() {
    const s = shots[edit.i]; if (!s) return;
    ectx.drawImage(s.photo, 0, 0);
    drawProps(ectx, s.props, CUT_W, CUT_H);
    const pr = s.props[edit.sel];
    if (pr) {
      const def = PROPS[pr.p], w = pr.w * CUT_W, h = w * def.h / def.w;
      ectx.save(); ectx.translate(pr.x * CUT_W, pr.y * CUT_H); ectx.rotate((pr.r || 0) * Math.PI / 180);
      ectx.setLineDash([16, 12]); ectx.lineWidth = 5; ectx.strokeStyle = '#fff'; ectx.strokeRect(-w / 2 - 10, -h / 2 - 10, w + 20, h + 20);
      ectx.setLineDash([16, 12]); ectx.lineDashOffset = 14; ectx.strokeStyle = '#f4877f'; ectx.strokeRect(-w / 2 - 10, -h / 2 - 10, w + 20, h + 20);
      ectx.restore();
    }
  }
  function toCut(e) {
    const r = ecv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  }
  function hitTest(pt) {
    const props = shots[edit.i].props;
    for (let k = props.length - 1; k >= 0; k--) {
      const pr = props[k], def = PROPS[pr.p];
      const w = pr.w * CUT_W, h = w * def.h / def.w;
      let dx = (pt.x - pr.x) * CUT_W, dy = (pt.y - pr.y) * CUT_H;
      const a = -(pr.r || 0) * Math.PI / 180;
      const rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(rx) <= w / 2 + 30 && Math.abs(ry) <= h / 2 + 30) return k;
    }
    return -1;
  }
  function gestureStart() {
    const pr = shots[edit.i].props[edit.sel]; if (!pr) { edit.start = null; return; }
    const pts = [...edit.pointers.values()];
    edit.start = { pr: { ...pr }, pts: pts.map((p) => ({ ...p })) };
  }
  ecv.addEventListener('pointerdown', (e) => {
    ecv.setPointerCapture(e.pointerId);
    const pt = toCut(e);
    if (edit.pointers.size === 0) { const k = hitTest(pt); if (k >= 0) edit.sel = k; }
    edit.pointers.set(e.pointerId, pt);
    gestureStart(); renderEdit();
  });
  ecv.addEventListener('pointermove', (e) => {
    if (!edit.pointers.has(e.pointerId) || !edit.start) return;
    edit.pointers.set(e.pointerId, toCut(e));
    const pr = shots[edit.i].props[edit.sel]; const st = edit.start; const now = [...edit.pointers.values()];
    if (now.length === 1 && st.pts.length === 1) {
      pr.x = st.pr.x + (now[0].x - st.pts[0].x); pr.y = st.pr.y + (now[0].y - st.pts[0].y);
    } else if (now.length >= 2 && st.pts.length >= 2) {
      const vec = (a, b) => ({ x: (b.x - a.x) * CUT_W, y: (b.y - a.y) * CUT_H });
      const v0 = vec(st.pts[0], st.pts[1]), v1 = vec(now[0], now[1]);
      const d0 = Math.hypot(v0.x, v0.y) || 1, d1 = Math.hypot(v1.x, v1.y);
      pr.w = Math.min(1.4, Math.max(0.04, st.pr.w * d1 / d0));
      pr.r = (st.pr.r || 0) + (Math.atan2(v1.y, v1.x) - Math.atan2(v0.y, v0.x)) * 180 / Math.PI;
      const m0 = { x: (st.pts[0].x + st.pts[1].x) / 2, y: (st.pts[0].y + st.pts[1].y) / 2 };
      const m1 = { x: (now[0].x + now[1].x) / 2, y: (now[0].y + now[1].y) / 2 };
      pr.x = st.pr.x + (m1.x - m0.x); pr.y = st.pr.y + (m1.y - m0.y);
    }
    pr.x = Math.min(1.1, Math.max(-0.1, pr.x)); pr.y = Math.min(1.1, Math.max(-0.1, pr.y));
    renderEdit();
  });
  const endPointer = (e) => { edit.pointers.delete(e.pointerId); gestureStart(); };
  ecv.addEventListener('pointerup', endPointer);
  ecv.addEventListener('pointercancel', endPointer);
  $$('[data-edit]').forEach((b) => b.addEventListener('click', () => {
    const s = shots[edit.i]; const pr = s.props[edit.sel];
    switch (b.dataset.edit) {
      case 'smaller': if (pr) pr.w = Math.max(0.04, pr.w / 1.12); break;
      case 'bigger': if (pr) pr.w = Math.min(1.4, pr.w * 1.12); break;
      case 'rotL': if (pr) pr.r = (pr.r || 0) - 8; break;
      case 'rotR': if (pr) pr.r = (pr.r || 0) + 8; break;
      case 'reset': s.props = clone(baseProps(edit.i)); edit.sel = 0; break;
    }
    renderEdit();
  }));
  $('#btnEditDone').onclick = () => history.back();

  // ---------- 원격 화면 보기 (보기 전용) ----------
  const remote = { active: false, ws: null, room: null, peers: new Map(), stream: null, retry: null };
  function randomCode() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = '';
    const r = crypto.getRandomValues(new Uint8Array(6)); r.forEach((n) => { s += A[n % A.length]; });
    return s;
  }
  function viewerURL() { return new URL('viewer.html?room=' + remote.room, location.href).href; }
  function drawQR(text, cv = $('#qr')) {
    const m = window.PosePopQR(text), n = m.length, c = cv.getContext('2d');
    const q = 4, size = n + q * 2, s = Math.floor(cv.width / size), off = Math.floor((cv.width - s * size) / 2);
    c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = INK;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x]) c.fillRect(off + (x + q) * s, off + (y + q) * s, s, s);
  }
  function openRemote() {
    const dlg = $('#remoteDlg');
    if (!CFG.signalUrl) {
      $('#remoteBody').hidden = true; $('#remoteStatus').textContent = t('remoteNeedSetup');
      dlg.showModal(); return;
    }
    $('#remoteBody').hidden = false;
    if (!remote.active) startRemote();
    drawQR(viewerURL()); $('#roomCode').textContent = remote.room;
    updateRemoteStatus(); dlg.showModal();
  }
  function startRemote() {
    remote.active = true;
    remote.room = remote.room || randomCode();
    remote.stream = remote.stream || preview.captureStream(15);
    connectSignal();
  }
  function connectSignal() {
    clearTimeout(remote.retry);
    const base = CFG.signalUrl.replace(/\/$/, '').replace(/^http/, 'ws');
    const ws = new WebSocket(`${base}/room/${remote.room}?role=host`);
    remote.ws = ws;
    ws.onopen = updateRemoteStatus;
    ws.onmessage = async (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type === 'welcome') { for (const p of m.peers || []) if (p.role === 'viewer') offerTo(p.id); sendRemoteState(); }
      else if (m.type === 'join' && m.role === 'viewer') { offerTo(m.id); sendRemoteState(); }
      else if (m.type === 'cmd') remoteCommand(m.cmd);
      else if (m.type === 'hello') offerTo(m.from);
      else if (m.type === 'leave') closePeer(m.id);
      else if (m.type === 'answer') { const pc = remote.peers.get(m.from); if (pc) await pc.setRemoteDescription(m.sdp).catch(console.warn); }
      else if (m.type === 'ice') { const pc = remote.peers.get(m.from); if (pc && m.candidate) await pc.addIceCandidate(m.candidate).catch(() => {}); }
      updateRemoteStatus();
    };
    ws.onclose = () => { if (remote.ws === ws && remote.active) { updateRemoteStatus(); remote.retry = setTimeout(connectSignal, 2500); } };
  }
  const sendSignal = (o) => { if (remote.ws && remote.ws.readyState === 1) remote.ws.send(JSON.stringify(o)); };
  // 보는 폰에 지금 상태 알려주기 (촬영 시작 버튼을 켜고 끄는 데 쓴다)
  function sendRemoteState() { if (remote.active) sendSignal({ type: 'state', screen, shooting }); }
  // 보는 폰에서 온 명령: 촬영 시작 / 중지
  function remoteCommand(cmd) {
    if (screen !== 'camera') { sendRemoteState(); return; }
    if (cmd === 'start' && !shooting) runSession();
    else if (cmd === 'stop' && shooting) abortShoot = true;
  }
  async function offerTo(id) {
    closePeer(id);
    const pc = new RTCPeerConnection({ iceServers: ICE });
    remote.peers.set(id, pc);
    remote.stream.getTracks().forEach((tr) => {
      const sender = pc.addTrack(tr, remote.stream);
      try {   // 화질을 너무 낮추지 않도록
        const prm = sender.getParameters(); prm.encodings = prm.encodings && prm.encodings.length ? prm.encodings : [{}];
        prm.encodings[0].maxBitrate = 2500000; prm.degradationPreference = 'maintain-resolution';
        sender.setParameters(prm).catch(() => {});
      } catch { /* 지원 안 함 */ }
    });
    pc.onicecandidate = (e) => { if (e.candidate) sendSignal({ type: 'ice', to: id, candidate: e.candidate }); };
    pc.onconnectionstatechange = () => {
      if (['failed', 'closed'].includes(pc.connectionState)) closePeer(id);
      updateRemoteStatus();
    };
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    sendSignal({ type: 'offer', to: id, sdp: pc.localDescription });
  }
  function closePeer(id) { const pc = remote.peers.get(id); if (pc) { try { pc.close(); } catch { /* 이미 닫힘 */ } remote.peers.delete(id); } }
  function updateRemoteStatus() {
    const el = $('#remoteStatus'); if (!el || !CFG.signalUrl) return;
    if (!remote.active) { el.textContent = ''; return; }
    const n = [...remote.peers.values()].filter((pc) => pc.connectionState === 'connected').length;
    el.textContent = !remote.ws || remote.ws.readyState !== 1 ? t('remoteReconnect') : n ? t('remoteConnected', n) : t('remoteWaiting');
    if (!duo.on) $('#btnRemote').textContent = n ? t('remoteLinkedBtn') : t('connect');
  }
  setInterval(updateRemoteStatus, 1500);

  // ---------- 멀리 있는 친구와 같이 찍기 (두 폰 영상을 나란히, 사진은 각자 원본을 주고받아 합치기) ----------
  // 방장(링크를 만든 사람)은 왼쪽, 친구는 오른쪽. 두 폰의 네컷이 똑같이 만들어진다.
  // 연결 정보는 원격제어와 같은 Cloudflare 중계 서버로, 영상·사진은 폰끼리 직접(WebRTC) 주고받는다.
  const duo = { mic: null, micOn: true, micReady: null, raudio: null, follow: null, pendingTheme: null, on: false, host: false, code: null, ws: null, pc: null, dc: null, peerId: null, retry: null,
    rvideo: null, peerFacing: 'user', linked: false, applying: false, iceQ: [], recv: {}, photos: [{}, {}, {}, {}] };
  function duoURL() { return new URL('index.html?duo=' + duo.code, location.href).href; }
  function duoSend(o) { if (duo.dc && duo.dc.readyState === 'open') { try { duo.dc.send(JSON.stringify(o)); } catch (e) { console.warn('duo send', e); } } }
  function duoSignal(o) { if (duo.ws && duo.ws.readyState === 1) duo.ws.send(JSON.stringify(o)); }
  function openDuo() {
    $('#remoteDlg').close();
    if (!CFG.signalUrl) { toast(t('duoNoServer')); return; }
    if (!duo.on) { duo.host = true; duo.code = randomCode(); duoStart(); }
    drawQR(duoURL(), $('#duoQr')); $('#duoCode').textContent = duo.code;
    updateDuoStatus(); $('#duoDlg').showModal();
  }
  async function joinDuo(code) {
    duo.host = false; duo.code = code;
    duo.applying = true; await chooseTheme(THEMES[0]); duo.applying = false;
    if (!CFG.signalUrl) { toast(t('duoNoServer')); return; }
    toast(t('duoConnecting'));
    duoStart();
  }
  function duoStart() {
    duo.on = true; updateMicBtn(); duoAfterShow(screen); updateStartButton();
    if (!duo.rvideo) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', ''); duo.rvideo = v; }
    duoConnect();
  }
  function duoConnect() {
    clearTimeout(duo.retry);
    const base = CFG.signalUrl.replace(/\/$/, '').replace(/^http/, 'ws');
    const ws = new WebSocket(`${base}/room/D${duo.code}?role=${duo.host ? 'host' : 'viewer'}`);
    duo.ws = ws;
    ws.onmessage = async (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type === 'welcome') {
        if (!duo.host) { const h = (m.peers || []).find((p) => p.role === 'host'); if (h) duoSignal({ type: 'hello', to: h.id }); }
      } else if (m.type === 'join') {
        if (!duo.host && m.role === 'host') duoSignal({ type: 'hello', to: m.id });   // 친구가 hello를 보내면 방장이 연결을 건다
      } else if (m.type === 'hello' && duo.host) duoPeer(m.from, true);
      else if (m.type === 'leave' && m.id === duo.peerId) { endDuo(true); toast(t('duoSolo')); }
      else if (m.type === 'offer' && !duo.host) {
        for (let k = 0; k < 50 && !(stream && stream.getVideoTracks()[0]); k++) await sleep(100);   // 내 카메라가 켜진 뒤에 답하기
        await duoMic();
        duoPeer(m.from, false);
        await duo.pc.setRemoteDescription(m.sdp);
        duoAddTracks();
        const ans = await duo.pc.createAnswer(); await duo.pc.setLocalDescription(ans);
        duoSignal({ type: 'answer', to: m.from, sdp: duo.pc.localDescription });
        duoFlushIce();
      } else if (m.type === 'answer' && duo.host && duo.pc && m.from === duo.peerId) {
        await duo.pc.setRemoteDescription(m.sdp).catch(console.warn); duoFlushIce();
      } else if (m.type === 'ice' && duo.pc && m.from === duo.peerId && m.candidate) {
        if (duo.pc.remoteDescription) duo.pc.addIceCandidate(m.candidate).catch(() => {}); else duo.iceQ.push(m.candidate);
      }
      updateDuoStatus();
    };
    ws.onclose = () => { if (duo.ws === ws && duo.on) duo.retry = setTimeout(duoConnect, 2500); };
  }
  function duoFlushIce() { const q = duo.iceQ; duo.iceQ = []; q.forEach((c) => duo.pc.addIceCandidate(c).catch(() => {})); }
  function duoAddTracks() {
    const tr = stream && stream.getVideoTracks()[0];
    if (tr && duo.pc && !duo.pc.getSenders().some((s) => s.track && s.track.kind === 'video')) duo.pc.addTrack(tr, stream);
    const au = duo.mic && duo.mic.getAudioTracks()[0];
    if (au && duo.pc && !duo.pc.getSenders().some((s) => s.track && s.track.kind === 'audio')) duo.pc.addTrack(au, duo.mic);
  }
  function duoSwapTrack() {   // 카메라를 다시 켜거나 앞·뒤를 바꾸면 친구에게 가는 영상도 바꿔 끼우기
    if (!duo.pc || !stream) return;
    const tr = stream.getVideoTracks()[0];
    const s = duo.pc.getSenders().find((x) => x.track ? x.track.kind === 'video' : false) ||
      duo.pc.getTransceivers().map((x) => x.sender).find((x) => !x.track);
    if (s && tr) s.replaceTrack(tr).catch(() => {}); else duoAddTracks();
    duoSend({ t: 'facing', facing });
  }
  async function duoPeer(id, offer) {
    duoClosePeer();
    duo.peerId = id; duo.iceQ = [];
    const pc = new RTCPeerConnection({ iceServers: ICE });
    duo.pc = pc;
    pc.onicecandidate = (e) => { if (e.candidate) duoSignal({ type: 'ice', to: id, candidate: e.candidate }); };
    pc.ontrack = (e) => {
      if (e.track.kind === 'audio') {   // 친구 목소리
        if (!duo.raudio) { duo.raudio = new Audio(); duo.raudio.autoplay = true; duo.raudio.setAttribute('playsinline', ''); }
        duo.raudio.srcObject = new MediaStream([e.track]); duo.raudio.play().catch(() => {});
        return;
      }
      duo.rvideo.srcObject = new MediaStream([e.track]); duo.rvideo.play().catch(() => {});
    };
    pc.onconnectionstatechange = () => {
      if (pc !== duo.pc) return;
      const was = duo.linked; duo.linked = pc.connectionState === 'connected';
      if (['failed', 'closed', 'disconnected'].includes(pc.connectionState) && was) {
        toast(t('duoLost'));
        clearTimeout(duo.lostTimer);
        duo.lostTimer = setTimeout(() => { if (duo.on && !duo.linked) { endDuo(true); toast(t('duoSolo')); } }, 15000);
      }
      if (duo.linked) clearTimeout(duo.lostTimer);
      updateDuoStatus();
    };
    const wire = (dc) => {
      duo.dc = dc;
      dc.onopen = () => {
        duoSend({ t: 'facing', facing });
        if (duo.host) duoSend({ t: 'theme', id: theme.id, cuts: theme.cuts });
        toast(t('duoJoined')); updateDuoStatus();
        if ($('#duoDlg').open && duo.host) $('#duoDlg').close();
      };
      dc.onmessage = (ev) => duoMessage(ev.data);
    };
    if (offer) {
      wire(pc.createDataChannel('duo'));
      await duoMic();
      if (pc !== duo.pc) return;
      duoAddTracks();
      if (!pc.getSenders().some((s) => s.track && s.track.kind === 'audio')) pc.addTransceiver('audio', { direction: 'recvonly' });
      if (!pc.getSenders().length) pc.addTransceiver('video', { direction: 'sendrecv' });
      const o = await pc.createOffer(); await pc.setLocalDescription(o);
      duoSignal({ type: 'offer', to: id, sdp: pc.localDescription });
    } else pc.ondatachannel = (e) => wire(e.channel);
  }
  function duoClosePeer() {
    if (duo.pc) { try { duo.pc.close(); } catch { /* 이미 닫힘 */ } }
    duo.pc = null; duo.dc = null; duo.linked = false;
    if (duo.rvideo) duo.rvideo.srcObject = null;
  }
  function duoDrop() { duoClosePeer(); duo.peerId = null; updateDuoStatus(); }
  function endDuo(quiet) {
    if (duo.host && !quiet) duoSend({ t: 'end' });
    clearTimeout(duo.lostTimer);
    duo.on = false; clearTimeout(duo.retry);
    if (duo.mic) duo.mic.getTracks().forEach((tr) => tr.stop());
    duo.mic = null; duo.micReady = null; duo.pendingTheme = null; duo.follow = null;
    if (duo.raudio) duo.raudio.srcObject = null;
    updateMicBtn(); duoAfterShow(screen); updateStartButton();
    duoClosePeer();
    if (duo.ws) { try { duo.ws.close(); } catch { /* 무시 */ } }
    duo.ws = null; duo.code = null;
    if ($('#duoDlg').open) $('#duoDlg').close(); updateDuoStatus();
  }
  // 방장 화면이 바뀌면 친구도 따라가기 (저장 전 결과가 있으면 '따라가기' 버튼으로)
  function duoAfterShow(name) {
    if (name === 'home' && duo.on && duo.host && !duo.linked) { endDuo(true); toast(t('duoAutoEnd')); return; }
    if (duo.on && duo.host && ['camera', 'result'].includes(name)) duoSend({ t: 'screen', s: name });
    document.body.classList.toggle('duo-guest', duo.on && !duo.host);
    const f = $('#btnFollow'); if (f && name !== 'result') f.hidden = true;
    const l = $('#btnDuoLeave'); if (l) l.hidden = !(duo.on && !duo.host);
  }
  function duoFollowScreen(s) {
    if (shooting) return;
    if (s === 'camera' && screen !== 'camera') {
      history.replaceState({ s: 'camera' }, ''); show('camera');
    } else if (s === 'result' && screen !== 'result' && shots.every(Boolean)) {
      buildResult().then(() => { history.replaceState({ s: 'result' }, ''); show('result'); });
    }
  }
  function duoSaved() {
    if (!duo.on) return;
    if (duo.host) duoSend({ t: 'saved' }); else duoSend({ t: 'gsaved' });
  }
  function duoAskSave() {   // 친구 폰: 방장이 저장하면 저장 창 (아이폰은 사람이 직접 눌러야 저장돼서 버튼 하나로)
    const dlg = $('#leaveDlg');
    $('#leaveTitle').textContent = t('duoSavePrompt'); $('#leaveBody').textContent = '';
    const stay = $('#leaveStay'), go = $('#leaveGo');
    stay.textContent = t('later'); go.textContent = t('duoSaveNow');
    stay.onclick = () => dlg.close();
    go.onclick = () => { dlg.close(); shareFile(false); };
    if (!dlg.open) dlg.showModal();
  }
  // 방장: 친구가 저장하기 전에 새 테마로 넘어가려 하면 묻기
  function duoGate(next) {
    if (!(duo.on && duo.host && duo.linked && duo.hasResult && !duo.guestSaved)) { next(); return; }
    const dlg = $('#leaveDlg');
    $('#leaveTitle').textContent = t('guestNotSaved'); $('#leaveBody').textContent = t('guestNotSavedBody');
    const stay = $('#leaveStay'), go = $('#leaveGo');
    stay.textContent = t('waitFriend'); go.textContent = t('goAnyway');
    stay.onclick = () => dlg.close();
    go.onclick = () => { dlg.close(); duo.hasResult = false; next(); };
    if (!dlg.open) dlg.showModal();
  }
  function duoShowFollow() {
    if (screen !== 'result') return;
    const f = $('#btnFollow'); f.textContent = t('duoFollow'); f.hidden = false; toast(t('duoMoved'));
  }
  async function duoDoFollow() {
    $('#btnFollow').hidden = true;
    if (duo.pendingTheme) { await duoApplyTheme(duo.pendingTheme); return; }
    duo.follow = null; history.replaceState({ s: 'camera' }, ''); show('camera');
  }
  // ---- 음성 대화: 울림 없애는 처리를 켠 마이크를 따로 연다 ----
  function duoMic() {
    if (duo.micReady) return duo.micReady;
    duo.micReady = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false })
      .then((s) => { duo.mic = s; s.getAudioTracks().forEach((tr) => { tr.enabled = duo.micOn; }); updateMicBtn(); })
      .catch((e) => { console.warn('duo mic', e); toast(t('micDenied2')); });
    return duo.micReady;
  }
  function toggleMic() {
    duo.micOn = !duo.micOn;
    if (duo.mic) duo.mic.getAudioTracks().forEach((tr) => { tr.enabled = duo.micOn; });
    updateMicBtn(); toast(t(duo.micOn ? 'micOn' : 'micOff'));
  }
  function updateMicBtn() {
    const b = $('#btnMic'); if (!b) return;
    b.hidden = !duo.on; b.classList.toggle('off', !duo.micOn);
    b.setAttribute('aria-label', t(duo.micOn ? 'micOn' : 'micOff'));
  }
  function leaveDuoAsk() {   // 앱 안의 확인 창으로 묻기
    const dlg = $('#leaveDlg');
    $('#leaveTitle').textContent = t('duoLeaveAsk'); $('#leaveBody').textContent = '';
    const stay = $('#leaveStay'), go = $('#leaveGo');
    stay.textContent = t('leaveStay'); go.textContent = t('duoLeave');
    stay.onclick = () => dlg.close();
    go.onclick = () => { dlg.close(); if (duo.host) endDuo(); else { duoSend({ t: 'bye' }); endDuo(true); } toast(t('duoEnded')); };
    if (!dlg.open) dlg.showModal();
  }
  async function duoApplyTheme(m) {
    const th = THEMES.find((x) => x.id === m.id); if (!th) return;
    duo.pendingTheme = null;
    duo.applying = true; await chooseTheme(th); duo.applying = false;
    if (m.cuts) { theme = { ...theme, cuts: m.cuts }; renderSlots(); }   // 랜덤 소품도 똑같이
  }
  async function duoMessage(raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'facing') duo.peerFacing = m.facing;
    else if (m.t === 'look' && !duo.host) {   // 방장 꾸미기 그대로
      photoFilter = m.filter || 'none'; customTitle = m.caption || '';
      if (m.frameColor) frameColor = m.frameColor;
      if (m.frameBg) frameBgs[theme.id] = m.frameBg;
      if (Array.isArray(m.props)) m.props.forEach((p, i) => { if (p && shots[i]) shots[i].props = p; });
      if (m.bg === 'remove' && seg.state !== 'ready') await loadSegmenter();
      bgMode = m.bg === 'remove' && seg.state === 'ready' ? 'remove' : 'keep';
      if (screen === 'result' && shots.every(Boolean)) await buildResult();
    } else if (m.t === 'screen' && !duo.host) duoFollowScreen(m.s);
    else if (m.t === 'saved' && !duo.host) { if (!stripSaved && screen === 'result') duoAskSave(); }
    else if (m.t === 'gsaved' && duo.host) { duo.guestSaved = true; toast(t('guestSavedOk')); }
    else if (m.t === 'bye') { endDuo(true); toast(t('duoSolo')); }
    else if (m.t === 'end' && !duo.host) { endDuo(true); toast(t('duoEnded')); }
    else if (m.t === 'theme') {
      const th = THEMES.find((x) => x.id === m.id); if (!th) return;
      if (shooting) { duo.pendingTheme = m; return; }
      await duoApplyTheme(m);
    } else if (m.t === 'start') {
      if (shooting) return;
      if (duo.pendingTheme) await duoApplyTheme(duo.pendingTheme);
      if (screen !== 'camera') { history.pushState({ s: 'camera' }, ''); show('camera'); }
      if (Array.isArray(m.list) && m.list.length) pendingIndices = m.list.slice();
      runSession();
    } else if (m.t === 'stop') { if (shooting) abortShoot = true; }
    else if (m.t === 'ph') {   // 친구가 보낸 원본 사진 조각
      const key = m.i + ':' + m.id; const r = duo.recv[key] || (duo.recv[key] = []);
      r[m.k] = m.d;
      if (r.filter(Boolean).length === m.n) {
        delete duo.recv[key];
        const im = new Image();
        im.onload = async () => {
          const c = document.createElement('canvas'); c.width = CUT_W; c.height = CUT_H; c.getContext('2d').drawImage(im, 0, 0, CUT_W, CUT_H);
          duo.photos[m.i] = { ...(duo.photos[m.i] || {}), theirs: c, real: true };
          duoCompose(m.i); renderSlots();
          if (screen === 'result' && shots.every(Boolean)) await buildResult();
        };
        im.src = r.join('');
      }
    }
  }
  // 소품 짝: 왼쪽 사람은 그 컷 소품, 오른쪽 사람은 다음 컷 소품. 반쪽 화면 기준으로 옮겨 놓기
  function duoProps(i, side) {
    // 얼굴 둘레 소품은 반쪽 가운데로 옮기고, 화면 구석 소품(선물 상자·눈사람 등)은 그 사람 칸 구석으로 줄여 넣기
    const sh = (list, dx) => (list || []).map((p) => (p.x > 0.3 && p.x < 0.7)
      ? { ...p, x: p.x + dx }
      : { ...p, x: 0.5 + dx + (p.x - 0.5) * 0.5, w: p.w * 0.75 });
    return side === 'L' ? sh(theme.cuts[i], -0.25) : side === 'R' ? sh(theme.cuts[(i + 1) % 4], 0.25)
      : sh(theme.cuts[i], -0.25).concat(sh(theme.cuts[(i + 1) % 4], 0.25));
  }
  // 한 사람 영상(또는 사진)을 반쪽 칸에 가운데 맞춰 채우기
  function drawHalf(ctx, src, sw0, sh0, mirror, x, W, H) {
    if (!sw0) return false;
    const [sx, sy, sw, sh] = coverRect(sw0, sh0, (W / 2) / H);
    ctx.save(); ctx.beginPath(); ctx.rect(x, 0, W / 2, H); ctx.clip();
    if (mirror) { ctx.translate(x + W / 2, 0); ctx.scale(-1, 1); ctx.drawImage(src, sx, sy, sw, sh, 0, 0, W / 2, H); }
    else ctx.drawImage(src, sx, sy, sw, sh, x, 0, W / 2, H);
    ctx.restore(); return true;
  }
  function drawDuo(ctx, W, H, idx) {
    ctx.fillStyle = theme.plain ? '#efe6f3' : theme.bg; ctx.fillRect(0, 0, W, H);
    const meX = duo.host ? 0 : W / 2, youX = duo.host ? W / 2 : 0;
    const ok = drawHalf(ctx, video, video.videoWidth, video.videoHeight, facing === 'user', meX, W, H);
    const rv = duo.rvideo, has = duo.linked && rv && rv.videoWidth;
    if (has) drawHalf(ctx, rv, rv.videoWidth, rv.videoHeight, duo.peerFacing === 'user', youX, W, H);
    else {
      ctx.fillStyle = 'rgba(74,63,85,.55)'; ctx.fillRect(youX, 0, W / 2, H);
      ctx.font = `400 22px ${FONT}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t(duo.pc ? 'duoConnecting' : 'duoWaiting'), youX + W / 4, H / 2 - (duo.host ? 30 : 0));
    }
    ctx.fillStyle = '#fff'; ctx.fillRect(W / 2 - 2, 0, 4, H);
    drawProps(ctx, has ? duoProps(idx) : duoProps(idx, duo.host ? 'L' : 'R'), W, H);   // 친구가 오기 전에는 내 소품만
    // 이름표
    ctx.save(); ctx.font = `400 20px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [x, s] of [[meX, t('duoMe')], [youX, t('duoFriend')]]) {
      const tw = ctx.measureText(s).width + 28, cx = x + W / 4;
      ctx.fillStyle = 'rgba(42,35,64,.55)'; roundRect(ctx, cx - tw / 2, H - 52, tw, 34, 17); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(s, cx, H - 35);
    }
    const st = duo.linked ? t('duoLinked') : t(duo.pc ? 'duoConnecting' : 'duoWaiting');
    const sw = ctx.measureText(st).width + 30;
    ctx.fillStyle = duo.linked ? 'rgba(226,247,234,.95)' : 'rgba(255,255,255,.9)'; roundRect(ctx, W - sw - 14, 14, sw, 38, 19); ctx.fill();
    ctx.fillStyle = duo.linked ? '#2f9a5c' : INK; ctx.fillText(st, W - sw / 2 - 14, 33);
    ctx.restore();
    return ok;
  }
  // 두 사람 사진을 반반으로 합친 한 컷 (배경 지우기를 켜면 가운데 선과 각자 배경이 사라져 한 장면이 된다)
  function duoCompose(i) {
    const p = duo.photos[i]; if (!p.mine) return;
    const left = duo.host ? p.mine : p.theirs, right = duo.host ? p.theirs : p.mine;
    const c = document.createElement('canvas'); c.width = CUT_W; c.height = CUT_H; const x = c.getContext('2d');
    x.fillStyle = theme.plain ? '#efe6f3' : theme.bg; x.fillRect(0, 0, CUT_W, CUT_H);
    if (left) drawHalf(x, left, CUT_W, CUT_H, false, 0, CUT_W, CUT_H);
    if (right) drawHalf(x, right, CUT_W, CUT_H, false, CUT_W / 2, CUT_W, CUT_H);
    x.fillStyle = '#fff'; x.fillRect(CUT_W / 2 - 3, 0, 6, CUT_H);
    shots[i] = { photo: c, props: duoProps(i) };
  }
  function duoCapture(i) {
    const mine = document.createElement('canvas'); mine.width = CUT_W; mine.height = CUT_H;
    drawVideo(mine.getContext('2d'), CUT_W, CUT_H);
    // 친구 사진이 오기 전까지는 받은 영상의 같은 순간 화면으로 채워 둔다
    let theirs = null; const rv = duo.rvideo;
    if (duo.linked && rv && rv.videoWidth) {
      theirs = document.createElement('canvas'); theirs.width = CUT_W; theirs.height = CUT_H;
      const tx = theirs.getContext('2d'), [sx, sy, sw, sh] = coverRect(rv.videoWidth, rv.videoHeight, CUT_W / CUT_H);
      tx.save(); if (duo.peerFacing === 'user') { tx.translate(CUT_W, 0); tx.scale(-1, 1); }
      tx.drawImage(rv, sx, sy, sw, sh, 0, 0, CUT_W, CUT_H); tx.restore();
    }
    const prev = duo.photos[i] || {};
    duo.photos[i] = prev.real ? { mine, theirs: prev.theirs, real: true } : { mine, theirs, real: false };   // 친구 사진이 먼저 왔으면 그대로
    duoCompose(i);
    overlay.flash = performance.now() + 350;
    shutterSound();
    // 내 원본 사진을 친구에게 (조각내서)
    if (duo.dc && duo.dc.readyState === 'open') {
      const url = mine.toDataURL('image/jpeg', 0.86), N = 16000, n = Math.ceil(url.length / N), id = Date.now().toString(36);
      for (let k = 0; k < n; k++) duoSend({ t: 'ph', i, id, k, n, d: url.slice(k * N, (k + 1) * N) });
    }
  }
  function updateDuoStatus() {
    if (typeof updateStartButton === 'function' && $('#btnBack')) { const b = $('#btnBack'), want = duo.on && !duo.host ? t('hostPicks') : t('back'); if (b.textContent !== want) updateStartButton(); }
    const el = $('#duoStatus'); if (!el) return;
    el.textContent = !duo.on ? '' : duo.linked ? t('duoLinked') : t(duo.pc ? 'duoConnecting' : 'duoWaiting');
  }
  async function duoShare() {
    const url = duoURL();
    try { if (navigator.share) { await navigator.share({ title: 'PosePop', text: t('duoShareText'), url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(url); toast(url); } catch { toast(url); }
  }

  // ---------- 뒤로 가기 (뒤로 버튼 · 사파리 뒤로 · 스와이프 모두 여기로) ----------
  let skipConfirm = false;
  function needLeaveAsk() {
    return !skipConfirm && shots.some(Boolean) && !(screen === 'result' && stripSaved);
  }
  // 앱 안에서 띄우는 확인 창 (아이폰 기본 알림창 대신)
  function askLeave() {
    const dlg = $('#leaveDlg');
    const unsaved = screen === 'result';
    $('#leaveTitle').textContent = t(unsaved ? 'unsavedTitle' : 'leaveTitle');
    $('#leaveBody').textContent = t(unsaved ? 'unsavedBody' : 'leaveBody');
    const stay = $('#leaveStay'), go = $('#leaveGo');
    stay.textContent = t(unsaved ? 'unsavedSave' : 'leaveStay');
    go.textContent = t(unsaved ? 'unsavedGo' : 'leaveGo');
    stay.onclick = () => { dlg.close(); if (unsaved) shareFile(false); };
    go.onclick = () => { dlg.close(); skipConfirm = true; history.back(); };
    if (!dlg.open) dlg.showModal();
  }
  window.addEventListener('popstate', async (e) => {
    const target = (e.state && e.state.s) || 'home';
    if (duo.on && !duo.host && screen !== 'combine') {   // 같이 찍는 친구: 방장이 진행하니 제자리에
      history.pushState({ s: screen }, ''); toast(t('hostLeads')); return;
    }
    if (screen === 'edit') { await buildResult(); show('result'); return; }
    if (screen === 'combine') { show(target === 'result' && shots.every(Boolean) ? 'result' : 'home'); return; }
    if (target === 'home' && screen !== 'home') {
      if (shooting) { history.pushState({ s: screen }, ''); return; }
      if (needLeaveAsk()) {
        history.pushState({ s: screen }, '');   // 일단 제자리에 두고, 앱 안의 확인 창으로 묻기
        askLeave();
        return;
      }
      skipConfirm = false;
      shots = [null, null, null, null]; pendingIndices = [0, 1, 2, 3];
      show('home');
    }
  });

  // 오른쪽으로 밀어서 뒤로 가기 (촬영 화면 → 테마, 소품 조정 → 결과)
  const swipe = { on: false, x0: 0, y0: 0, t0: 0, dx: 0, el: null, decided: false };
  const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || shooting || $('#remoteDlg').open) return;
    if (screen !== 'camera' && screen !== 'edit' && screen !== 'combine' && screen !== 'result') return;
    if (e.target.closest('#editCanvas, select, .colors')) return;
    const x = e.touches[0].clientX;
    if (!standalone && x < 24) return;   // 사파리 자체 뒤로 스와이프와 겹치지 않게
    Object.assign(swipe, { on: true, x0: x, y0: e.touches[0].clientY, t0: performance.now(), dx: 0, el: $('#' + screen), decided: false });
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!swipe.on) return;
    const dx = e.touches[0].clientX - swipe.x0, dy = e.touches[0].clientY - swipe.y0;
    if (!swipe.decided) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      swipe.decided = true;
      if (Math.abs(dy) > Math.abs(dx) || dx < 0) { swipe.on = false; return; }   // 세로 스크롤은 그대로
    }
    e.preventDefault();   // 브라우저 자체 뒤로 가기와 겹치지 않게
    swipe.dx = Math.max(0, dx);
    swipe.el.style.transition = 'none';
    swipe.el.style.transform = `translateX(${swipe.dx}px)`;
    swipe.el.style.opacity = String(1 - Math.min(0.5, swipe.dx / 600));
  }, { passive: false });
  const swipeEnd = () => {
    if (!swipe.on) return;
    swipe.on = false;
    const el = swipe.el, v = swipe.dx / Math.max(1, performance.now() - swipe.t0);
    const go = swipe.dx > 90 || (swipe.dx > 40 && v > 0.5);
    el.style.transition = 'transform .18s ease-out, opacity .18s ease-out';
    if (go && (screen === 'camera' || screen === 'result') && needLeaveAsk()) {   // 사진이 사라질 땐 화면은 제자리, 확인 창 먼저
      el.style.transform = ''; el.style.opacity = '';
      askLeave();
      return;
    }
    if (go) {
      el.style.transform = 'translateX(100%)'; el.style.opacity = '0';
      setTimeout(() => { el.style.transition = 'none'; el.style.transform = ''; el.style.opacity = ''; history.back(); }, 180);
    } else { el.style.transform = ''; el.style.opacity = ''; }
  };
  document.addEventListener('touchend', swipeEnd);
  document.addEventListener('touchcancel', swipeEnd);

  // 첫 화면: 두 탭을 옆으로 나란히 놓고, 밀면 옆 페이지가 손가락을 따라 함께 들어온다
  // 위쪽 흰 물방울은 앞쪽 끝이 먼저 쭈욱 늘어나고 뒤쪽 끝이 따라붙으며 옆 탭으로 옮겨간다
  const TABS = ['props', 'frames'];
  let curP = Math.max(0, TABS.indexOf(homeTab)), pAnim = 0;
  // 물방울: 양 끝이 각각 스프링. 가는 쪽 끝은 탄력 있게 먼저, 뒤쪽 끝은 느긋하게 따라오며 살짝 출렁이고 멈춘다
  const drop = { L: null, R: null, vL: 0, vR: 0, tL: 0, tR: 0, raf: 0, last: 0 };
  function dropTargets(p) {
    const bs = $$('#themeTabs button');
    if (bs.length < 2 || !bs[0].offsetWidth) return false;
    const a = bs[0], b = bs[1], f = Math.min(1, Math.max(0, p));
    const o = p > 1 ? (p - 1) * 50 : p < 0 ? p * 50 : 0;   // 끝에서 더 밀면 살짝 끌려감
    drop.tL = a.offsetLeft + (b.offsetLeft - a.offsetLeft) * f + o;
    drop.tR = a.offsetLeft + a.offsetWidth + (b.offsetLeft + b.offsetWidth - a.offsetLeft - a.offsetWidth) * f + o;
    drop.base = a.offsetWidth;
    return true;
  }
  function drawDrop() {
    const pill = $('#themeTabs .tab-pill'); if (!pill) return;
    const w = Math.max(10, drop.R - drop.L), stretch = Math.max(0, w / drop.base - 1);
    pill.style.width = w + 'px';
    pill.style.transform = `translateX(${drop.L}px) scaleY(${1 - Math.min(0.2, stretch * 0.4)})`;   // 늘어날수록 홀쭉
    const mid = (drop.L + drop.R) / 2, bs = $$('#themeTabs button');
    bs.forEach((btn) => { const c = btn.offsetLeft + btn.offsetWidth / 2; btn.classList.toggle('on', Math.abs(c - mid) < btn.offsetWidth / 2); });
  }
  function dropTick(now) {
    const dt = Math.min(0.032, (now - drop.last) / 1000 || 0.016); drop.last = now;
    const movingRight = drop.tL + drop.tR > drop.L + drop.R;
    const kLead = 240, kTrail = 75;   // 앞쪽 끝은 단단한 스프링, 뒤쪽 끝은 부드러운 스프링
    const kR = movingRight ? kLead : kTrail, kL = movingRight ? kTrail : kLead;
    const step = (x, v, t, k) => { const c = 2 * Math.sqrt(k) * 0.72; const a = k * (t - x) - c * v; v += a * dt; return [x + v * dt, v]; };
    [drop.L, drop.vL] = step(drop.L, drop.vL, drop.tL, kL);
    [drop.R, drop.vR] = step(drop.R, drop.vR, drop.tR, kR);
    if (drop.R - drop.L < drop.base * 0.6) { const m = (drop.L + drop.R) / 2; drop.L = m - drop.base * 0.3; drop.R = m + drop.base * 0.3; }   // 너무 쪼그라들지 않게
    drawDrop();
    const done = Math.abs(drop.tL - drop.L) < 0.3 && Math.abs(drop.tR - drop.R) < 0.3 && Math.abs(drop.vL) < 2 && Math.abs(drop.vR) < 2;
    if (done) { drop.L = drop.tL; drop.R = drop.tR; drop.vL = drop.vR = 0; drawDrop(); drop.raf = 0; }
    else drop.raf = requestAnimationFrame(dropTick);
  }
  function setP(p, instant = false) {
    curP = p;
    $('#themesTrack').style.transform = `translateX(calc(${-p * 100}% - ${p * 20}px))`;
    if (!dropTargets(p)) return;
    if (instant || drop.L == null || !$('#themeTabs .tab-pill').style.width) { drop.L = drop.tL; drop.R = drop.tR; drop.vL = drop.vR = 0; drawDrop(); return; }
    if (!drop.raf) { drop.last = performance.now(); drop.raf = requestAnimationFrame(dropTick); }
  }
  function animateP(target, dur = 520) {   // 페이지는 빠르게 출발해 부드럽게 멈춤 (아이폰 느낌)
    cancelAnimationFrame(pAnim);
    const from = curP, t0 = performance.now();
    const stepP = (now) => {
      const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 4);
      setP(from + (target - from) * e);
      if (t < 1) pAnim = requestAnimationFrame(stepP); else fitHeight();
    };
    pAnim = requestAnimationFrame(stepP);
  }
  function placeTrack() { setP(curP, true); }
  function fitHeight() {   // 보이는 탭 높이에 맞추기 (짧은 탭 아래 빈 공간 없게)
    const pane = $(`#themesTrack > .themes[data-tab="${homeTab}"]`);
    if (pane && pane.offsetHeight) $('#themesView').style.height = pane.offsetHeight + 12 + 'px';
  }
  function goTab(id) {
    homeTab = id; store.set('homeTab', id);
    $('#themesView').style.height = 'auto';
    animateP(TABS.indexOf(id));
  }
  requestAnimationFrame(() => { placeTrack(); fitHeight(); });
  window.addEventListener('resize', () => { fitFrameNames(); placeTrack(); fitHeight(); });
  const hs = { on: false, x0: 0, y0: 0, t0: 0, dx: 0, decided: false };
  document.addEventListener('touchstart', (e) => {
    if (screen !== 'home' || e.touches.length !== 1 || $('#remoteDlg').open) return;
    if (e.target.closest('.top, .lang')) return;
    const x = e.touches[0].clientX;
    if (!standalone && (x < 24 || x > innerWidth - 24)) return;   // 사파리 자체 앞/뒤 스와이프와 겹치지 않게
    Object.assign(hs, { on: true, x0: x, y0: e.touches[0].clientY, t0: performance.now(), dx: 0, decided: false });
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!hs.on) return;
    const dx = e.touches[0].clientX - hs.x0, dy = e.touches[0].clientY - hs.y0;
    if (!hs.decided) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      hs.decided = true;
      if (Math.abs(dy) > Math.abs(dx)) { hs.on = false; return; }   // 세로 스크롤은 그대로
      $('#themesView').style.height = 'auto';   // 미는 동안 옆 탭이 잘리지 않게
    }
    e.preventDefault();
    const i = TABS.indexOf(homeTab), canGo = dx < 0 ? i < TABS.length - 1 : i > 0;
    hs.dx = canGo ? dx : dx * 0.25;   // 더 갈 탭이 없으면 살짝만 끌려오게
    cancelAnimationFrame(pAnim);
    setP(i - hs.dx / ($('#themesView').clientWidth + 20));
  }, { passive: false });
  const homeSwipeEnd = () => {
    if (!hs.on) return;
    hs.on = false;
    if (!hs.decided) return;
    const i = TABS.indexOf(homeTab), dir = hs.dx < 0 ? 1 : -1, next = TABS[i + dir];
    const v = Math.abs(hs.dx) / Math.max(1, performance.now() - hs.t0);
    const go = next && (Math.abs(hs.dx) > innerWidth * 0.3 || (Math.abs(hs.dx) > 30 && v > 0.4));
    if (go) goTab(next); else animateP(i, 380);
  };
  document.addEventListener('touchend', homeSwipeEnd);
  document.addEventListener('touchcancel', homeSwipeEnd);

  // ---------- 첫 화면 스크롤: 거친 바닥 위를 끌리듯 덜컹 ----------
  // 스크롤 위치에 묶인 울퉁불퉁한 '바닥'을 카드마다 다르게 밟는다. 빠르게 밀수록 더 덜컹이고, 멈추면 스르르 가라앉는다.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {   // '동작 줄이기'를 켠 폰에서는 끔
    document.body.classList.add('fx-rough');
    const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
    const noise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i) * (1 - u) + hash(i + 1) * u; };
    let amp = 0, lastY = scrollY, lastT = performance.now(), roughRaf = 0;
    const frame = (now) => {
      const y = scrollY, dt = Math.max(1, now - lastT), v = Math.abs(y - lastY) / dt;   // 픽셀/ms
      lastY = y; lastT = now;
      const target = Math.min(1, v / 1.1);
      amp = target > amp ? amp + (target - amp) * 0.5 : amp * 0.88;   // 빨리 올라가고 천천히 가라앉음
      const pane = screen === 'home' && $(`#themesTrack > .themes[data-tab="${homeTab}"]`);
      if (pane) [...pane.children].forEach((card, n) => {
        if (amp < 0.004) { card.style.transform = ''; return; }
        const sd = n * 9.73, k = y * 0.06;   // 카드마다 다른 자리의 바닥을 밟음
        const tx = noise(k + sd) * 4 * amp, ty = noise(k * 1.3 + sd + 40) * 2.6 * amp, rot = noise(k * 0.9 + sd + 80) * 2 * amp;
        card.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) rotate(${rot.toFixed(3)}deg)`;
      });
      roughRaf = amp >= 0.004 ? requestAnimationFrame(frame) : 0;
    };
    window.addEventListener('scroll', () => { if (!roughRaf) { lastT = performance.now(); roughRaf = requestAnimationFrame(frame); } }, { passive: true });
  }

  // 탭 버튼을 로고 바로 아래에 붙여 두기 위해 로고 부분 높이를 알려준다
  const setTopH = () => document.documentElement.style.setProperty('--topH', $('.top').offsetHeight + 'px');
  setTopH(); window.addEventListener('resize', setTopH); requestAnimationFrame(setTopH);

  // ---------- 공통 ----------
  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 3600);
  }
  async function requestWakeLock() {
    try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch { /* 지원 안 함 */ }
  }
  function releaseWakeLock() { if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; } }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && screen === 'camera') { requestWakeLock(); video.play().catch(() => {}); } });

  // ---------- 버튼 ----------
  $$('[data-lang]').forEach((b) => { b.onclick = () => { if (lang === b.dataset.lang) return; lang = b.dataset.lang; store.set('lang', lang); applyText(); renderSlots(); }; });
  $('#btnStart').onclick = () => {
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    if (!audioCtx && micOK) setupAudio();
    if (shooting) { abortShoot = true; duoSend({ t: 'stop' }); return; }
    if (duo.on && duo.host && !duo.linked) {   // 친구가 아직 없으면 혼자 찍을지 묻기
      const dlg = $('#leaveDlg');
      $('#leaveTitle').textContent = t('duoNotYet'); $('#leaveBody').textContent = t('duoNotYetBody');
      $('#leaveStay').textContent = t('waitFriend'); $('#leaveGo').textContent = t('duoSoloShoot');
      $('#leaveStay').onclick = () => dlg.close();
      $('#leaveGo').onclick = () => { dlg.close(); endDuo(true); runSession(); };
      dlg.showModal(); return;
    }
    duoSend({ t: 'start', list: pendingIndices.slice(), full: pendingIndices.length === 4 });
    runSession();
  };
  // 설정 (세그먼트 버튼)
  function renderSegs() {
    const make = (box, items, current, onPick) => {
      box.innerHTML = '';
      for (const [val, label] of items) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
        if (val === current) b.className = 'on';
        b.onclick = () => { if (val !== current) { onPick(val); renderSegs(); } };
        box.append(b);
      }
    };
    make($('#segTimer'), [3, 5, 10].map((v) => [v, t('sec', v)]), timerSec, (v) => { timerSec = v; store.set('timer', v); });
    make($('#segSound'), ['off', 'low', 'mid', 'high'].map((v) => [v, t(v)]), soundMode, (v) => {
      const wasOff = soundMode === 'off'; soundMode = v; store.set('sound', v);
      if (wasOff !== (v === 'off')) { stopCamera(); startCamera(); }   // 마이크를 켜고 끄려면 다시 연결
    });
    make($('#segCam'), [['user', t('front')], ['environment', t('rear')]], facing, (v) => { facing = v; store.set('facing', v); stopCamera(); startCamera(); });
    make($('#segFace'), [['off', t('off')], ['on', t('on')]], faceMode, (v) => { faceMode = v; store.set('face', v); if (v === 'on' && !theme.plain) loadFaceDetector(); });
    $('#optFace').hidden = theme.plain;
  }
  document.addEventListener('click', () => { $$('#cutHits .cut-hit.on').forEach((h) => h.classList.remove('on')); });
  $('#btnBack').onclick = () => history.back();
  $('#btnRemote').onclick = () => {
    if (duo.on) { if (duo.host) openDuo(); else leaveDuoAsk(); return; }
    if (remote.active && [...remote.peers.values()].some((pc) => pc.connectionState === 'connected')) { openRemote(); return; }
    openConnect();
  };
  function openConnect() { $('#connectDlg').showModal(); }
  $('#pickRemote').onclick = () => { $('#connectDlg').close(); openRemote(); };
  $('#pickDuo').onclick = () => { $('#connectDlg').close(); openDuo(); };
  $('#btnConnectClose').onclick = () => $('#connectDlg').close();
  $('#remoteBack').onclick = () => { $('#remoteDlg').close(); openConnect(); };
  $('#duoBack').onclick = () => { $('#duoDlg').close(); if (!duo.linked) { if (duo.on && duo.host) endDuo(true); openConnect(); } };
  $('#btnRemoteClose').onclick = () => $('#remoteDlg').close();

  $('#btnDuoShare').onclick = duoShare;
  $('#btnDuoResend').onclick = duoShare;
  $('#btnDuoEnd').onclick = () => endDuo();
  $('#btnMic').onclick = toggleMic;
  $('#btnFollow').onclick = duoDoFollow;
  $('#btnDuoLeave').onclick = leaveDuoAsk;
  $('#btnDuoClose').onclick = () => $('#duoDlg').close();
  $('#btnSave').onclick = () => shareFile(false);
  $('#btnPrint').onclick = () => openCombine('both');

  // 오디오는 사용자 터치 후에만 켜지는 브라우저가 많아서 첫 터치에 깨운다
  document.addEventListener('pointerdown', () => {
    if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); if (micOK) setupAudio(); } catch { /* 무시 */ } }
    else if (audioCtx.state === 'suspended') audioCtx.resume();
    if (duo.raudio && duo.raudio.paused && duo.raudio.srcObject) duo.raudio.play().catch(() => {});
  }, { capture: true });

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

  $$('[data-edit]').forEach((b) => { b.innerHTML = EDIT_ICONS[b.dataset.edit]; });
  $('#btnEditDone').innerHTML = EDIT_ICONS.done;
  history.replaceState({ s: 'home' }, '');
  $('#ver').textContent = 'v' + APP_VERSION;
  applyText();
  renderSlots();
  loop();
  { const dc = new URLSearchParams(location.search).get('duo'); if (dc && /^[A-Z0-9]{4,10}$/.test(dc)) joinDuo(dc); }

  // 테스트용 훅
  window.__posepop = { get face() { return face; }, get theme() { return theme; }, get shots() { return shots; }, get screen() { return screen; }, get level() { return level; }, get ambient() { return ambientDb; }, chooseTheme, THEMES, get bg() { return bgMode; }, get seg() { return seg.state; }, duo };
})();
