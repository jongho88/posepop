/* 포즈팝 — 멀리 있는 친구와 같이 찍기
 *
 * 방장(링크를 만든 사람)은 왼쪽, 친구는 오른쪽. 두 폰의 네컷이 똑같이 만들어진다.
 * 연결 정보는 Cloudflare 중계 서버로, 영상·목소리·사진은 폰끼리 직접(WebRTC) 주고받는다.
 *
 * 규칙
 *  - 단계는 하나만 둔다: off(꺼짐) → waiting(친구 기다림) → connecting(연결 중) → linked(연결됨)
 *  - 같이 찍는 동안 친구(guest)는 방장 화면을 그대로 따라가고, 저장과 끝내기만 할 수 있다.
 *    친구를 막는 검사는 모두 isGuest 하나로 한다.
 *  - 앱 본체(app.js)와는 아래 app 객체로만 주고받는다.
 */
window.PosePopDuo = (app) => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const { t, toast, CUT_W, CUT_H, FONT, INK } = app;

  const S = {
    phase: 'off', role: null,           // role: 'host' | 'guest'
    code: null, ws: null, retry: 0, noHost: 0,
    pc: null, dc: null, peerId: null, iceQ: [], lostTimer: 0,
    mic: null, micOn: true, micReady: null, raudio: null, rvideo: null, peerFacing: 'user',
    result: 'none',                     // 방장 쪽: none | unsaved(친구가 아직 저장 안 함) | saved
    pendingTheme: null,                 // 촬영 중에 방장이 바꾼 테마 (끝나면 적용)
    recv: {}, photos: [{}, {}, {}, {}], // 받는 중인 사진 조각 / 컷별 { mine, theirs, real }
  };
  const on = () => S.phase !== 'off';
  const isHost = () => on() && S.role === 'host';
  const isGuest = () => on() && S.role === 'guest';
  const linked = () => S.phase === 'linked';
  const statusText = () => t(linked() ? 'duoLinked' : S.phase === 'connecting' ? 'duoConnecting' : 'duoWaiting');
  function setPhase(p) { if (S.phase !== p) { S.phase = p; refresh(); } }

  // 화면에 보이는 것들을 지금 단계에 맞추기 (여기 한 곳에서만)
  function refresh() {
    document.body.classList.toggle('duo-guest', isGuest());
    const mic = $('#btnMic');
    mic.hidden = !on(); mic.classList.toggle('off', !S.micOn); mic.setAttribute('aria-label', t(S.micOn ? 'micOn' : 'micOff'));
    $('#btnDuoLeave').hidden = !isGuest();
    $('#btnDuoResend').hidden = !(isHost() && !linked() && app.screen === 'camera');
    $('#duoStatus').textContent = on() ? statusText() : '';
    app.updateStartButton();
  }

  const url = () => new URL('index.html?duo=' + S.code, location.href).href;
  function send(o) { if (S.dc && S.dc.readyState === 'open') { try { S.dc.send(JSON.stringify(o)); } catch (e) { console.warn('duo send', e); } } }
  function signal(o) { if (S.ws && S.ws.readyState === 1) S.ws.send(JSON.stringify(o)); }

  // ---------- 시작 · 끝 ----------
  function open() {   // 방장: 같이 찍기 창 (처음이면 방 만들기)
    if (!app.signalReady()) { toast(t('duoNoServer')); return; }
    if (!on()) { S.role = 'host'; S.code = app.randomCode(); start(); }
    app.drawQR(url(), $('#duoQr')); $('#duoCode').textContent = S.code; $('#duoCodeLine').innerHTML = t('duoCodeLine', S.code);
    refresh(); $('#duoDlg').showModal();
  }
  async function join(code) {   // 친구: 링크로 들어옴
    S.role = 'guest'; S.code = code;
    if (!app.signalReady()) { toast(t('duoNoServer')); return; }
    start();
    await app.chooseTheme(app.THEMES[0], { fromHost: true });
    toast(t('duoConnecting'));
  }
  function start() {
    S.result = 'none';
    if (!S.rvideo) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.autoplay = true; v.setAttribute('playsinline', ''); S.rvideo = v; }
    S.phase = 'waiting'; refresh();
    connect();
  }
  function end(quiet) {
    if (isHost() && !quiet) send({ t: 'end' });
    clearTimeout(S.lostTimer); clearTimeout(S.retry); clearTimeout(S.noHost);
    if (S.mic) S.mic.getTracks().forEach((tr) => tr.stop());
    S.mic = null; S.micReady = null; S.pendingTheme = null;
    if (S.raudio) S.raudio.srcObject = null;
    closePeer();
    const ws = S.ws; S.ws = null; S.code = null;
    if (ws) { try { ws.close(); } catch { /* 무시 */ } }
    S.phase = 'off'; S.role = null;
    if ($('#duoDlg').open) $('#duoDlg').close();
    refresh();
  }
  function leaveAsk() {
    app.ask({
      title: t('duoLeaveAsk'), stay: t('leaveStay'), go: t('duoLeave'),
      onGo: () => { if (isHost()) end(); else { send({ t: 'bye' }); end(true); } toast(t('duoEnded')); },
    });
  }
  // 같이 찍기 창의 ‹ : 친구가 아직 없으면 방을 접고 고르는 창으로
  function back() {
    $('#duoDlg').close();
    if (linked()) return;
    if (isHost()) end(true);
    app.openConnect();
  }
  // 초대 보내기: 카톡(친구 고르기가 바로 열리는 카드) / 문자(내용이 채워진 메시지 앱)
  // 버튼을 누른 그 순간에 열어야 아이폰이 막지 않아서, 방 열기보다 먼저 부른다
  function sendKakao() {
    const u = url(), link = { mobileWebUrl: u, webUrl: u };
    const ok = app.kakaoSend({
      objectType: 'feed',
      content: { title: t('kakaoInviteTitle'), description: t('kakaoInviteDesc', S.code), imageUrl: app.APP_URL + 'og-image.png?v=2', imageWidth: 1200, imageHeight: 630, link },
      buttons: [{ title: t('kakaoInviteBtn'), link }],
    });
    if (!ok) share();   // 카카오를 못 불렀으면 아이폰 공유 메뉴로
  }
  function sendSms() {
    const body = t('duoShareText', S.code) + '\n' + url();
    app.openUrl((app.isIOS() ? 'sms:&body=' : 'sms:?body=') + encodeURIComponent(body));
  }
  // 같이 찍기 창(첫 화면 👥)에서 초대: 미리 보여준 코드로 방을 열고 보내기
  function invite(code, how) {
    if (!app.signalReady()) { toast(t('duoNoServer')); return false; }
    if (!on()) { S.role = 'host'; S.code = code; start(); }
    if (how === 'kakao') sendKakao(); else sendSms();
    return true;
  }
  async function share() {
    const u = url(), text = t('duoShareText', S.code);   // 링크 + 코드 (앱이 있으면 코드로 들어올 수 있게)
    try { if (navigator.share) { await navigator.share({ title: 'PosePop', text, url: u }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(text + '\n' + u); toast(t('linkCopied')); } catch { toast(u); }
  }

  // ---------- 연결 ----------
  function connect() {
    clearTimeout(S.retry);
    const ws = app.openSignal(`D${S.code}`, S.role === 'host' ? 'host' : 'viewer');
    S.ws = ws;
    ws.onmessage = async (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type === 'welcome') {
        if (S.role === 'guest') {
          const h = (m.peers || []).find((p) => p.role === 'host');
          if (h) signal({ type: 'hello', to: h.id });
          else if (!S.pc) {   // 방이 비어 있으면 (코드가 틀렸거나 방장이 나감) 조금 기다렸다가 알려주기
            clearTimeout(S.noHost);
            S.noHost = setTimeout(() => { if (isGuest() && !S.pc) { end(true); toast(t('codeNotFound')); } }, 15000);
          }
        }
      } else if (m.type === 'join') {
        if (S.role === 'guest' && m.role === 'host') { clearTimeout(S.noHost); signal({ type: 'hello', to: m.id }); }   // 친구가 hello를 보내면 방장이 연결을 건다
      } else if (m.type === 'hello' && S.role === 'host') makePeer(m.from, true);
      else if (m.type === 'leave' && m.id === S.peerId) { end(true); toast(t('duoSolo')); }
      else if (m.type === 'offer' && S.role === 'guest') {
        if (S.peerId !== m.from) { S.peerId = m.from; S.iceQ = []; }   // 기다리는 동안 오는 연결 후보 모으기
        await app.waitCamera();   // 내 카메라가 켜진 뒤에 답하기
        await openMic();
        await makePeer(m.from, false);
        const pc = S.pc; if (!pc) return;
        await pc.setRemoteDescription(m.sdp);
        addTracks();
        await pc.setLocalDescription(await pc.createAnswer());
        signal({ type: 'answer', to: m.from, sdp: pc.localDescription });
        flushIce();
      } else if (m.type === 'answer' && S.role === 'host' && S.pc && m.from === S.peerId) {
        await S.pc.setRemoteDescription(m.sdp).catch(console.warn); flushIce();
      } else if (m.type === 'ice' && m.from === S.peerId && m.candidate) {   // 연결 준비 중이면 모아 뒀다가
        if (S.pc && S.pc.remoteDescription) S.pc.addIceCandidate(m.candidate).catch(() => {}); else S.iceQ.push(m.candidate);
      }
    };
    ws.onclose = () => { if (S.ws === ws && on()) S.retry = setTimeout(connect, 2500); };
  }
  function flushIce() { const q = S.iceQ; S.iceQ = []; q.forEach((c) => S.pc.addIceCandidate(c).catch(() => {})); }
  function addTracks() {
    const st = app.stream, tr = st && st.getVideoTracks()[0], pc = S.pc;
    if (!pc) return;
    const has = (kind) => pc.getSenders().some((s) => s.track && s.track.kind === kind);
    if (tr && !has('video')) pc.addTrack(tr, st);
    const au = S.mic && S.mic.getAudioTracks()[0];
    if (au && !has('audio')) pc.addTrack(au, S.mic);
  }
  // 카메라를 다시 켜거나 앞·뒤를 바꾸면 친구에게 가는 영상도 바꿔 끼우기
  function swapTrack() {
    if (!S.pc || !app.stream) return;
    const tr = app.stream.getVideoTracks()[0];
    const s = S.pc.getSenders().find((x) => x.track && x.track.kind === 'video') ||
      S.pc.getTransceivers().map((x) => x.sender).find((x) => !x.track);
    if (s && tr) s.replaceTrack(tr).catch(() => {}); else addTracks();
    send({ t: 'facing', facing: app.facing });
  }
  async function makePeer(id, offer) {
    const keepQ = S.peerId === id ? S.iceQ : [];   // 같은 친구면 먼저 온 연결 후보는 살려 두기
    closePeer(); clearTimeout(S.noHost);
    S.peerId = id; S.iceQ = keepQ;
    setPhase('connecting');
    const iceServers = await app.getIce();
    if (S.peerId !== id) return;   // 기다리는 사이 다른 연결이 시작됨
    const pc = new RTCPeerConnection({ iceServers });
    S.pc = pc;
    pc.onicecandidate = (e) => { if (e.candidate) signal({ type: 'ice', to: id, candidate: e.candidate }); };
    pc.ontrack = (e) => {
      if (e.track.kind === 'audio') {   // 친구 목소리
        if (!S.raudio) { S.raudio = new Audio(); S.raudio.autoplay = true; S.raudio.setAttribute('playsinline', ''); }
        S.raudio.srcObject = new MediaStream([e.track]); S.raudio.play().catch(() => {});
        return;
      }
      S.rvideo.srcObject = new MediaStream([e.track]); S.rvideo.play().catch(() => {});
    };
    pc.onconnectionstatechange = () => {
      if (pc !== S.pc) return;
      const st = pc.connectionState;
      if (st === 'connected') { clearTimeout(S.lostTimer); setPhase('linked'); return; }
      if (['failed', 'closed', 'disconnected'].includes(st) && linked()) {
        setPhase('connecting'); toast(t('duoLost'));
        clearTimeout(S.lostTimer);   // 15초 안에 다시 안 붙으면 혼자 찍기로
        S.lostTimer = setTimeout(() => { if (on() && !linked()) { end(true); toast(t('duoSolo')); } }, 15000);
      }
    };
    const wire = (dc) => {
      S.dc = dc;
      dc.onopen = () => {
        send({ t: 'facing', facing: app.facing });
        if (S.role === 'host') send({ t: 'theme', id: app.theme.id, cuts: app.theme.cuts });
        toast(t('duoJoined')); refresh();
        if (S.role === 'host' && $('#duoDlg').open) $('#duoDlg').close();
      };
      dc.onmessage = (ev) => onMessage(ev.data);
    };
    if (!offer) { pc.ondatachannel = (e) => wire(e.channel); return; }
    wire(pc.createDataChannel('duo'));
    await openMic();
    if (pc !== S.pc) return;
    addTracks();
    if (!pc.getSenders().some((s) => s.track && s.track.kind === 'audio')) pc.addTransceiver('audio', { direction: 'recvonly' });
    if (!pc.getSenders().length) pc.addTransceiver('video', { direction: 'sendrecv' });
    await pc.setLocalDescription(await pc.createOffer());
    signal({ type: 'offer', to: id, sdp: pc.localDescription });
  }
  function closePeer() {
    if (S.pc) { try { S.pc.close(); } catch { /* 이미 닫힘 */ } }
    S.pc = null; S.dc = null; S.peerId = null;
    if (S.rvideo) S.rvideo.srcObject = null;
    if (on()) S.phase = 'waiting';
  }

  // ---------- 음성 대화: 울림 없애는 처리를 켠 마이크를 따로 연다 ----------
  function openMic() {
    if (S.micReady) return S.micReady;
    S.micReady = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false })
      .then((s) => { S.mic = s; s.getAudioTracks().forEach((tr) => { tr.enabled = S.micOn; }); refresh(); })
      .catch((e) => { console.warn('duo mic', e); toast(t('micDenied2')); });
    return S.micReady;
  }
  function toggleMic() {
    S.micOn = !S.micOn;
    if (S.mic) S.mic.getAudioTracks().forEach((tr) => { tr.enabled = S.micOn; });
    refresh(); toast(t(S.micOn ? 'micOn' : 'micOff'));
  }
  function resumeAudio() { if (S.raudio && S.raudio.paused && S.raudio.srcObject) S.raudio.play().catch(() => {}); }

  // ---------- 앱 본체가 부르는 곳 ----------
  // 화면이 바뀔 때
  function afterShow(name) {
    if (name === 'home' && isHost() && !linked()) { end(true); toast(t('duoAutoEnd')); return; }
    if (isHost() && (name === 'camera' || name === 'result')) send({ t: 'screen', s: name });
    if (name === 'camera' && isGuest() && S.pendingTheme) { const m = S.pendingTheme; setTimeout(() => applyTheme(m), 0); }
    refresh();
  }
  // 테마를 바꾸려 할 때: 막았으면 true (친구는 못 바꾸고, 방장은 친구가 저장하기 전이면 묻기)
  function blockThemeChange(proceed) {
    if (isGuest()) { toast(t('hostPicks')); return true; }
    if (isHost() && linked() && S.result === 'unsaved') {
      app.ask({
        title: t('guestNotSaved'), body: t('guestNotSavedBody'), stay: t('waitFriend'), go: t('goAnyway'),
        onGo: () => { S.result = 'none'; proceed(); },
      });
      return true;
    }
    return false;
  }
  function themeChosen() {   // 방장이 테마를 골랐으면 친구에게도
    if (!isHost()) return;
    S.result = 'none';
    send({ t: 'theme', id: app.theme.id, cuts: app.theme.cuts });
  }
  // 촬영 버튼: 방장인데 친구가 아직 없으면 혼자 찍을지 묻기
  function beforeStart(run) {
    if (isHost() && !linked()) {
      app.ask({
        title: t('duoNotYet'), body: t('duoNotYetBody'), stay: t('waitFriend'), go: t('duoSoloShoot'),
        onGo: () => { end(true); run(); },
      });
      return;
    }
    send({ t: 'start', list: app.pendingIndices.slice() });
    run();
  }
  function stopPressed() { send({ t: 'stop' }); }
  function sessionStart(list) {
    if (!on()) return;
    list.forEach((i) => { S.photos[i] = {}; });   // 이번에 찍을 컷만 새로
    if (list.length === 4) S.result = 'none';
  }
  function sessionDone() { if (isHost()) S.result = 'unsaved'; }
  function saved() { if (on()) send({ t: isHost() ? 'saved' : 'gsaved' }); }
  function sendLook(look) { if (isHost()) send({ t: 'look', ...look }); }

  // ---------- 친구 폰: 방장이 보낸 것 따라하기 ----------
  async function applyTheme(m) {
    const th = app.THEMES.find((x) => x.id === m.id); if (!th) return;
    S.pendingTheme = null;
    await app.chooseTheme(th, { fromHost: true, cuts: m.cuts });   // 랜덤 소품도 똑같이
  }
  function followScreen(s) {
    if (app.shooting) return;
    if (s === 'camera' && app.screen !== 'camera') { history.replaceState({ s: 'camera' }, ''); app.show('camera'); }
    else if (s === 'result' && app.screen !== 'result' && app.shots.every(Boolean)) {
      app.buildResult().then(() => { history.replaceState({ s: 'result' }, ''); app.show('result'); });
    }
  }
  function askSave() {   // 방장이 저장하면 친구 폰에 저장 창 (아이폰은 사람이 직접 눌러야 저장돼서 버튼 하나로)
    app.ask({ title: t('duoSavePrompt'), stay: t('later'), go: t('duoSaveNow'), onGo: () => app.shareFile(false) });
  }
  async function onMessage(raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    const guest = S.role === 'guest';
    switch (m.t) {
      case 'facing': S.peerFacing = m.facing; break;
      case 'bye': end(true); toast(t('duoSolo')); break;
      case 'end': if (guest) { end(true); toast(t('duoEnded')); } break;
      case 'gsaved': if (!guest) { S.result = 'saved'; toast(t('guestSavedOk')); } break;
      case 'look': if (guest) await app.applyLook(m); break;
      case 'screen': if (guest) followScreen(m.s); break;
      case 'saved': if (guest && !app.stripSaved && app.screen === 'result') askSave(); break;
      case 'theme':
        if (app.shooting) S.pendingTheme = m; else await applyTheme(m);
        break;
      case 'start':
        if (app.shooting) return;
        if (S.pendingTheme) await applyTheme(S.pendingTheme);
        if (app.screen !== 'camera') { history.pushState({ s: 'camera' }, ''); app.show('camera'); }
        if (Array.isArray(m.list) && m.list.length) app.pendingIndices = m.list.slice();
        app.runSession();
        break;
      case 'stop': if (app.shooting) app.abort(); break;
      case 'ph': receivePhoto(m); break;
    }
  }
  // 친구가 보낸 원본 사진 조각 모으기
  function receivePhoto(m) {
    const key = m.i + ':' + m.id, r = S.recv[key] || (S.recv[key] = []);
    r[m.k] = m.d;
    if (r.filter(Boolean).length !== m.n) return;
    delete S.recv[key];
    const im = new Image();
    im.onload = async () => {
      const c = document.createElement('canvas'); c.width = CUT_W; c.height = CUT_H; c.getContext('2d').drawImage(im, 0, 0, CUT_W, CUT_H);
      S.photos[m.i] = { ...(S.photos[m.i] || {}), theirs: c, real: true };
      compose(m.i); app.renderSlots();
      if (app.screen === 'result' && app.shots.every(Boolean)) await app.buildResult();
    };
    im.src = r.join('');
  }

  // ---------- 그리기 ----------
  // 소품 짝: 왼쪽 사람은 그 컷 소품, 오른쪽 사람은 다음 컷 소품. 반쪽 화면 기준으로 옮겨 놓기
  function props(i, side) {
    const cuts = app.theme.cuts;
    // 얼굴 둘레 소품은 반쪽 가운데로 옮기고, 화면 구석 소품(선물 상자·눈사람 등)은 그 사람 칸 구석으로 줄여 넣기
    const sh = (list, dx) => (list || []).map((p) => (p.x > 0.3 && p.x < 0.7)
      ? { ...p, x: p.x + dx }
      : { ...p, x: 0.5 + dx + (p.x - 0.5) * 0.5, w: p.w * 0.75 });
    const L = () => sh(cuts[i], -0.25), R = () => sh(cuts[(i + 1) % 4], 0.25);
    return side === 'L' ? L() : side === 'R' ? R() : L().concat(R());
  }
  // 한 사람 영상(또는 사진)을 반쪽 칸에 가운데 맞춰 채우기
  function drawHalf(ctx, src, sw0, sh0, mirror, x, W, H) {
    if (!sw0) return false;
    const [sx, sy, sw, sh] = app.coverRect(sw0, sh0, (W / 2) / H);
    ctx.save(); ctx.beginPath(); ctx.rect(x, 0, W / 2, H); ctx.clip();
    if (mirror) { ctx.translate(x + W / 2, 0); ctx.scale(-1, 1); ctx.drawImage(src, sx, sy, sw, sh, 0, 0, W / 2, H); }
    else ctx.drawImage(src, sx, sy, sw, sh, x, 0, W / 2, H);
    ctx.restore(); return true;
  }
  const bgColor = () => (app.theme.plain ? '#efe6f3' : app.theme.bg);
  // 촬영 화면 (친구를 초대한 순간부터 두 사람 화면, 친구 자리는 기다리는 동안 빈칸)
  function draw(ctx, W, H, idx) {
    const host = S.role === 'host', video = app.video;
    ctx.fillStyle = bgColor(); ctx.fillRect(0, 0, W, H);
    const meX = host ? 0 : W / 2, youX = host ? W / 2 : 0;
    const ok = drawHalf(ctx, video, video.videoWidth, video.videoHeight, app.facing === 'user', meX, W, H);
    const rv = S.rvideo, has = linked() && rv && rv.videoWidth;
    if (has) drawHalf(ctx, rv, rv.videoWidth, rv.videoHeight, S.peerFacing === 'user', youX, W, H);
    else {
      ctx.fillStyle = 'rgba(74,63,85,.55)'; ctx.fillRect(youX, 0, W / 2, H);
      ctx.font = `400 22px ${FONT}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(statusText(), youX + W / 4, H / 2 - (host ? 30 : 0));
    }
    ctx.fillStyle = '#fff'; ctx.fillRect(W / 2 - 2, 0, 4, H);
    app.drawProps(ctx, has ? props(idx) : props(idx, host ? 'L' : 'R'), W, H);   // 친구가 오기 전에는 내 소품만
    // 이름표
    ctx.save(); ctx.font = `400 20px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const [x, s] of [[meX, t('duoMe')], [youX, t('duoFriend')]]) {
      const tw = ctx.measureText(s).width + 28, cx = x + W / 4;
      ctx.fillStyle = 'rgba(42,35,64,.55)'; app.roundRect(ctx, cx - tw / 2, H - 52, tw, 34, 17); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(s, cx, H - 35);
    }
    const st = statusText(), sw = ctx.measureText(st).width + 30;
    ctx.fillStyle = linked() ? 'rgba(226,247,234,.95)' : 'rgba(255,255,255,.9)'; app.roundRect(ctx, W - sw - 14, 14, sw, 38, 19); ctx.fill();
    ctx.fillStyle = linked() ? '#2f9a5c' : INK; ctx.fillText(st, W - sw / 2 - 14, 33);
    ctx.restore();
    return ok;
  }
  // 두 사람 사진을 반반으로 합친 한 컷 (배경 지우기를 켜면 가운데 선과 각자 배경이 사라져 한 장면이 된다)
  function compose(i) {
    const p = S.photos[i]; if (!p.mine) return;
    const host = S.role === 'host', left = host ? p.mine : p.theirs, right = host ? p.theirs : p.mine;
    const c = document.createElement('canvas'); c.width = CUT_W; c.height = CUT_H; const x = c.getContext('2d');
    x.fillStyle = bgColor(); x.fillRect(0, 0, CUT_W, CUT_H);
    if (left) drawHalf(x, left, CUT_W, CUT_H, false, 0, CUT_W, CUT_H);
    if (right) drawHalf(x, right, CUT_W, CUT_H, false, CUT_W / 2, CUT_W, CUT_H);
    x.fillStyle = '#fff'; x.fillRect(CUT_W / 2 - 3, 0, 6, CUT_H);
    app.shots[i] = { photo: c, props: props(i) };
  }
  function capture(i) {
    const mine = document.createElement('canvas'); mine.width = CUT_W; mine.height = CUT_H;
    app.drawVideo(mine.getContext('2d'), CUT_W, CUT_H);
    // 친구 사진이 오기 전까지는 받은 영상의 같은 순간 화면으로 채워 둔다
    let theirs = null; const rv = S.rvideo;
    if (rv && rv.videoWidth) {
      theirs = document.createElement('canvas'); theirs.width = CUT_W; theirs.height = CUT_H;
      const tx = theirs.getContext('2d'), [sx, sy, sw, sh] = app.coverRect(rv.videoWidth, rv.videoHeight, CUT_W / CUT_H);
      tx.save(); if (S.peerFacing === 'user') { tx.translate(CUT_W, 0); tx.scale(-1, 1); }
      tx.drawImage(rv, sx, sy, sw, sh, 0, 0, CUT_W, CUT_H); tx.restore();
    }
    const prev = S.photos[i] || {};
    S.photos[i] = prev.real ? { mine, theirs: prev.theirs, real: true } : { mine, theirs, real: false };   // 친구 사진이 먼저 왔으면 그대로
    compose(i);
    // 내 원본 사진을 친구에게 (조각내서)
    if (S.dc && S.dc.readyState === 'open') {
      const d = mine.toDataURL('image/jpeg', 0.86), N = 16000, n = Math.ceil(d.length / N), id = Date.now().toString(36);
      for (let k = 0; k < n; k++) send({ t: 'ph', i, id, k, n, d: d.slice(k * N, (k + 1) * N) });
    }
  }

  return {
    get on() { return on(); }, get isHost() { return isHost(); }, get isGuest() { return isGuest(); },
    get linked() { return linked(); }, get code() { return S.code; }, get friendSaved() { return S.result === 'saved'; },
    open, join, invite, sendKakao, sendSms, end, leaveAsk, back, share, toggleMic, resumeAudio, refresh,
    afterShow, blockThemeChange, themeChosen, beforeStart, stopPressed, sessionStart, sessionDone,
    saved, sendLook, swapTrack, draw, capture,
  };
};
