/* 포즈팝 한 컷 — 프레임 하나에 사진 한 장. 4×6 세로(1200×1800) 또는 가로(1800×1200)
 * 카메라로 찍거나 앨범 사진을 불러와서, 꾸밈 프레임(frames.js)을 씌우고 꾸미기(deco.js)까지.
 *   const single = PosePopSingle(app)
 *   single.list → 첫 화면 카드 (폴라로이드 + 꾸밈 프레임들)   single.open(id)   single.drawThumb(ctx, item)
 */
window.PosePopSingle = function (app) {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const FR = window.PosePopFrames, HAND = FR.HAND;
  const INK = '#4a3f55';
  const FONT = '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR",sans-serif';
  // 사진 창 자리 (frames.js 의 footer 는 창 바로 아래 fy 기준으로 +130 · +240 에 글을 쓴다)
  const SIZE = {
    v: { W: 1200, H: 1800, win: { x: 80, y: 80, w: 1040, h: 1370 } },
    h: { W: 1800, H: 1200, win: { x: 90, y: 70, w: 1620, h: 830 } },
  };
  const tx = (k) => app.t(k);

  // ---------- 폴라로이드 (한 컷 전용 기본 프레임) ----------
  const polaroid = {
    bg: '#ffffff', bgs: ['#ffffff', '#fdf3e6', '#fde4ec', '#e3f0fb', '#e8f4e4'],
    shape(ctx, i, x, y, w, h) { ctx.rect(x, y, w, h); },
    page(ctx, W, H, S) {
      ctx.fillStyle = S.bg; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(74,63,85,.08)'; ctx.lineWidth = 3; ctx.strokeRect(1.5, 1.5, W - 3, H - 3);
    },
    back(ctx, i, r) { ctx.fillStyle = '#ece8e3'; ctx.fillRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4); },
    front(ctx, i, r) {   // 사진 안쪽 가장자리에 아주 옅은 그림자
      const g = ctx.createLinearGradient(0, r.y, 0, r.y + 40); g.addColorStop(0, 'rgba(0,0,0,.10)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, 40);
    },
    footer(ctx, W, fy, S) {
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK;
      let fs = 130; ctx.font = `${fs}px ${HAND}`;
      while (fs > 60 && ctx.measureText(S.title).width > W - 200) { fs -= 6; ctx.font = `${fs}px ${HAND}`; }
      ctx.fillText(S.title, W / 2, fy + 125);
      ctx.font = `56px ${HAND}`; ctx.fillStyle = 'rgba(74,63,85,.6)'; ctx.fillText(S.date, W / 2, fy + 235);
      ctx.restore();
    },
  };
  const POLA = { id: 's-polaroid', frame: '_polaroid', bg: '#ffffff', title: { ko: '오늘의 한 컷', en: 'Today' }, name: { ko: '폴라로이드', en: 'Polaroid' } };
  const frameOf = (th) => (th.frame === '_polaroid' ? polaroid : FR[th.frame]);
  const list = () => [POLA, ...app.frameThemes()];

  // ---------- 상태 ----------
  const S = {
    th: POLA, o: app.store.get('sgOrient', 'v') === 'h' ? 'h' : 'v',
    photo: null, pos: null, from: 'cam', title: '', deco: [], date: new Date(),
    busy: false, count: null, flash: 0, raf: 0, lay: null, layKey: '',
  };
  let out = null;   // 저장할 사진 (export.js)

  function info(th = S.th, o = S.o) {
    const Z = SIZE[o], F = frameOf(th);
    const bg = th === POLA ? (app.store.get('sgPolaBg', polaroid.bg)) : app.frameHex(th);
    const title = S.title.trim() || th.title[app.lang()];
    return { Z, F, S2: { INK, FONT, HAND, lang: app.lang(), bg, title, date: app.formatDate(S.date) } };
  }
  // 바탕 + 뒤 꾸밈 / 앞 꾸밈 + 아래 글 — 배율 k 로 미리 그려 두기
  function layers(th, o, k) {
    const { Z, F, S2 } = info(th, o), { W, H, win } = Z;
    const r = { ...win, k: win.w / 992 };
    const mk = () => { const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const x = c.getContext('2d'); x.scale(k, k); return [c, x]; };
    const [under, ux] = mk(), [over, ox] = mk();
    ux.save(); F.page(ux, W, H, S2); ux.restore();
    ux.save(); F.back(ux, 0, r, S2); ux.restore();
    ox.save(); F.front(ox, 0, r, S2); ox.restore();
    ox.save(); F.footer(ox, W, win.y + win.h, S2); ox.restore();
    return { under, over, k, Z, F };
  }
  // 사진을 창에 꽉 차게 (pos: 사용자가 옮긴 자리 { dx, dy, s })
  function drawPhoto(x, src, win, mirror, pos) {
    const sw = src.videoWidth || src.width, sh = src.videoHeight || src.height;
    if (!sw) return;
    const p = pos || { dx: 0, dy: 0, s: 1 };
    const s = Math.max(win.w / sw, win.h / sh) * p.s, dw = sw * s, dh = sh * s;
    const cx = win.x + win.w / 2 + p.dx * win.w, cy = win.y + win.h / 2 + p.dy * win.h;
    x.save();
    if (mirror) { x.translate(cx * 2, 0); x.scale(-1, 1); }
    x.drawImage(src, cx - dw / 2, cy - dh / 2, dw, dh);
    x.restore();
  }
  function compose(L, src, mirror, pos) {
    const { Z, F, k } = L, { win } = Z;
    const c = document.createElement('canvas'); c.width = L.under.width; c.height = L.under.height;
    const x = c.getContext('2d');
    x.drawImage(L.under, 0, 0);
    x.save(); x.scale(k, k); x.beginPath(); F.shape(x, 0, win.x, win.y, win.w, win.h); x.clip();
    if (src) drawPhoto(x, src, win, mirror, pos);
    else { x.fillStyle = '#e9e4de'; x.fillRect(win.x, win.y, win.w, win.h); }
    x.restore();
    x.drawImage(L.over, 0, 0);
    return c;
  }

  // ---------- 첫 화면 카드 (400×300) ----------
  async function drawThumb(c, th) {
    const face = app.sampleFace();
    const L = layers(th, 'v', 0.155);
    const img = compose(L, face && face.width ? face : null, false, { dx: 0, dy: 0.12, s: 0.9 });
    c.fillStyle = '#f4efe9'; c.fillRect(0, 0, 400, 300);
    const h = 280, w = h * 2 / 3, x0 = (400 - w) / 2;
    c.save(); c.shadowColor = 'rgba(74,63,85,.22)'; c.shadowBlur = 10; c.shadowOffsetY = 3;
    c.drawImage(img, x0, 10, w, h); c.restore();
  }

  // ---------- 촬영 화면 ----------
  const live = $('#sgCanvas'), lx = live.getContext('2d');
  function liveLayers() {
    const key = S.th.id + S.o + app.lang() + S.title;
    if (S.layKey !== key) { S.lay = layers(S.th, S.o, S.o === 'v' ? 0.4 : 0.4); S.layKey = key; live.width = S.lay.under.width; live.height = S.lay.under.height; fitLive(); }
    return S.lay;
  }
  function open(id) {
    S.th = list().find((x) => x.id === id) || POLA;
    S.photo = null; S.pos = null; S.deco = []; S.title = ''; S.date = new Date(); S.busy = false; S.count = null; S.layKey = '';
    $('#sgLive').hidden = false; $('#sgDone').hidden = true;
    setText(); renderOrient();
    liveLayers();
    cancelAnimationFrame(S.raf); S.raf = requestAnimationFrame(tick);
  }
  function leave() { cancelAnimationFrame(S.raf); S.raf = 0; S.busy = false; S.count = null; }
  function tick() {
    S.raf = requestAnimationFrame(tick);
    if (app.screen() !== 'single' || $('#sgLive').hidden) return;
    const L = liveLayers(), v = app.video;
    const c = compose(L, v.videoWidth ? v : null, app.mirror(), null);
    lx.clearRect(0, 0, live.width, live.height); lx.drawImage(c, 0, 0);
    if (S.count != null) {
      lx.save(); lx.font = `900 ${Math.round(Math.min(live.width, live.height) * 0.36)}px ${FONT}`; lx.textAlign = 'center'; lx.textBaseline = 'middle';
      lx.lineWidth = live.width * 0.02; lx.strokeStyle = INK; lx.lineJoin = 'round';
      lx.strokeText(S.count, live.width / 2, live.height * 0.45); lx.fillStyle = '#fff'; lx.fillText(S.count, live.width / 2, live.height * 0.45);
      lx.restore();
    }
    if (S.flash > 0) { lx.fillStyle = `rgba(255,255,255,${S.flash})`; lx.fillRect(0, 0, live.width, live.height); S.flash = Math.max(0, S.flash - 0.08); }
  }
  // 한 화면에 다 들어가게: 남은 높이에 맞춘다 (촬영 버튼이 늘 보이게)
  function fitLive() {
    if ($('#sgLive').hidden || app.screen() !== 'single') return;
    const stage = $('#sgLive .sg-stage'), top = stage.getBoundingClientRect().top;
    const rest = $('#sgLive .sg-bottom').offsetHeight + 30;
    const h = Math.max(200, window.innerHeight - top - rest), ar = live.width / live.height;
    live.style.width = Math.min(stage.clientWidth, h * ar) + 'px';
  }
  window.addEventListener('resize', fitLive);

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function shoot() {
    if (S.busy) return;
    S.busy = true; $('#sgShoot').disabled = true;
    try {
      const n0 = Math.min(5, Number(app.timer()) || 3);   // 한 컷은 길게 기다릴 필요 없이 최대 5초
      for (let n = n0; n >= 1 && S.busy; n--) { S.count = n; await wait(1000); }
      S.count = null;
      if (!S.busy) return;
      const v = app.video;
      if (!v.videoWidth) { app.toast(tx('camError')); return; }
      const fr = document.createElement('canvas'); fr.width = v.videoWidth; fr.height = v.videoHeight;
      const fx = fr.getContext('2d');
      if (app.mirror()) { fx.translate(fr.width, 0); fx.scale(-1, 1); }   // 보이던 그대로 (거울) 저장
      fx.drawImage(v, 0, 0);
      S.flash = 1; app.shutter();
      S.photo = fr; S.pos = null; S.from = 'cam'; S.date = new Date();
      await wait(250);
      if (app.stat) app.stat('single', S.th.id);
      await finish();
    } finally { S.busy = false; S.count = null; $('#sgShoot').disabled = false; }
  }
  // 앨범 사진 불러오기 (사진 방향은 브라우저가 맞춰 준다)
  async function loadAlbum(file) {
    if (!file) return;
    try {
      const url = URL.createObjectURL(file);
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      S.photo = c; S.pos = null; S.from = 'album'; S.date = new Date(file.lastModified || Date.now());
      if (app.stat) app.stat('single', S.th.id);
      await finish();
    } catch (e) { console.error(e); app.toast(tx('sgAlbumFail')); }
  }

  // ---------- 완성 ----------
  function composeFull(withDeco = true) {
    const L = layers(S.th, S.o, 1);
    const c = compose(L, S.photo, false, S.pos);
    if (withDeco && S.deco.length) app.deco.render(c.getContext('2d'), S.deco);
    return c;
  }
  async function finish() {
    if (!S.photo) return;
    if (document.fonts) await Promise.race([document.fonts.load(`60px ${HAND}`, (S.title || S.th.title[app.lang()]) + '0123456789.'), wait(2500)]).catch(() => {});
    if (S.deco.length) await app.deco.prepare(S.deco);
    const c = composeFull();
    const photo = await app.exporter.make(c, { date: S.date, title: S.title.trim() || S.th.title[app.lang()], suffix: 'onecut' });
    if (out) out.release();
    out = photo; out.for = S.photo;
    $('#sgImg').src = out.url;
    $('#sgBox').classList.toggle('wide', S.o === 'h');
    $('#sgTip').hidden = !!app.store.get('sgTipSeen', false);   // 한 번 끌어 보면 다시는 안 보여 준다
    $('#sgLive').hidden = true; $('#sgDone').hidden = false;
    renderOrient(); renderFrames(); renderPolaBg();
    window.scrollTo(0, 0);
  }
  function setOrient(o) {
    if (S.o === o) return;
    if (S.deco.length) { S.deco = []; app.toast(tx('sgDecoReset')); }
    S.o = o; S.pos = null; app.store.set('sgOrient', o);
    renderOrient();
    if (!$('#sgDone').hidden) finish(); else liveLayers();
  }
  function renderOrient() {
    for (const box of [$('#sgOrient'), $('#sgOrient2')]) {
      box.innerHTML = '';
      for (const [o, k] of [['v', 'sgPortrait'], ['h', 'sgLandscape']]) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = tx(k);
        if (o === S.o) b.className = 'on';
        b.onclick = (e) => { e.stopPropagation(); setOrient(o); };
        box.append(b);
      }
    }
  }
  // 완성 화면: 다른 프레임으로 바꿔 보기
  function renderFrames() {
    const box = $('#sgFrames'); box.innerHTML = '';
    for (const th of list()) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sg-fr' + (th.id === S.th.id ? ' on' : '');
      const sw = document.createElement('i'); sw.style.background = th === POLA ? '#fff' : app.frameHex(th);
      b.append(sw, th.name[app.lang()]);
      b.onclick = () => { if (th.id === S.th.id) return; S.th = th; S.layKey = ''; finish(); };
      box.append(b);
    }
  }
  function renderPolaBg() {   // 폴라로이드 바탕색
    const row = $('#sgPolaRow'), box = $('#sgPolaBg');
    row.hidden = S.th !== POLA; if (row.hidden) return;
    box.innerHTML = '';
    const cur = app.store.get('sgPolaBg', polaroid.bg);
    for (const c of polaroid.bgs) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sw' + (c === cur ? ' on' : ''); b.style.background = c;
      b.setAttribute('aria-label', c);
      b.onclick = () => { app.store.set('sgPolaBg', c); finish(); };
      box.append(b);
    }
  }

  // 사진 위치 고치기: 완성 사진 위에서 끌기 · 두 손가락 키우기
  let pb = null, moved = false;
  const img = $('#sgImg');
  window.PosePopGesture(img, {
    map: (e) => { const r = img.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; },
    down: () => { if (!S.photo || $('#sgDone').hidden) return false; $('#sgTip').hidden = true; app.store.set('sgTipSeen', true); return true; },
    begin: () => { const p = S.pos || { dx: 0, dy: 0, s: 1 }; pb = { ...p }; },
    move: ({ k, c, c0 }) => {
      const { W, H, win } = SIZE[S.o];
      const s = Math.min(4, Math.max(1, pb.s * k));
      S.pos = { s, dx: pb.dx + (c[0] - c0[0]) * W / win.w, dy: pb.dy + (c[1] - c0[1]) * H / win.h };
      clampPos(); quick(); moved = true;
    },
    end: () => { if (moved) { moved = false; finish(); } },
    wheel: (k) => { const p = S.pos || { dx: 0, dy: 0, s: 1 }; S.pos = { ...p, s: Math.min(4, Math.max(1, p.s * k)) }; clampPos(); finish(); },
  });
  function clampPos() {   // 사진이 창 밖으로 빠져서 빈칸이 생기지 않게
    const p = S.pos, src = S.photo, { win } = SIZE[S.o];
    const s = Math.max(win.w / src.width, win.h / src.height) * p.s;
    const mx = Math.max(0, (src.width * s - win.w) / 2 / win.w), my = Math.max(0, (src.height * s - win.h) / 2 / win.h);
    p.dx = Math.min(mx, Math.max(-mx, p.dx)); p.dy = Math.min(my, Math.max(-my, p.dy));
  }
  let qk = 0;
  function quick() {   // 끄는 동안은 작은 그림으로 빠르게
    if (qk) return;
    qk = requestAnimationFrame(() => {
      qk = 0;
      const L = layers(S.th, S.o, 0.35), c = compose(L, S.photo, false, S.pos);
      img.src = c.toDataURL('image/jpeg', 0.8);
    });
  }

  function setText() {
    $('#sgShoot .label').textContent = tx('sgShoot');
    $('#sgAlbum').textContent = tx('sgAlbum');
    $('#sgAlbum2').textContent = tx('sgAlbum2');
    $('#sgDeco').textContent = tx('deco'); $('#sgSave').textContent = tx('save');
    $('#sgAgain').textContent = tx('sgAgain'); $('#sgHome').textContent = tx('sgHome');
    $('#sgTip').textContent = tx('sgTip');
    $('#sgTitle').placeholder = S.th.title[app.lang()];
  }
  const save = async () => { if (out && await app.exporter.save(out) && app.stat) app.stat('single_save', S.th.id); };

  $('#sgShoot').onclick = shoot;
  $('#sgBack').onclick = () => app.nav.back();
  $('#sgFlip').onclick = () => { if (!S.busy) app.flipCam(); };
  $('#sgAlbum').onclick = () => $('#sgFile').click();
  $('#sgAlbum2').onclick = () => $('#sgFile').click();
  $('#sgFile').onchange = (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; loadAlbum(f); };
  $('#sgAgain').onclick = () => { S.photo = null; S.pos = null; S.deco = []; $('#sgDone').hidden = true; $('#sgLive').hidden = false; S.layKey = ''; liveLayers(); requestAnimationFrame(fitLive); };
  $('#sgHome').onclick = () => app.nav.back();
  $('#sgSave').onclick = save;
  $('#sgDeco').onclick = () => app.deco.open(composeFull(false), S.deco, (items) => { S.deco = items; finish(); });
  $('#sgZoom').onclick = (e) => { e.stopPropagation(); if (out && app.zoom) app.zoom(out.url); };
  let tt = 0;
  $('#sgTitle').oninput = (e) => { S.title = e.target.value; clearTimeout(tt); tt = setTimeout(() => { S.layKey = ''; finish(); }, 500); };

  return {
    list, open, leave, drawThumb,
    name: (th) => th.name[app.lang()],
    busy: () => S.busy,
    unsaved: () => !!S.photo && !(out && out.for === S.photo && out.saved),
    done: () => !!S.photo,
    save: () => save(),
    stop: () => { S.busy = false; S.count = null; },
    refreshText: () => { setText(); renderOrient(); if (!$('#sgDone').hidden) { renderFrames(); finish(); } else S.layKey = ''; },
    _state: S,
  };
};
