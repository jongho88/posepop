/* 포즈팝 얼굴 보정 화면 — 룩 고르기 · 피부 · 화장 · 모양. 계산은 retouch.js, 얼굴 점은 lib/face (모두 폰 안에서만 처리)
 *   const ui = PosePopRetouchUI({ t, nav })
 *   ui.open(photoCanvas, settings | null, (canvas, settings) => …)   // '완료'를 누르면 보정한 사진을 돌려준다
 */
window.PosePopRetouchUI = function (app) {
  'use strict';
  const $ = (s) => document.querySelector(s), t = app.t;
  const MAX = 1500;   // 보정하는 사진의 긴 쪽 (폰 메모리에 맞춤)
  const KEYS = ['skin', 'spot', 'tone', 'dark', 'teeth', 'eye', 'liner', 'shadow', 'brow', 'lip', 'blush', 'contour', 'big', 'jaw', 'nose', 'face'];
  const TABS = {
    rtLook: null,
    rtSkin: ['skin', 'spot', 'tap', 'tone', 'dark', 'teeth'],
    rtMake: ['lip', 'blush', 'eye', 'liner', 'shadow', 'brow', 'contour'],
    rtShape: ['big', 'jaw', 'nose', 'face'],
  };
  // 세기 100일 때의 값. 룩마다 START 세기로 시작하고 '세기' 막대로 조절한다. 룩마다 특징 하나씩만 다르게
  //        피부결 잡티 톤 다크 치아 눈 라인 섀도 눈썹 입술 볼 음영   (모양은 룩에 넣지 않는다 — 원하는 사람만 직접)
  const LOOKS = {
    none:    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    natural: [36, 60, 14, 36, 14, 12, 0, 0, 0, 0, 0, 0],                 // 피부만 정리, 화장 없음
    pure:    [36, 60, 70, 36, 30, 16, 0, 0, 0, 46, 14, 0, 'rose'],       // 맑고 환한 피부 + 분홍 입술
    fresh:   [30, 50, 14, 30, 16, 16, 0, 0, 0, 56, 64, 0, 'coral'],      // 발그레한 볼 + 코랄 입술
    chic:    [30, 50, 0, 30, 10, 40, 76, 50, 36, 50, 0, 64, 'mlbb'],     // 또렷한 눈매 + 음영 + 누드 입술
  };
  const START = { none: 0, natural: 30, pure: 40, fresh: 50, chic: 60 };
  // amts: 이 사진에서 직접 바꾼 세기 (룩마다 따로 기억)
  const setLook = (v, id) => { v.amts = v.amts || {}; v.amt = v.amts[id] == null ? START[id] : v.amts[id]; LOOKS[id].forEach((x, i) => { if (i < 12) v[KEYS[i]] = Math.round(x * v.amt / 100); else v.lipColor = x; }); v.look = id; };
  const fresh = () => { const v = { lipColor: 'rose', taps: [] }; for (const k of KEYS) v[k] = 0; setLook(v, 'natural'); return v; };

  const root = $('#retouch'), cv = $('#rtCanvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  const D = { open: false, src: null, photo: null, rt: null, v: fresh(), tab: 'rtLook', cur: {}, held: false, q: 0, job: 0, onDone: null, ok: false };
  const say = (k) => { $('#rtMsg').textContent = k ? t(k) : ''; };
  const pause = () => new Promise((r) => setTimeout(r, 40));

  // ---------- 얼굴 점 찾기 (처음 열 때만 내려받기) ----------
  let libWait = null, mesh = null, found = [];
  const loadLib = () => (libWait = libWait || new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'lib/face/face_mesh.js'; s.onload = ok; s.onerror = () => { s.remove(); libWait = null; no(new Error('face lib')); }; document.head.append(s);
  }));
  async function findFaces(c) {
    if (window.__posepopFakeMesh) return window.__posepopFakeMesh(c);   // 시험용
    await loadLib();
    if (!mesh) {
      const m = new window.FaceMesh({ locateFile: (f) => 'lib/face/' + f });
      m.setOptions({ staticImageMode: true, maxNumFaces: 4, refineLandmarks: true, minDetectionConfidence: 0.5 });
      m.onResults((r) => { found = r.multiFaceLandmarks || []; });
      await m.initialize(); mesh = m;
    }
    found = []; await mesh.send({ image: c });
    return found.map((f) => f.map((p) => ({ x: p.x * c.width, y: p.y * c.height })));
  }

  function draw() {
    if (D.q) return;
    D.q = requestAnimationFrame(() => {
      D.q = 0; if (!D.open || !D.photo) return;
      if (D.held || !D.rt) cx.drawImage(D.photo, 0, 0); else D.rt.draw(cx, D.v);
    });
  }

  async function open(src, settings, onDone) {
    if (D.open) return;
    const job = ++D.job;
    D.open = true; D.ok = false; D.onDone = onDone; D.held = false; D.tab = 'rtLook';
    D.v = settings ? JSON.parse(JSON.stringify(settings)) : fresh();
    root.hidden = false; document.body.classList.add('deco-on');
    app.nav.overlay({ close, swipe: false });
    if (D.src !== src) {
      D.src = src; D.rt = null;
      const k = Math.min(1, MAX / Math.max(src.width, src.height)), c = document.createElement('canvas');
      c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
      const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
      D.photo = c;
    }
    cv.width = D.photo.width; cv.height = D.photo.height;
    ui(); draw();
    if (D.rt) { say('rtLookHint'); return; }
    $('#rtTools').inert = true; $('#rtDone').disabled = true;
    say(mesh ? 'rtFind' : 'rtFirst'); await pause();
    let faces = null;
    try { faces = await findFaces(D.photo); } catch (e) { console.warn('retouch', e); mesh = null; }
    if (job !== D.job || !D.open) return;
    if (faces && faces.length) {
      say('rtWork'); await pause();
      if (job !== D.job || !D.open) return;
      try { const r = window.PosePopRetouch(D.photo, faces); if (r.count) D.rt = r; } catch (e) { console.warn('retouch', e); faces = null; }
    }
    if (!D.rt) { say(faces ? 'rtNone' : 'rtFail'); return; }
    $('#rtTools').inert = false; $('#rtDone').disabled = false;
    say('rtLookHint'); draw();
  }
  // 뒤로 = 취소, 완료 = 적용
  function close() {
    if (!D.open) return;
    const job = ++D.job;
    if (D.ok && D.rt) {
      const c = document.createElement('canvas'); c.width = D.photo.width; c.height = D.photo.height;
      D.rt.draw(c.getContext('2d', { willReadFrequently: true }), D.v);
      const v = JSON.parse(JSON.stringify(D.v)), cb = D.onDone;
      setTimeout(() => { if (job === D.job) cb(c, v); }, 0);
    }
    D.open = false; D.onDone = null; root.hidden = true; document.body.classList.remove('deco-on');
  }

  // ---------- 조절 ----------
  const btn = (text, on, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (on) b.className = 'on'; b.onclick = fn; return b; };
  const cur = () => (TABS[D.tab] ? D.cur[D.tab] || TABS[D.tab][0] : null);
  const lookOn = () => !TABS[D.tab] && D.v.look && D.v.look !== 'none';   // 룩 세기 막대를 보일 때
  function ui() {
    $('#rtTitle').textContent = t('rtTitle'); $('#rtDone').textContent = t('rtDone'); $('#rtCmp').textContent = t('rtCmp');
    $('#rtTapHint').textContent = t('rtTapHint'); $('#rtUndo').textContent = t('rtUndo');
    $('#rtTabs').replaceChildren(...Object.keys(TABS).map((k) => btn(t(k), k === D.tab, () => { D.tab = k; $('#rtChips').scrollLeft = 0; ui(); })));
    const chips = $('#rtChips'), left = chips.scrollLeft, c = cur(), v = D.v;
    if (!c) chips.replaceChildren(...Object.keys(LOOKS).map((id) => btn(t('rt_' + id), v.look === id, () => { setLook(v, id); if (id === 'none') { v.taps = []; for (const k of TABS.rtShape) v[k] = 0; } ui(); draw(); })));
    else chips.replaceChildren(...TABS[D.tab].map((k) => {
      const b = btn(t('rt_' + k), k === c, () => { D.cur[D.tab] = k; ui(); }), n = document.createElement('small');
      n.textContent = k === 'tap' ? v.taps.length || '' : v[k]; b.append(n); return b;
    }));
    chips.scrollLeft = left;
    $('#rtSlide').hidden = c ? c === 'tap' : !lookOn(); $('#rtAmt').hidden = !!c; $('#rtAmt').textContent = t('rtAmt'); $('#rtTap').hidden = c !== 'tap'; $('#rtLips').hidden = c !== 'lip';
    $('#rtUndo').disabled = !v.taps.length;
    if (c && c !== 'tap') { $('#rtVal').value = v[c]; $('#rtNum').textContent = v[c]; $('#rtVal').setAttribute('aria-label', t('rt_' + c)); }
    if (lookOn()) { $('#rtVal').value = v.amt == null ? START[v.look] : v.amt; $('#rtNum').textContent = $('#rtVal').value; $('#rtVal').setAttribute('aria-label', t('rtAmt')); }
    if (c === 'lip') $('#rtLips').replaceChildren(...Object.entries(window.PosePopRetouch.LIPS).map(([id, rgb]) => {
      const b = btn('', v.lipColor === id, () => { v.lipColor = id; v.look = ''; ui(); draw(); }); b.style.background = `rgb(${rgb})`; b.setAttribute('aria-label', t('rtl_' + id)); return b;
    }));
  }
  $('#rtVal').oninput = (e) => {
    const c = cur(); if (c === 'tap') return;
    if (!c) { if (lookOn()) { (D.v.amts = D.v.amts || {})[D.v.look] = +e.target.value; setLook(D.v, D.v.look); $('#rtNum').textContent = D.v.amt; draw(); } return; }
    D.v[c] = +e.target.value; D.v.look = ''; $('#rtNum').textContent = D.v[c]; const n = $('#rtChips .on small'); if (n) n.textContent = D.v[c]; draw();
  };
  $('#rtUndo').onclick = () => { D.v.taps.pop(); ui(); draw(); };
  const hold = (on) => { if (D.held !== on) { D.held = on; draw(); } };
  $('#rtCmp').addEventListener('pointerdown', () => hold(true));
  cv.addEventListener('pointerdown', (e) => {
    if (!D.rt) return; say('');
    if (cur() !== 'tap') { hold(true); return; }
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (D.v.taps.length < 60) { D.v.taps.push(D.rt.unwarp(x, y, D.v)); ui(); draw(); }
  });
  for (const n of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(n, () => hold(false));
  for (const el of [cv, $('#rtCmp')]) el.addEventListener('contextmenu', (e) => e.preventDefault());
  $('#rtBack').onclick = () => app.nav.back();
  $('#rtDone').onclick = () => { D.ok = true; app.nav.back(); };

  return { open, isOpen: () => D.open, _state: D };
};
