/* 포즈팝 (PosePop) — 소품 보고 포즈 잡는 네컷 */
(() => {
  'use strict';
  const APP_VERSION = window.POSEPOP_VERSION || '?';   // version.js 한 곳에서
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
  // 연결 길잡이: STUN + (서버에 키가 있으면) Cloudflare TURN 중계 — ice.js
  const ice = window.PosePopIce(CFG.signalUrl);

  // ---------- 저장된 설정 ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('posepop.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('posepop.' + k, JSON.stringify(v)); } catch { /* 저장 불가 환경 */ } },
  };
  // 사용 횟수 세기: 무슨 일이 몇 번인지 숫자만 보낸다 (사진·이름·위치 없음). u는 이 기기에서 만든 임의 번호 (하루 사용자 수용)
  const statUid = store.get('uid', '') || (() => { const u = Math.random().toString(36).slice(2, 12); store.set('uid', u); return u; })();
  function stat(e, d) {
    if (!CFG.signalUrl || /localhost|127\.0\.0\.1/.test(location.hostname)) return;
    try {
      const body = new Blob([JSON.stringify({ e, d: d || '', u: statUid })], { type: 'text/plain' });
      navigator.sendBeacon(CFG.signalUrl.replace(/\/$/, '') + '/stat', body);
    } catch { /* 못 보내도 그만 */ }
  }
  let lang = store.get('lang', (navigator.language || 'ko').toLowerCase().startsWith('ko') ? 'ko' : 'en');
  let timerSec = store.get('timer', 5);
  let soundMode = store.get('sound', 'mid');
  let facing = store.get('facing', 'user');
  let faceMode = store.get('face', 'on');
  let frameColor = store.get('frameColor', 'white');
  const frameBgs = store.get('frameBgs', {});   // 꾸밈 프레임별로 고른 바탕색

  // ---------- 문구 ----------
  const TEXT = window.PosePopText;
  const t = (k, ...a) => { const v = TEXT[lang][k]; return typeof v === 'function' ? v(...a) : v; };

  // ---------- 상태 ----------
  let theme = THEMES[0];
  let costume = null;   // 캐릭터 (costume.js) — 아래에서 만든다
  let single = null;    // 한 컷 (single.js) — 아래에서 만든다
  let screen = 'home';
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
  let level = 0, ambientDb = -60, audioCtx = null, analyser = null, audioBuf = null;
  let camIdleTimer = null;
  let stripCanvas = null, stripPhoto = null;   // stripPhoto: 저장할 네컷 사진 (export.js)
  // 화면 표: 새 화면은 index.html의 <section id>와 여기 한 줄 (nav.js)
  const nav = window.PosePopNav({
    onShow: (name) => afterShow(name),
    guard: () => {   // 같이 찍는 친구 폰: 방장이 진행하니 제자리에
      if (duo.isGuest && screen !== 'combine') { toast(t('hostLeads')); return true; }
      return false;
    },
    screens: {
      home: {},
      camera: { camera: true, swipe: true, hold: () => shooting, ask: () => needLeaveAsk(), askLeave: () => askLeave(), back: leaveToHome },
      result: { swipe: true, hold: () => shooting, ask: () => needLeaveAsk(), askLeave: () => askLeave(), back: leaveToHome },
      edit: { swipe: true, back: async () => { await buildResult(); return 'result'; } },
      combine: { swipe: true, back: (target) => (target === 'result' && shots.every(Boolean) ? 'result' : 'home') },
      costume: {
        camera: true, swipe: () => !costume.busy(),
        ask: () => costume.unsaved(),
        askLeave: () => { costume.stop(); askLeave(costume.done(), () => costume.save()); },
        back: () => { costume.stop(); return 'home'; },
      },
      single: {
        camera: true, swipe: () => !single.busy(),
        ask: () => single.unsaved(),
        askLeave: () => { single.stop(); askLeave(single.done(), () => single.save()); },
        back: () => { single.stop(); return 'home'; },
      },
    },
  });
  const exporter = window.PosePopExport({ t: (k) => t(k), toast: (m) => toast(m), version: APP_VERSION });   // 사진 만들기 · 저장 (네컷 · 4×6 · 캐릭터)
  let notes = [null, null, null, null];   // 칸을 글 카드로: { text } (찍은 사진은 그대로 남겨둔다)
  let stripDeco = [];   // 꾸미기: 네컷 위에 붙인 스티커 · 펜 · 글씨 (deco.js)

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
      const def = PROPS[name];
      img.src = def.src || ('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(def.svg(lang)));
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
  const ICON_PEN = svgIcon('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>');
  const ICON_PHOTO = svgIcon('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-9 8"/>');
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
  // 메인 캐릭터 그림 (chars/*.webp). 못 받으면 0.8초 뒤 한 번 더
  const charReady = Promise.all(Object.entries(window.PosePopArt.CHARS || {}).map(([k, s]) => new Promise((r) => {
    const im = new Image(); CHAR_IMG[k] = im;
    im.onload = r;
    im.onerror = () => { im.onerror = r; setTimeout(() => { im.src = s + '?v=' + APP_VERSION + '&r=1'; }, 800); };
    im.src = s + '?v=' + APP_VERSION;
  })));
  function reloadChars() {   // 못 받은 캐릭터 그림을 다시 받기 (미리보기를 다시 그리기 전에)
    for (const [k, s] of Object.entries(window.PosePopArt.CHARS || {})) {
      const im = CHAR_IMG[k];
      if (im && !(im.complete && im.naturalWidth)) im.src = s + '?v=' + APP_VERSION + '&r=' + Date.now();
    }
  }
  let thumbBroken = false;   // 미리보기를 그리는 동안 캐릭터 그림이 없어서 임시 그림을 썼는지
  // who: 'poppy' | 'joy', face: 표정 번호 (돌아가며)
  function drawDummy(ctx, W, H, bg, who = 'poppy', face = 0) {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const set = (window.PosePopArt.CHAR_SETS || {})[who] || [who];
    const im = CHAR_IMG[set[face % set.length]];
    if (im && im.complete && im.naturalWidth) { ctx.drawImage(im, 0, 0, W, H); return; }
    thumbBroken = true;   // 아래는 그림을 못 받았을 때의 임시 얼굴 — 이걸로 그린 미리보기는 저장하지 않는다
    ctx.fillStyle = '#c9b6f2'; ctx.beginPath(); ctx.ellipse(W * .5, H * 1.02, W * .3, H * .3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f6dccb'; ctx.beginPath(); ctx.ellipse(W * .5, H * .47, W * .13, H * .19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(W * .46, H * .45, W * .009, 0, 7); ctx.arc(W * .54, H * .45, W * .009, 0, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = W * .006; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(W * .5, H * .53, W * .03, .2, Math.PI - .2); ctx.stroke();
  }

  // ---------- 화면 전환 (nav.js: 화면 표 · 뒤로 가기 · 밀어서 뒤로) ----------
  const show = (name) => nav.show(name);   // 뒤로 가기 기록 없이 화면만 바꾸기
  // 화면이 바뀐 뒤 앱이 할 일
  function afterShow(name) {
    screen = name;
    remote.sendState();
    duo.afterShow(name);
    if (name === 'home') requestAnimationFrame(() => { fitFrameNames(); placeTrack(); fitHeight(); });
    // 원격 보기 중에는 카메라를 계속 켜둬서 다른 폰 화면이 끊기지 않게 한다
    // 카메라는 화면을 떠나도 1분 동안 켜둔다. 다시 들어올 때 아이폰이 권한을 또 묻지 않게.
    clearTimeout(camIdleTimer);
    if (name === 'camera') { startCamera(); requestWakeLock(); preloadSegmenter(); if (faceMode === 'on' && !theme.plain) loadFaceDetector(); }
    else if (nav.usesCamera(name)) { startCamera(); requestWakeLock(); loadFaceDetector(); }
    else if (!remote.active && !duo.on) { releaseWakeLock(); camIdleTimer = setTimeout(() => { if (!camScreen() && !remote.active && !duo.on) stopCamera(); }, 60000); }
    if (name !== 'costume' && costume) costume.leave();
    if (name !== 'single' && single) single.leave();
  }

  const camScreen = () => nav.usesCamera(screen);   // 카메라를 쓰는 화면 (화면 표의 camera)

  // ---------- 문구 적용 ----------
  function applyText() {
    document.documentElement.lang = lang;
    $$('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    $$('[data-ph]').forEach((el) => { el.placeholder = t(el.dataset.ph); });
    // 국기 하나: 지금 언어를 보여주고, 누르면 다른 언어로
    $('#btnLang').textContent = lang === 'ko' ? '🇰🇷' : '🇺🇸';
    $('#btnLang').setAttribute('aria-label', lang === 'ko' ? '한국어 → English' : 'English → 한국어');
    $('#btnRemote').textContent = t('connect');
    $('#btnBack').textContent = t('back');
    $('#btnSave').textContent = t('save');
    $('#btnDeco').textContent = t('deco');
    $('#btnPrint').textContent = t('print');
    $('#btnCombineFromResult').textContent = t('combineBtn');
    $('#btnCombineHome').textContent = t('combineHome');
        $('#btnPickL').textContent = t('pickLeft');
    $('#btnPickR').textContent = t('pickRight');
    $('#btnCombineSave').textContent = t('combineSave');
    $('#btnEditDone').setAttribute('aria-label', t('done')); $('#btnEditDone').title = t('done');
            $('#btnJoinCode').setAttribute('aria-label', t('joinCodeBtn')); $('#btnJoinCode').title = t('joinCodeBtn');
    ['rStep1', 'rStep2', 'rStep3'].forEach((k) => { $('#' + k).innerHTML = t(k); });
    $('#btnDuoResend').textContent = t('duoResend'); $('#btnDuoLeave').textContent = t('duoLeave'); $('#btnDuoEnd').textContent = t('duoEnd');     renderSegs();
    $$('[data-edit]').forEach((b) => { b.setAttribute('aria-label', t(b.dataset.edit)); b.title = t(b.dataset.edit); });
    updateStartButton();
    renderThemes();
    renderColors();
    if (screen === 'result') buildResult();
    if (screen === 'combine') drawCombine();
    if (costume) costume.refreshText();
    if (single) single.refreshText();
    remote.refresh();
  }

  // ---------- 1. 테마 ----------
  // 첫 화면 탭: 소품 테마 / 꾸밈 프레임 (마지막으로 본 탭 기억)
  let homeTab = store.get('homeTab', 'props');
  const tabOf = (th) => (th.frame || th.plain) ? 'frames' : 'props';
  const charTab = (C) => C.tab || (C.kind === 'scene' ? 'scenes' : 'chars');   // 스티커 그림은 '스티커' 탭, 배경 합성은 '배경' 탭
  function renderThemeTabs() {
    const box = $('#themeTabs'); box.innerHTML = '';
    const pill = document.createElement('span'); pill.className = 'tab-pill'; box.append(pill);   // 움직이는 물방울
    for (const [id, key] of [['props', 'tabProps'], ['frames', 'tabFrames'], ['chars', 'tabChars'], ['stickers', 'tabStickers'], ['single', 'tabSingle'], ['scenes', 'tabScenes']]) {
      const b = document.createElement('button'); b.type = 'button';
      if (id === homeTab) b.className = 'on';
      const n = document.createElement('span'); n.className = 'n'; n.textContent = id === 'single' ? (single ? single.list().length : 0) : ['chars', 'stickers', 'scenes'].includes(id) ? (costume ? costume.list.filter((C) => charTab(C) === id).length : 0) : THEMES.filter((th) => tabOf(th) === id).length;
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
    if (costume) for (const C of costume.list) {   // 캐릭터: 얼굴만 찍고 몸은 캐릭터 그림
      const card = document.createElement('button'); card.type = 'button'; card.className = 'theme-card char-card';
      const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300;
      const name = document.createElement('div'); name.className = 'name'; name.textContent = costume.name(C) + ' ';
      const sub = document.createElement('span'); sub.className = 'sub'; sub.textContent = `(${costume.sub()})`; name.append(sub);
      card.append(cv, name);
      card.onclick = () => { nav.go('costume'); costume.open(C.id); };
      $(`#themesTrack > .themes[data-tab="${charTab(C)}"]`).append(card);
      queueThumb(cv, charTab(C), 'char|' + C.id, async (c, off) => { await charReady; await costume.drawThumb(off, C); });
    }
    if (single) for (const th of single.list()) {   // 한 컷: 프레임 하나에 사진 한 장
      const card = document.createElement('button'); card.type = 'button'; card.className = 'theme-card char-card';
      const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300;
      const name = document.createElement('div'); name.className = 'name'; name.textContent = single.name(th);
      card.append(cv, name);
      card.onclick = () => { nav.go('single'); single.open(th.id); };
      $('#themesTrack > .themes[data-tab="single"]').append(card);
      queueThumb(cv, 'single', 'single1|' + th.id, async (c) => { await charReady; await single.drawThumb(c, th); });
    }
    const tabCount = {};
    THEMES.forEach((th) => {
      const ti = tabCount[tabOf(th)] = (tabCount[tabOf(th)] ?? -1) + 1;   // 탭 안에서 몇 번째 — 카드마다 표정을 돌려 쓴다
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
      const key = `${th.id}|${th.frame ? lang : ''}|${th.frame || th.plain ? frameHex(th) : ''}`;   // 글씨·색이 바뀔 때만 새로
      queueThumb(cv, tabOf(th), key, async (c) => {
        await preloadTheme(th);
        if (th.frame) {   // 꾸밈 프레임: 첫 컷 부분을 잘라서 보여주기
          const strip = composeStrip(th, dummyShots(ti), new Date());
          c.drawImage(strip, 0, 40, 1200, 900, 0, 0, 400, 300);
        } else if (th.plain) {   // 프레임만: 색 테두리 안에 사진 자리
          c.fillStyle = frameHex(th); c.fillRect(0, 0, 400, 300);
          c.save(); roundRect(c, 28, 28, 344, 244, 14); c.clip(); c.translate(28, 28); c.scale(344 / 400, 244 / 300); drawDummy(c, 400, 300, '#efe6f3', 'joy', ti); c.restore();
          c.strokeStyle = 'rgba(74,63,85,.15)'; c.lineWidth = 2; c.strokeRect(1, 1, 398, 298);
        } else { drawDummy(c, 400, 300, th.bg, 'poppy', ti); drawProps(c, th.cuts[0], 400, 300); }
      });
    });
  }
  // 테마 카드 미리보기: 지금 보는 탭부터 한 장씩, 쉬는 틈에 그린다 (첫 화면이 멈추지 않게). 그린 것은 기억해 두고 다시 쓴다
  const thumbCache = new Map();   // 열쇠 → 400×300 캔버스
  // 폰에 저장 (Cache Storage): 다음에 앱을 열 때는 그리지 않고 꺼내 쓴다. 버전이 바뀌면 새로 그린다
  const thumbDisk = {
    box: 'posepop-thumbs-' + APP_VERSION,
    url: (key) => './__thumb/' + encodeURIComponent(key),
    async get(key) {
      try { const r = await (await caches.open(this.box)).match(this.url(key)); return r ? await createImageBitmap(await r.blob()) : null; } catch { return null; }
    },
    async put(key, cv) {
      try { const b = await new Promise((r) => cv.toBlob(r, 'image/webp', 0.9)); if (b) await (await caches.open(this.box)).put(this.url(key), new Response(b)); } catch { /* 저장 못 해도 괜찮음 */ }
    },
  };
  const thumbJobs = [];
  let thumbRun = false;
  function queueThumb(cv, tab, key, draw) {
    const hit = thumbCache.get(key);
    if (hit) { cv.getContext('2d').drawImage(hit, 0, 0); return; }
    thumbJobs.push({ cv, tab, key, draw });
    if (!thumbRun) { thumbRun = true; setTimeout(runThumbs, 0); }
  }
  const breathe = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 200 }) : setTimeout(r, 16)));
  async function runThumbs() {
    while (thumbJobs.length) {
      let k = thumbJobs.findIndex((j) => j.tab === homeTab); if (k < 0) k = 0;   // 지금 보는 탭 먼저
      const j = thumbJobs.splice(k, 1)[0];
      if (!j.cv.isConnected) continue;   // 카드를 새로 만들었으면 (언어 바꾸기 등) 건너뛰기
      let off = thumbCache.get(j.key), drew = false;
      if (!off) {
        off = document.createElement('canvas'); off.width = 400; off.height = 300;
        const saved = await thumbDisk.get(j.key);   // 전에 그려서 폰에 저장해 둔 것
        try {
          if (saved) off.getContext('2d').drawImage(saved, 0, 0);
          else {
            thumbBroken = false;
            await j.draw(off.getContext('2d'), off);
            if (thumbBroken) throw new Error('character image not ready');   // 반쪽 미리보기는 저장하지 않고 다시
            thumbDisk.put(j.key, off); drew = true;
          }
          thumbCache.set(j.key, off);
        } catch (e) {   // 그림을 못 받았으면 반쪽짜리를 저장하지 않고, 3초 뒤에 한 번 더 (두 번까지)
          console.warn('thumb', e);
          if ((j.tries = (j.tries || 0) + 1) <= 4) { reloadChars(); setTimeout(() => { thumbJobs.push(j); if (!thumbRun) { thumbRun = true; runThumbs(); } }, 3000 * j.tries); }
          continue;
        }
      }
      j.cv.getContext('2d').drawImage(off, 0, 0);
      if (drew) await breathe();   // 새로 그렸으면 숨 돌리기
    }
    thumbRun = false;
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
  // fromHost: 같이 찍는 친구 폰에서 방장이 고른 테마를 따라갈 때 (cuts = 방장이 뽑은 소품 그대로)
  // force: 방장이 '그래도 넘어가기'를 눌렀을 때
  async function chooseTheme(th, { fromHost = false, force = false, cuts = null } = {}) {
    if (!fromHost && !force && duo.blockThemeChange(() => chooseTheme(th, { force: true }))) return;
    theme = cuts ? { ...th, cuts } : th.pool ? { ...th, cuts: pickCuts(th) } : th;
    shots = [null, null, null, null];
    pendingIndices = [0, 1, 2, 3];
    sessionDate = new Date(); customTitle = ''; stripDeco = []; notes = [null, null, null, null];
    scatterDecor();
    await preloadTheme(th);
    renderSlots();
    renderColors();
    renderSegs();
    updateStartButton();
    duo.themeChosen();
    nav.go('camera', { replace: fromHost && history.state && history.state.s !== 'home' });   // 친구 폰: 방장이 바꾼 테마는 뒤로 가기 기록을 쌓지 않게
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
  // 카메라 (camera.js): 켜기 · 끄기 · 마이크 · 멈춤 감시 · 화면 꺼짐 방지
  const cam = window.PosePopCamera({
    video, toast, t,
    facing: () => facing, wantMic: () => soundMode !== 'off',
    keep: () => camScreen() || remote.active || duo.on,
    watching: () => camScreen(),
    onLive: () => { setupAudio(); duo.swapTrack(); },
    onStop: () => { analyser = null; },
  });
  const startCamera = () => cam.start(), stopCamera = () => cam.stop();

  function setupAudio() {
    analyser = null;
    const stream = cam.stream;
    if (!cam.mic || !stream || !stream.getAudioTracks().length) return;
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
    'bunnyEars', 'bearEars', 'mustache', 'bigGlasses', 'afro', 'halo', 'wing', 'santaBeard', 'elfHat', 'elfEars', 'scarf', 'heartBoppers', 'heartGlasses', 'kissLips',
    'tiara', 'partyBlower', 'birthdaySash', 'foxEars', 'pigNose', 'catWhiskers', 'pixelShades', 'buckTeeth', 'unicornHorn', 'dizzyStars', 'flowerCrown', 'crossNecklace', 'cheekHearts']);
  // 테마 소품 위치를 정할 때 기준으로 삼은 얼굴 (카드 그림 속 얼굴): 얼굴 상자 가운데와 너비, 컷 비율 기준
  const REF_FACE = { x: 0.5, y: 0.5, w: 0.22 };
  const face = { list: [], lastSeen: 0, lastRun: 0 };   // 실시간 화면에서 찾은 얼굴 (컷 비율 기준)
  const faces = window.PosePopFace({ onFail: () => { if (screen === 'camera') toast(t('faceFail')); } });   // 얼굴 찾기 도구 (face.js)
  const loadFaceDetector = () => faces.load();
  function faceActive() { return faceMode === 'on' && !theme.plain && face.list.length > 0; }
  function updateFaces(now) {
    if (faceMode !== 'on' || theme.plain || faces.state !== 'ready' || !video.videoWidth) { face.list = []; return; }
    if (now - face.lastRun < 66) return;
    face.lastRun = now;
    const boxes = faces.detect(video); if (!boxes) return;
    const vw = video.videoWidth, vh = video.videoHeight;
    const [sx, sy, sw, sh] = coverRect(vw, vh, CUT_W / CUT_H);
    const mirror = facing === 'user';
    const toCut = (px, py) => { let x = (px - sx) / sw; const y = (py - sy) / sh; if (mirror) x = 1 - x; return { x, y }; };
    const found = [];
    for (const b of boxes) {
      const c = toCut(b.x + b.w / 2, b.y + b.h / 2);
      if (c.x < -0.05 || c.x > 1.05 || c.y < -0.05 || c.y > 1.05) continue;
      let roll = 0;
      if (b.eyes) {   // 두 눈을 이은 선의 기울기 = 고개 기울기
        const e1 = toCut(...b.eyes[0]), e2 = toCut(...b.eyes[1]);
        const L = e1.x < e2.x ? e1 : e2, R = e1.x < e2.x ? e2 : e1;
        roll = Math.atan2((R.y - L.y) * CUT_H, (R.x - L.x) * CUT_W) * 180 / Math.PI;
        if (Math.abs(roll) > 40) roll = 0;
      }
      found.push({ x: c.x, y: c.y, w: b.w / sw, roll });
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
    const ok = two ? duo.draw(ctx, W, H, idx) : drawVideo(ctx, W, H);
    if (!two) drawProps(ctx, livePropsFor(idx), W, H);
    if (theme.frame && FRAMES[theme.frame]) {   // 꾸밈 프레임: 사진이 들어갈 창 밖은 흐리게
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); FRAMES[theme.frame].shape(ctx, idx, 0, 0, W, H);
      ctx.fillStyle = frameHex(); ctx.globalAlpha = 0.62; ctx.fill('evenodd');
      ctx.globalAlpha = 1; ctx.beginPath(); FRAMES[theme.frame].shape(ctx, idx, 0, 0, W, H);
      ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke(); ctx.restore();
    }
    // 얼굴 따라가기 상태
    if (!duo.on && faceMode === 'on' && !theme.plain && (faces.state === 'loading' || face.list.length)) {
      const label = faces.state === 'loading' ? t('faceLoading') : t('faceCount', face.list.length);
      ctx.save(); ctx.font = `400 20px ${FONT}`; const lw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(255,255,255,.9)'; roundRect(ctx, W - lw - 46, H - 58, lw + 32, 40, 20); ctx.fill();
      ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, W - lw / 2 - 30, H - 38); ctx.restore();
    }
    // 컷 번호
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.9)'; roundRect(ctx, W / 2 - 46, 18, 92, 40, 20); ctx.fill();
    ctx.font = `400 22px ${FONT}`; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t('cutLabel', idx + 1), W / 2, 39);
    ctx.restore();
    if (shooting && overlay.count != null) outlinedText(ctx, String(overlay.count), W / 2, H / 2, 170, theme.accent);
    if (!shooting && ok && !duo.on) {
      const msg = pendingIndices.length === 1 ? t('hintRetake', pendingIndices[0] + 1) : t(theme.plain ? 'hintPlain' : 'hintIdle');
      ctx.font = `400 22px ${FONT}`; const tw = ctx.measureText(msg).width;
      ctx.fillStyle = 'rgba(74,63,85,.72)'; roundRect(ctx, W / 2 - tw / 2 - 16, 68, tw + 32, 40, 20); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(msg, W / 2, 88);
    }
    const now = performance.now();
    if (overlay.shout > now) outlinedText(ctx, t('kimchiShout'), W / 2, H * 0.5, 96, theme.accent);
    if (overlay.flash > now) { ctx.fillStyle = `rgba(255,255,255,${(overlay.flash - now) / 350})`; ctx.fillRect(0, 0, W, H); }
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function loop() {
    requestAnimationFrame(loop);
    cam.watch(performance.now());
    readLevel();
    if (screen === 'camera' || remote.active) updateFaces(performance.now());
    if (screen === 'camera' || remote.active || duo.on) renderPreview();
    if (screen === 'camera') {
      const th = SOUND_MARGIN[soundMode] || METER_MAX;
      const on = cam.mic && soundMode !== 'off';
      $('#meterWrap').style.opacity = on ? 1 : 0;   // 소리 감지를 켰을 때만 사진 아래에 얇게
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
      else { drawDummy(c, 240, 180, theme.plain ? '#efe6f3' : theme.bg, theme.plain ? 'joy' : 'poppy', i); c.globalAlpha = 0.9; drawProps(c, theme.cuts[i], 240, 180, false); }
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
    $('#btnBack').disabled = shooting || duo.isGuest;
    $('#btnBack').textContent = duo.isGuest ? t('hostPicks') : t('back');
    $('#btnCamBack').disabled = shooting || duo.isGuest;
    $('#btnCamFlip').disabled = shooting;
    $('.cam-chips').classList.toggle('disabled', shooting);
    $('#btnFace').disabled = shooting;
    updateConnectButton();
    $('.panel').classList.toggle('disabled', shooting);
    remote.sendState();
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
        const th = duo.linked ? 0 : SOUND_MARGIN[soundMode];   // 같이 찍을 때는 말소리에 찍히지 않게
        held = cam.mic && th && now > armedAt && level > th ? held + 1 : 0;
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
    if (duo.linked) duo.capture(i);
    else {
      const cv = document.createElement('canvas'); cv.width = CUT_W; cv.height = CUT_H;
      drawVideo(cv.getContext('2d'), CUT_W, CUT_H);
      const props = faceActive() ? livePropsFor(i) : (shots[i] ? shots[i].props : clone(baseProps(i)));
      shots[i] = { photo: cv, props: clone(props) };
    }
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
    duo.sessionStart(list);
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
    if (!abortShoot && !missing.length) { scatterDecor(); duo.sessionDone();   // 다음에 다시 찍을 때는 새 자리에
      await buildResult(); nav.go('result', { replace: true }); stat('strip', theme.id); }
  }

  // ---------- 3. 결과 ----------
  function seeded(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function drawPattern(ctx, W, H, n = 140, th = theme) {
    const rnd = seeded(th.id.length * 999 + 7);
    ctx.save();
    for (let k = 0; k < n; k++) {
      const x = rnd() * W, y = rnd() * H, s = 6 + rnd() * 10;
      ctx.globalAlpha = 0.55;
      switch (th.pattern) {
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
  const dummyCache = new Map();   // 표정 번호 → 컷 크기 캔버스
  function dummyCut(face) {
    let d = dummyCache.get(face);
    if (!d) {
      d = document.createElement('canvas'); d.width = CUT_W; d.height = CUT_H;
      const was = thumbBroken; thumbBroken = false;
      drawDummy(d.getContext('2d'), CUT_W, CUT_H, '#efe6f3', 'joy', face);
      if (!thumbBroken) dummyCache.set(face, d);   // 캐릭터 그림이 있을 때만 기억 (임시 얼굴은 다음에 다시)
      thumbBroken = thumbBroken || was;
    }
    return d;
  }
  // 사진 없이 보여줄 네컷 — 컷마다 표정이 다르게 (start: 첫 컷 표정)
  function dummyShots(start = 0) {
    const n = ((window.PosePopArt.CHAR_SETS || {}).joy || [1]).length;
    return [0, 1, 2, 3].map((i) => ({ photo: dummyCut((start + i) % n), props: [] }));
  }
  // ---------- 사진 필터 (완성 네컷에만) ----------
  // 픽셀을 직접 바꿔서 아이폰 사파리 어디서나 똑같이 나오게 한다. 컷마다 한 번만 계산해 두고 다시 쓴다.
  const FILTERS = ['none', 'soft', 'mono', 'film'];
  const filterCache = new WeakMap();
  // 뽀샤시는 얼굴 부분에만: 사진마다 얼굴 상자를 한 번 찾아 기억해 둔다 (찍은 원본 사진 기준)
  const photoFaces = new WeakMap();   // 원본 사진 → [{x,y,w,h}] (픽셀) / [] 못 찾음
  async function prepareFaces(list) {
    const need = list.filter((s) => s && s.photo && !photoFaces.has(s.photo));
    if (!need.length) return;
    await faces.ready();
    for (const s of need) photoFaces.set(s.photo, (faces.detect(s.photo) || []).map(({ x, y, w, h }) => ({ x, y, w, h })));
  }
  // 얼굴 둘레만 부드럽게 보이는 타원 모양 (가장자리는 서서히 흐려짐)
  function faceMask(W, H, faces) {
    const m = document.createElement('canvas'); m.width = W; m.height = H;
    const x = m.getContext('2d');
    for (const f of faces) {
      const cx = f.x + f.w / 2, cy = f.y + f.h * 0.42, rx = f.w * 0.78, ry = f.h * 0.95;
      x.save(); x.translate(cx, cy); x.scale(1, ry / rx);
      const g = x.createRadialGradient(0, 0, rx * 0.55, 0, 0, rx);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, Math.PI * 2); x.fill(); x.restore();
    }
    return m;
  }
  function filtered(photo, src = photo) {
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
    if (photoFilter === 'soft') {
      // 피부를 살짝 매끈하게: 작게 줄였다 키운 뽀얀 층을 은은하게 덮기
      const sm = document.createElement('canvas'); sm.width = Math.max(1, c.width >> 3); sm.height = Math.max(1, c.height >> 3);
      const sx = sm.getContext('2d'); sx.imageSmoothingQuality = 'high'; sx.drawImage(c, 0, 0, sm.width, sm.height);
      x.save(); x.globalAlpha = 0.3; x.imageSmoothingQuality = 'high'; x.drawImage(sm, 0, 0, c.width, c.height); x.restore();
      // 얼굴을 찾았으면 얼굴 둘레에만 (못 찾았으면 사진 전체에)
      const faces = photoFaces.get(src) || photoFaces.get(photo);
      if (faces && faces.length) {
        const W = c.width, H = c.height, sc = W / src.width;
        x.globalCompositeOperation = 'destination-in';
        x.drawImage(faceMask(W, H, faces.map((f) => ({ x: f.x * sc, y: f.y * sc, w: f.w * sc, h: f.h * sc }))), 0, 0);
        x.globalCompositeOperation = 'source-over';
        const out = document.createElement('canvas'); out.width = W; out.height = H;
        const o = out.getContext('2d'); o.drawImage(photo, 0, 0); o.drawImage(c, 0, 0);
        m[photoFilter] = out; return out;
      }
    }
    m[photoFilter] = c; return c;
  }
  // ---------- 배경 지우기 (segment.js가 사람 영역을 찾고, 여기서 테마 배경과 합친다) ----------
  const seg = window.PosePopSeg(window.PosePopFace.LIBS);
  const bgCache = new WeakMap();       // 사진 → { 배경색: 합친 캔버스 }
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
    let mask; try { mask = seg.mask(photo); } catch (e) { console.warn('segment', e); return photo; }
    const W = photo.width, H = photo.height;
    const person = document.createElement('canvas'); person.width = W; person.height = H;
    const px = person.getContext('2d'); px.drawImage(photo, 0, 0); px.globalCompositeOperation = 'destination-in'; px.drawImage(mask, 0, 0);
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const o = out.getContext('2d');
    o.fillStyle = col; o.fillRect(0, 0, W, H);
    if (!th.frame && !th.plain && th.pattern && th.pattern !== 'none') drawPattern(o, W, H, 40, th);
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
    setTimeout(() => { if (seg.state === 'idle') seg.load(); }, 2000);
  }
  async function setBgMode(v) {
    if (v === 'remove' && seg.state !== 'ready') {
      toast(t('bgWorking'));
      await seg.load();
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

  // ---------- 4번째 칸 글 카드 ----------
  const HAND = "'Nanum Pen Script', cursive";
  function msgLines(ctx, text, maxW) {   // 줄바꿈은 띄어쓰기 자리에서, 한 낱말이 너무 길면 글자 단위로
    const out = [];
    for (const raw of text.split('\n')) {
      let line = '';
      for (const word of raw.split(/(\s+)/)) {
        if (!word) continue;
        if (!line || ctx.measureText(line + word).width <= maxW) { line += word; continue; }
        out.push(line.trimEnd()); line = word.trimStart();
        while (ctx.measureText(line).width > maxW && line.length > 1) {   // 낱말 하나가 줄보다 길 때
          let k = line.length; while (k > 1 && ctx.measureText(line.slice(0, k)).width > maxW) k--;
          out.push(line.slice(0, k)); line = line.slice(k);
        }
      }
      out.push(line.trimEnd());
    }
    while (out.length && !out[out.length - 1].trim()) out.pop();
    return out;
  }
  const NOTE_K = { s: 0.75, m: 1, l: 1.3 };   // 글씨 크기: 작게 · 보통 · 크게
  function drawMsgCard(ctx, w, h, th, date, inFrame, text, size = 'm') {
    const K = NOTE_K[size] || 1;
    const bg = frameHex(th);
    // 종이: 테마 색을 살짝 섞은 크림색 + 줄 노트
    ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.18; ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(74,63,85,.10)'; ctx.lineWidth = 2;
    for (let y = h * 0.2; y < h * 0.9; y += h * 0.13) { ctx.beginPath(); ctx.moveTo(w * 0.08, y); ctx.lineTo(w * 0.92, y); ctx.stroke(); }
    // 구석 소품 하나
    const icon = th.icon && PROPS[th.icon] ? th.icon : null;
    if (icon) {
      const img = propImg(icon), def = PROPS[icon];
      if (img.complete && img.naturalWidth) {
        const iw = w * 0.17, ih = iw * def.h / def.w;
        ctx.save(); ctx.translate(w * 0.86, h * 0.8); ctx.rotate(0.14); ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih); ctx.restore();
      }
    }
    // 글
    text = (text || '').trim();
    const ink = isDark(th.accent || INK) ? (th.accent || INK) : INK;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const big = K > 1 ? 1.08 : 1, maxW = w * (inFrame ? 0.64 : 0.86) * big, maxH = h * (inFrame ? 0.54 : 0.7) * big;
    let fs = Math.round(h * 0.26 * K), lines;
    for (;;) {   // 글씨를 줄여 가며 3줄 안에 들어가는 크기 찾기
      ctx.font = `${fs}px ${HAND}`;
      lines = msgLines(ctx, text, maxW);
      if ((lines.length <= 3 && lines.length * fs * 1.12 <= maxH) || fs <= h * 0.08) break;
      fs -= 3;
    }
    lines = lines.slice(0, 3);
    const lh = fs * 1.12, y0 = h * (inFrame ? 0.47 : 0.45) - (lines.length - 1) * lh / 2;
    ctx.fillStyle = ink;
    lines.forEach((l, k) => ctx.fillText(l, w / 2, y0 + k * lh));
    // 날짜
    ctx.font = `${Math.round(h * 0.075)}px ${HAND}`; ctx.fillStyle = 'rgba(74,63,85,.6)';
    if (inFrame) ctx.fillText(formatDate(date), w / 2, h * 0.8);
    else { ctx.textAlign = 'left'; ctx.fillText(formatDate(date), w * 0.07, h * 0.87); }
  }
  function openMsg(i) {
    const dlg = $('#msgDlg'), inp = $('#msgInput');
    inp.placeholder = t('msgPh'); inp.value = notes[i] ? notes[i].text : '';
    let size = notes[i] ? notes[i].size || 'm' : store.get('noteSize', 'm');
    const seg = $('#msgSize'); seg.innerHTML = '';
    const pv = { s: 20, m: 26, l: 34 };
    for (const k of ['s', 'm', 'l']) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = '가';
      b.style.fontSize = (k === 's' ? 14 : k === 'm' ? 19 : 25) + 'px';
      b.setAttribute('aria-label', t('size_' + k));
      b.onclick = () => { size = k; seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); inp.style.fontSize = pv[k] + 'px'; };
      if (k === size) { b.className = 'on'; inp.style.fontSize = pv[k] + 'px'; }
      seg.append(b);
    }
    $('#msgDlg').querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    $('#msgCancel').onclick = () => dlg.close();
    $('#msgOk').onclick = async () => {
      const v = inp.value.split('\n').slice(0, 3).join('\n').trim();
      dlg.close();
      notes[i] = v ? { text: v, size } : null;
      store.set('noteSize', size);
      await buildResult();
    };
    dlg.showModal(); setTimeout(() => inp.focus(), 50);
  }
  $('#msgInput').addEventListener('input', (e) => {   // 3줄까지만
    const ls = e.target.value.split('\n'); if (ls.length > 3) e.target.value = ls.slice(0, 3).join('\n');
  });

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
      if (notes[i]) { ctx.translate(r.x, r.y); drawMsgCard(ctx, cw, ch, th, date, true, notes[i].text, notes[i].size); }
      else if (s) { ctx.translate(r.x, r.y); ctx.drawImage(filtered(withBg(s.photo, th), s.photo), 0, 0, cw, ch); drawProps(ctx, s.props, cw, ch); }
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
    const bg = frameHex(th), dark = isDark(bg);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    if (th.pattern !== 'none') drawPattern(ctx, W, H, 140, th);
    list.forEach((s, i) => {
      const y = top + i * (ch + gap);
      if (!th.plain) {   // 테마 프레임은 흰 테두리, 프레임만은 깔끔하게
        ctx.save();
        ctx.shadowColor = 'rgba(74,63,85,.18)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
        ctx.fillStyle = '#fff'; roundRect(ctx, pad - 8, y - 8, cw + 16, ch + 16, 30); ctx.fill();
        ctx.restore();
      }
      ctx.save();
      roundRect(ctx, pad, y, cw, ch, 24); ctx.clip();
      ctx.translate(pad, y);
      if (notes[i]) drawMsgCard(ctx, cw, ch, th, date, false, notes[i].text, notes[i].size);
      else if (s) { ctx.drawImage(filtered(withBg(s.photo, th), s.photo), 0, 0, cw, ch); drawProps(ctx, s.props, cw, ch); }
      ctx.restore();
    });
    // 아래 글씨
    const fy = top + 4 * ch + 3 * gap;   // 아래 글씨 영역 시작
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const title = titleOf(th);
    const iconImg = th.icon ? propImg(th.icon) : null, idef = th.icon ? PROPS[th.icon] : null;
    const iw = 80, ih = idef ? iw * idef.h / idef.w : 0;
    let fs = 58; ctx.font = `900 ${fs}px ${FONT}`;   // 긴 문구는 글씨를 줄여 한 줄에
    const maxTw = W - pad * 2 - (iconImg ? (iw + 24) * 2 : 0);
    while (fs > 30 && ctx.measureText(title).width > maxTw) { fs -= 2; ctx.font = `900 ${fs}px ${FONT}`; }
    const tw = ctx.measureText(title).width;
    if (iconImg && iconImg.naturalWidth) {
      ctx.drawImage(iconImg, W / 2 - tw / 2 - iw - 24, fy + 140 - ih / 2, iw, ih);
      ctx.save(); ctx.translate(W / 2 + tw / 2 + 24 + iw, 0); ctx.scale(-1, 1); ctx.drawImage(iconImg, 0, fy + 140 - ih / 2, iw, ih); ctx.restore();
    }
    if (!th.plain) { ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = '#fff'; ctx.strokeText(title, W / 2, fy + 140); }
    ctx.fillStyle = th.plain ? (dark ? '#fff' : INK) : th.accent; ctx.fillText(title, W / 2, fy + 140);
    ctx.font = `800 30px ${FONT}`; ctx.fillStyle = dark ? 'rgba(255,255,255,.75)' : 'rgba(74,63,85,.75)';
    ctx.fillText(`${formatDate(date)}  ·  PosePop`, W / 2, fy + 218);
    return cv;
  }
  async function buildResult() {
    if (shots.some((s) => !s)) return;
    if (bgMode === 'remove' && seg.state !== 'ready') {
      seg.load().then(() => {
        if (seg.state === 'ready') { if (screen === 'result' && bgMode === 'remove') buildResult(); }
        else { bgMode = 'keep'; store.set('bg', 'keep'); renderFinish(); }
      });
    }
    renderFinish();
    await preloadTheme(theme);
    if (photoFilter === 'soft') await prepareFaces(shots);   // 뽀샤시는 얼굴 부분만
    const noteText = notes.map((n) => n ? n.text : '').join('');
    if (noteText && document.fonts) await Promise.race([document.fonts.load('60px "Nanum Pen Script"', noteText + '0123456789.'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
    stripCanvas = composeStrip();
    if (stripDeco.length) { await deco.prepare(stripDeco); deco.render(stripCanvas.getContext('2d'), stripDeco); }
    const photo = await exporter.make(stripCanvas, { date: sessionDate, title: titleOf(theme) });
    duo.sendLook({ filter: photoFilter, bg: bgMode, caption: customTitle, frameColor, frameBg: frameBgs[theme.id] || null, props: shots.map((s) => s && s.props) });
    if (stripPhoto) stripPhoto.release();
    stripPhoto = photo;
    $('#stripImg').src = photo.url;
    // 네컷 위에서 바로: 컷을 누르면 그 자리에 '다시 찍기 / 소품 조정'
    const box = $('#cutHits'); box.innerHTML = '';
    const tip = $('#editTip'); tip.textContent = t('tapToEdit'); tip.hidden = false;   // 컷을 누르면 사라지는 안내 말풍선
    const { W, H, pad, top, gap } = STRIP, cw = W - pad * 2, ch = Math.round(cw * 3 / 4);
    shots.forEach((s, i) => {
      const hit = document.createElement('div'); hit.className = 'cut-hit';
      Object.assign(hit.style, { left: pad / W * 100 + '%', top: (top + i * (ch + gap)) / H * 100 + '%', width: cw / W * 100 + '%', height: ch / H * 100 + '%' });
      const menu = document.createElement('div'); menu.className = 'cut-menu';
      const btn = (icon, label, fn, short = label) => { const x = document.createElement('button'); x.type = 'button'; x.innerHTML = icon; x.setAttribute('aria-label', label); x.title = label; x.dataset.l = short; x.onclick = (e) => { e.stopPropagation(); fn(); }; menu.append(x); };
      if (notes[i]) {   // 글 카드 칸: 글 고치기 · 사진으로 되돌리기
        btn(ICON_PEN, t('msgEdit'), () => openMsg(i));
        btn(ICON_PHOTO, t('toPhoto'), async () => { notes[i] = null; await buildResult(); }, t('toPhotoShort'));
      } else {
      const r = document.createElement('button'); r.type = 'button'; r.innerHTML = ICON_RETAKE;
      r.setAttribute('aria-label', t('retake')); r.title = t('retake'); r.dataset.l = t('retake');
      r.onclick = (e) => { e.stopPropagation(); pendingIndices = [i]; updateStartButton(); renderSlots(); nav.go('camera', { replace: true }); };
      menu.append(r);
      if (!theme.plain) {
        const ad = document.createElement('button'); ad.type = 'button'; ad.innerHTML = ICON_ADJUST;
        ad.setAttribute('aria-label', t('adjust')); ad.title = t('adjust'); ad.dataset.l = t('adjustShort');
        ad.onclick = (e) => { e.stopPropagation(); openEdit(i); };
        menu.append(ad);
      }
      btn(ICON_PEN, t('toNote'), () => openMsg(i), t('toNoteShort'));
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
  // 네컷 저장 (같이 찍기 중이면 친구에게도 알린다)
  async function shareFile() {
    if (await exporter.save(stripPhoto)) { duo.saved(); stat('save', theme.id); }
  }

  // ---------- 5. 네컷 두 장 합치기 (4×6 인화) ----------
  const combine = { imgs: [null, null], photo: null, turn: 0, side: 0 };
  const ccv = $('#combineCanvas'), cctx = ccv.getContext('2d');
  // mode: 'none' 둘 다 비움 / 'left' 방금 찍은 네컷을 왼쪽에 / 'both' 같은 네컷 2장
  function openCombine(mode) {
    const cur = stripCanvas && shots.every(Boolean) ? stripCanvas : null;
    combine.imgs = [mode !== 'none' ? cur : null, mode === 'both' ? cur : null];
    nav.go('combine');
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
    const turn = ++combine.turn;   // 빨리 여러 번 그려도 마지막 것만 남긴다
    if (combine.photo) { combine.photo.release(); combine.photo = null; }
    if (ready) {
      exporter.make(ccv, { title: '4×6', suffix: '4x6-mix' }).then((photo) => {
        if (turn !== combine.turn) { photo.release(); return; }
        combine.photo = photo;
      });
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
    if (!combine.photo) { toast(t('combineNeed')); return; }
    exporter.save(combine.photo).then((ok) => ok && stat('save4x6'));
  };
  $('#btnSettings').onclick = () => openCombine('none');
  // 사진 크게 보기 (zoom.js): 네컷 결과 / 4×6 종이
  $('#btnZoom').onclick = (e) => { e.stopPropagation(); if (stripPhoto) window.PosePopZoom.open(stripPhoto.url, t('zoomHint')); };
  $('#btnZoom46').onclick = (e) => { e.stopPropagation(); window.PosePopZoom.open((combine.photo && combine.photo.url) || ccv.toDataURL('image/jpeg', 0.9), t('zoomHint')); };
  // Walgreens 1시간 인화 (print.js). 설정에서 켜야 버튼이 보인다
  const printer = window.PosePopPrint({ t, toast, base: () => (CFG.printUrl || CFG.signalUrl || '').replace(/\/$/, ''), getFile: () => combine.photo && combine.photo.file });
  // 시험용: 주소 뒤에 ?wg=1 을 붙이면 설정이 꺼져 있어도 버튼이 보인다 (그 폰에 기억됨, ?wg=0 으로 끄기)
  { const q = new URLSearchParams(location.search).get('wg'); if (q === '1') store.set('wgTest', true); else if (q === '0') store.set('wgTest', false); }
  $('#btnWalgreens').hidden = !((CFG.walgreens || store.get('wgTest', false)) && (CFG.printUrl || CFG.signalUrl));
  $('#btnWalgreens').onclick = () => printer.open();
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
  // 카카오톡 공유 카드 보내기 (준비가 안 됐으면 false → 다른 방법으로)
  function kakaoSend(o) {
    if (!kakaoReady) { prepKakao(); return false; }
    try { Kakao.Share.sendDefault(o); return true; } catch (e) { console.warn(e); return false; }
  }
  $('#btnKakao').addEventListener('click', () => stat('kakao'));
  $('#btnKakao').onclick = async () => {
    if (kakaoReady) {   // 주소 글씨 없이 그림·제목·[포즈팝 열기] 버튼 카드로 보내기
      try {
        const link = { mobileWebUrl: APP_URL, webUrl: APP_URL };
        Kakao.Share.sendDefault({
          objectType: 'feed',
          content: { title: lang === 'ko' ? '포즈팝 PosePop' : 'PosePop', description: t('shareText'), imageUrl: APP_URL + 'og-image.png?v=2', imageWidth: 1200, imageHeight: 630, link },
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
  const edit = { i: 0, sel: 0 };
  const ecv = $('#editCanvas'), ectx = ecv.getContext('2d');
  function openEdit(i) { edit.i = i; edit.sel = 0; nav.go('edit'); renderEdit(); }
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
  // 끌기 = 옮기기 · 두 손가락 = 크기 · 돌리기 (gesture.js). 좌표는 컷 픽셀
  let editBase = null;
  window.PosePopGesture(ecv, {
    map: (e) => { const q = toCut(e); return [q.x * CUT_W, q.y * CUT_H]; },
    down: ([x, y]) => { const k = hitTest({ x: x / CUT_W, y: y / CUT_H }); if (k >= 0) edit.sel = k; renderEdit(); },
    begin: () => { const pr = shots[edit.i].props[edit.sel]; editBase = pr ? { ...pr } : null; },
    move: ({ dx, dy, k, turn, n }) => {
      const pr = shots[edit.i].props[edit.sel], B = editBase; if (!pr || !B) return;
      pr.x = Math.min(1.1, Math.max(-0.1, B.x + dx / CUT_W)); pr.y = Math.min(1.1, Math.max(-0.1, B.y + dy / CUT_H));
      if (n > 1) { pr.w = Math.min(1.4, Math.max(0.04, B.w * k)); pr.r = (B.r || 0) + turn * 180 / Math.PI; }
      renderEdit();
    },
  });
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
  $('#btnEditDone').onclick = () => nav.back();

  // 앱 안에서 띄우는 확인 창 (아이폰 기본 알림창 대신). 버튼 두 개: stay(왼쪽) / go(오른쪽)
  function ask({ title, body = '', stay, go, onStay, onGo }) {
    const dlg = $('#leaveDlg');
    $('#leaveTitle').textContent = title; $('#leaveBody').textContent = body;
    $('#leaveStay').textContent = stay; $('#leaveGo').textContent = go;
    $('#leaveStay').onclick = () => { dlg.close(); if (onStay) onStay(); };
    $('#leaveGo').onclick = () => { dlg.close(); if (onGo) onGo(); };
    if (!dlg.open) dlg.showModal();
  }

  // 창 바깥(어두운 곳)을 누르면 닫기 — 고르기·안내 창만. 확인 창·주문 창은 실수로 닫히지 않게 제외
  ['#connectDlg', '#codeDlg', '#remoteDlg', '#duoDlg', '#appQrDlg', '#settingsDlg'].forEach((id) => {
    const dlg = $(id); if (!dlg) return;
    dlg.addEventListener('click', (e) => {
      if (e.target !== dlg) return;
      const r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
    });
  });

  // ---------- 다른 전화기 연결 (리모컨 촬영: remote.js / 멀리서 같이 찍기: duo.js) ----------
  function randomCode() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = '';
    crypto.getRandomValues(new Uint8Array(6)).forEach((n) => { s += A[n % A.length]; });
    return s;
  }
  function drawQR(text, cv = $('#qr')) {
    const m = window.PosePopQR(text), n = m.length, c = cv.getContext('2d');
    const q = 4, size = n + q * 2, s = Math.floor(cv.width / size), off = Math.floor((cv.width - s * size) / 2);
    c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = INK;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x]) c.fillRect(off + (x + q) * s, off + (y + q) * s, s, s);
  }
  // 중계 서버 방에 들어가기 (role: host | viewer)
  function openSignal(room, role) {
    const base = CFG.signalUrl.replace(/\/$/, '').replace(/^http/, 'ws');
    return new WebSocket(`${base}/room/${room}?role=${role}`);
  }
  const waitCamera = () => cam.ready();
  // 방장 꾸미기(필터·문구·프레임 색·배경·소품 위치)를 친구 폰에 그대로
  async function applyLook(m) {
    photoFilter = m.filter || 'none'; customTitle = m.caption || '';
    if (m.frameColor) frameColor = m.frameColor;
    if (m.frameBg) frameBgs[theme.id] = m.frameBg;
    if (Array.isArray(m.props)) m.props.forEach((p, i) => { if (p && shots[i]) shots[i].props = p; });
    if (m.bg === 'remove' && seg.state !== 'ready') await seg.load();
    bgMode = m.bg === 'remove' && seg.state === 'ready' ? 'remove' : 'keep';
    if (screen === 'result' && shots.every(Boolean)) await buildResult();
  }
  // 두 모듈이 앱 본체에서 쓰는 것 (여기 적힌 것만 주고받는다)
  const app = {
    t, toast, show, nav, sleep, ask, chooseTheme, runSession, buildResult, renderSlots, updateStartButton, shareFile,
    drawProps, drawVideo, coverRect, roundRect, drawQR, randomCode, openSignal, waitCamera, applyLook,
    openConnect: () => openConnect(), updateConnectButton: () => updateConnectButton(),
    signalReady: () => !!CFG.signalUrl,
    APP_URL: 'https://posepop.pages.dev/',
    isIOS: () => isIOS,
    openUrl: (u) => { if (window.__posepopOpenUrl) window.__posepopOpenUrl(u); else location.href = u; },
    kakaoSend: (o) => kakaoSend(o),
    abort: () => { abortShoot = true; },
    getIce: () => ice.get(), THEMES, CUT_W, CUT_H, FONT, INK, video, preview,
    get screen() { return screen; }, get theme() { return theme; }, get shots() { return shots; },
    get shooting() { return shooting; }, get stream() { return cam.stream; }, get facing() { return facing; },
    get stripSaved() { return !!(stripPhoto && stripPhoto.saved); },
    get pendingIndices() { return pendingIndices; }, set pendingIndices(v) { pendingIndices = v; },
  };
  const remote = window.PosePopRemote(app);
  const duo = window.PosePopDuo(app);
  const deco = window.PosePopDeco({ lang: () => lang, ask: (o) => ask(o), nav });
  // 캐릭터 (costume.js): 얼굴은 카메라, 몸은 캐릭터 그림
  costume = window.PosePopCostume({
    version: APP_VERSION, video,
    lang: () => lang, screen: () => screen,
    mirror: () => facing === 'user',
    faces,
    sampleFace: () => CHAR_IMG.joy,
    flipCam: () => setFacing(facing === 'user' ? 'environment' : 'user'),
    icons: { retake: ICON_RETAKE, adjust: ICON_ADJUST },
    shutter: () => shutterSound(),
    zoom: (url) => url && window.PosePopZoom.open(url, t('zoomHint')),
    seg, store, toast, deco, exporter, nav, stat,
  });
  const retouch = window.PosePopRetouchUI({ t, nav });   // 얼굴 보정 (한 컷)
  // 한 컷 (single.js): 프레임 하나에 사진 한 장 (카메라 또는 앨범)
  single = window.PosePopSingle({
    video, t, lang: () => lang, screen: () => screen,
    mirror: () => facing === 'user', timer: () => timerSec,
    flipCam: () => setFacing(facing === 'user' ? 'environment' : 'user'),
    sampleFace: () => CHAR_IMG.joy,
    frameThemes: () => THEMES.filter((th) => th.frame && FRAMES[th.frame]),
    frameHex: (th) => frameHex(th), formatDate: (d) => formatDate(d),
    shutter: () => shutterSound(),
    zoom: (url) => url && window.PosePopZoom.open(url, t('zoomHint')),
    retouch, store, toast, deco, exporter, nav, stat,
  });
  renderThemes();
  // 촬영 화면 연결 버튼 이름: 지금 상태를 보여준다
  function updateConnectButton() {
    $('#btnRemote').textContent = duo.on ? t(duo.isHost ? 'duoActive' : 'duoLeave') : remote.linked ? t('remoteLinkedBtn') : t('connect');
  }
  function openConnect() { prepKakao(); $('#connectDlg').showModal(); }

  // ---------- 같이 찍기 창 (첫 화면 👥): 위는 친구 초대(내가 방장), 아래는 받은 코드로 들어가기 ----------
  // 코드는 창을 열 때 미리 만들어 보여주기만 하고, 카톡·문자 버튼을 눌러야 방이 열린다
  let hubCode = null;
  function openCodeDlg() {
    if (duo.on) { if (duo.isHost) duo.open(); return; }
    hubCode = randomCode(); $('#hubCode').textContent = hubCode;
    $('#codeInput').value = ''; $('#codeErr').hidden = true;
    prepKakao();
    $('#codeDlg').showModal(); document.activeElement && document.activeElement.blur();
  }
  function hubInvite(how) {
    if (!duo.invite(hubCode, how)) return;
    $('#codeDlg').close();
    if (screen !== 'camera') chooseTheme(THEMES.find((x) => x.id === theme.id) || THEMES[0]);   // 마지막에 쓴 테마로 시작 (나중에 바꿀 수 있음)
  }
  $('#btnInviteKakao').onclick = () => hubInvite('kakao');
  $('#btnInviteSms').onclick = () => hubInvite('sms');
  // 코드만 넣어도, 받은 링크나 메시지를 통째로 붙여 넣어도 코드만 골라낸다
  function parseCode(v) {
    const m = String(v).match(/[?&]duo=([A-Za-z0-9]+)/);
    const c = (m ? m[1] : String(v)).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    return /^[A-Z0-9]{6}$/.test(c) ? c : null;
  }
  $('#codeForm').onsubmit = (e) => {
    e.preventDefault();
    const c = parseCode($('#codeInput').value);
    if (!c) { const er = $('#codeErr'); er.textContent = t('codeBad'); er.hidden = false; return; }
    $('#codeDlg').close(); duo.join(c);
  };
  $('#codeInput').oninput = () => { $('#codeErr').hidden = true; };
  $('#btnCodeClose').onclick = () => $('#codeDlg').close();
  $('#btnJoinCode').onclick = openCodeDlg;
  $('#pickCode').onclick = () => { $('#connectDlg').close(); openCodeDlg(); };

  // ---------- 카톡 같은 앱 안 브라우저 → 사파리(기본 브라우저)로 넘기기 ----------
  // 앱 안 브라우저는 카메라·저장이 잘 안 되고, 홈 화면 포즈팝과 따로 놀아서 바깥 브라우저로 연다.
  const UA = navigator.userAgent;
  const inApp = /KAKAOTALK/i.test(UA) ? 'kakao' : / Line\//i.test(UA) ? 'line'
    : /Instagram|FBAN|FBAV|NAVER\(inapp|DaumApps|BAND\/|everytimeApp|; wv\)/i.test(UA) ? 'other' : null;
  const isIOS = /iPhone|iPad|iPod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function openOutside() {
    if (inApp === 'kakao') location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(location.href);
    else if (inApp === 'line' && !/openExternalBrowser=1/.test(location.search)) location.href = location.href + (location.search ? '&' : '?') + 'openExternalBrowser=1';
  }
  // 바깥 브라우저로 넘기고, 이 화면에는 안내 창을 남겨 둔다 ('그래도 여기서 열기'를 누르면 then)
  function inAppGate(then) {
    if (!inApp) { then(); return; }
    const b = t(isIOS ? 'safari' : 'browser'), can = inApp !== 'other';
    $('#inappTitle').textContent = t('inappTitle', b);
    $('#btnInappOpen').textContent = t('inappOpen', b);
    $('#btnInappOpen').hidden = !can; $('#inappOther').hidden = can;
    $('#btnInappOpen').onclick = openOutside;
    $('#btnInappStay').onclick = () => { $('#inappDlg').close(); then(); };
    $('#inappDlg').showModal();
    if (can) openOutside();
  }

  // ---------- 나가기 확인 (화면 표의 ask · askLeave) ----------
  function needLeaveAsk() {
    return shots.some(Boolean) && !(screen === 'result' && stripPhoto && stripPhoto.saved);
  }
  // unsaved: 다 찍었는데 저장 안 함 → '저장하고 나가기'를 권함 / 아니면 '찍던 것이 사라져요'
  function askLeave(unsaved = screen === 'result', save = shareFile) {
    ask({
      title: t(unsaved ? 'unsavedTitle' : 'leaveTitle'), body: t(unsaved ? 'unsavedBody' : 'leaveBody'),
      stay: t(unsaved ? 'unsavedSave' : 'leaveStay'), go: t(unsaved ? 'unsavedGo' : 'leaveGo'),
      onStay: () => { if (unsaved) save(); },
      onGo: () => nav.leave(),
    });
  }
  function leaveToHome() { shots = [null, null, null, null]; pendingIndices = [0, 1, 2, 3]; stripDeco = []; notes = [null, null, null, null]; return 'home'; }

  // 첫 화면: 두 탭을 옆으로 나란히 놓고, 밀면 옆 페이지가 손가락을 따라 함께 들어온다
  // 위쪽 흰 물방울은 앞쪽 끝이 먼저 쭈욱 늘어나고 뒤쪽 끝이 따라붙으며 옆 탭으로 옮겨간다
  const TABS = ['props', 'frames', 'chars', 'stickers', 'single', 'scenes'];
  let curP = Math.max(0, TABS.indexOf(homeTab)), pAnim = 0;
  // 물방울: 양 끝이 각각 스프링. 가는 쪽 끝은 탄력 있게 먼저, 뒤쪽 끝은 느긋하게 따라오며 살짝 출렁이고 멈춘다
  const drop = { L: null, R: null, vL: 0, vR: 0, tL: 0, tR: 0, raf: 0, last: 0 };
  function dropTargets(p) {
    const bs = $$('#themeTabs button');
    if (bs.length < 2 || !bs[0].offsetWidth) return false;
    const last = bs.length - 1, i0 = Math.max(0, Math.min(last - 1, Math.floor(p)));
    const a = bs[i0], b = bs[i0 + 1], f = Math.min(1, Math.max(0, p - i0));
    const o = p > last ? (p - last) * 50 : p < 0 ? p * 50 : 0;   // 끝에서 더 밀면 살짝 끌려감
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
    const box = $('#themeTabs');   // 탭이 한 화면에 다 안 들어가면: 물방울이 늘 보이게 탭 줄을 따라 넘긴다
    if (box.scrollWidth > box.clientWidth + 2) box.scrollLeft = Math.max(0, Math.min(box.scrollWidth - box.clientWidth, mid - box.clientWidth / 2));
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
  const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;   // 홈 화면 앱으로 열었나
  stat('open');
  if (standalone && !store.get('installedSeen', false)) { store.set('installedSeen', true); stat('install'); }
  document.querySelectorAll('.print-places .pp-row').forEach((a) => a.addEventListener('click', () => stat('print', a.querySelector('b').textContent)));
  document.querySelectorAll('.coffee-line').forEach((a) => a.addEventListener('click', () => stat('coffee')));
  document.addEventListener('touchstart', (e) => {
    if (screen !== 'home' || e.touches.length !== 1 || $('#remoteDlg').open) return;
    if (e.target.closest('.top, .lang, #themeTabs')) return;   // 탭 줄은 옆으로 넘겨 보는 곳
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
  const requestWakeLock = () => cam.wake(true), releaseWakeLock = () => cam.wake(false);

  // ---------- 버튼 ----------
  $('#btnLang').onclick = () => { lang = lang === 'ko' ? 'en' : 'ko'; store.set('lang', lang); applyText(); renderSlots(); };
  $('#btnStart').onclick = () => {
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    if (!audioCtx && cam.mic) setupAudio();
    if (shooting) { abortShoot = true; duo.stopPressed(); return; }
    duo.beforeStart(runSession);
  };
  // 카메라 앞/뒤 바꾸기 (소품 촬영 설정 · 캐릭터 🔄 버튼이 같이 쓴다)
  function setFacing(v) { facing = v; store.set('facing', v); stopCamera(); startCamera(); }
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
    make($('#segCam'), [['user', t('front')], ['environment', t('rear')]], facing, setFacing);
    make($('#segFace'), [['off', t('off')], ['on', t('on')]], faceMode, (v) => { faceMode = v; store.set('face', v); if (v === 'on' && !theme.plain) loadFaceDetector(); });
    $('#optFace').hidden = theme.plain;
    // 사진 위 작은 버튼 · 아래 글씨 링크 (위 설정과 같은 값)
    $('#chipTimer').textContent = '⏱ ' + t('sec', timerSec);
    $('#chipSound').textContent = (soundMode === 'off' ? '🔇 ' : '🎤 ') + t('soundChip') + ' ' + t(soundMode);
    $('#btnFace').textContent = '🙂 ' + t('faceFollow') + ' · ' + t(faceMode === 'on' ? 'onState' : 'offState');
    $('#btnFace').hidden = theme.plain;
  }
  const cycle = (list, cur) => list[(list.indexOf(cur) + 1) % list.length];
  $('#chipTimer').onclick = () => { if (shooting) return; timerSec = cycle([3, 5, 10], timerSec); store.set('timer', timerSec); renderSegs(); };
  $('#chipSound').onclick = () => {
    if (shooting) return;
    const wasOff = soundMode === 'off'; soundMode = cycle(['off', 'low', 'mid', 'high'], soundMode); store.set('sound', soundMode);
    if (wasOff !== (soundMode === 'off')) { stopCamera(); startCamera(); }   // 마이크를 켜고 끄려면 다시 연결
    renderSegs();
  };
  $('#btnFace').onclick = () => {
    if (shooting) return;
    faceMode = faceMode === 'on' ? 'off' : 'on'; store.set('face', faceMode);
    if (faceMode === 'on' && !theme.plain) loadFaceDetector();
    renderSegs();
  };
  $('#btnCamFlip').onclick = () => { if (!shooting) { setFacing(facing === 'user' ? 'environment' : 'user'); renderSegs(); } };
  $('#btnCamBack').onclick = () => { if (!shooting && !duo.isGuest) nav.back(); };
  document.addEventListener('click', () => { $$('#cutHits .cut-hit.on').forEach((h) => h.classList.remove('on')); });
  $('#btnBack').onclick = () => nav.back();
  $('#btnRemote').onclick = () => {
    if (duo.on) { if (duo.isHost) duo.open(); else duo.leaveAsk(); return; }
    if (remote.linked) { remote.open(); return; }
    openConnect();
  };
  $('#pickRemote').onclick = () => { $('#connectDlg').close(); remote.open(); };
  $('#pickDuo').onclick = () => { $('#connectDlg').close(); duo.open(); };
  $('#btnConnectClose').onclick = () => $('#connectDlg').close();
  $('#remoteBack').onclick = () => { $('#remoteDlg').close(); openConnect(); };
  $('#duoBack').onclick = duo.back;
  $('#btnRemoteClose').onclick = () => $('#remoteDlg').close();

  $('#btnDuoKakao').onclick = duo.sendKakao;
  $('#btnDuoSms').onclick = duo.sendSms;
  $('#btnDuoResend').onclick = duo.share;
  $('#btnDuoEnd').onclick = () => duo.end();
  $('#btnMic').onclick = duo.toggleMic;
  $('#btnDuoLeave').onclick = duo.leaveAsk;
  $('#btnDuoClose').onclick = () => $('#duoDlg').close();
  $('#btnSave').onclick = () => shareFile();
  // 꾸미기: 꾸미기 전 네컷 위에서 꾸미고, 돌아오면 다시 만든다
  $('#btnDeco').onclick = () => {
    if (shots.some((x) => !x)) return;
    deco.open(composeStrip(), stripDeco, async (items) => { stripDeco = items; await buildResult(); });
  };
  $('#btnPrint').onclick = () => openCombine('both');

  // 오디오는 사용자 터치 후에만 켜지는 브라우저가 많아서 첫 터치에 깨운다
  document.addEventListener('pointerdown', () => {
    if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); if (cam.mic) setupAudio(); } catch { /* 무시 */ } }
    else if (audioCtx.state === 'suspended') audioCtx.resume();
    duo.resumeAudio();
  }, { capture: true });

  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js?v=' + APP_VERSION).catch(() => {});   // 주소가 바뀌면 서비스워커도 새로 설치

  $$('[data-edit]').forEach((b) => { b.innerHTML = EDIT_ICONS[b.dataset.edit]; });
  $('#btnEditDone').innerHTML = EDIT_ICONS.done;
  $('#ver').textContent = 'v' + APP_VERSION;
  applyText();
  renderSlots();
  loop();
  { const dc = new URLSearchParams(location.search).get('duo');
    inAppGate(() => { if (dc && /^[A-Z0-9]{4,10}$/.test(dc)) duo.join(dc); }); }

  // 테스트용 훅
  window.__posepop = { get face() { return face; }, get theme() { return theme; }, get shots() { return shots; }, get screen() { return screen; }, get level() { return level; }, get ambient() { return ambientDb; }, chooseTheme, THEMES, get bg() { return bgMode; }, get seg() { return seg.state; }, duo, remote, get costume() { return costume; }, get single() { return single; } };
})();
