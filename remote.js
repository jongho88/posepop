/* 포즈팝 — 리모컨 촬영
 *
 * 이 폰은 세워두고, 다른 전화기(viewer.html)로 화면을 보며 촬영 시작·멈춤을 누른다.
 * 미리보기 캔버스 영상을 보는 폰들에게 WebRTC로 보내고, 명령은 중계 서버로 받는다.
 * 앱 본체(app.js)와는 아래 app 객체로만 주고받는다.
 */
window.PosePopRemote = (app) => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const { t } = app;
  const S = { active: false, ws: null, room: null, peers: new Map(), stream: null, retry: 0 };

  const linkedCount = () => [...S.peers.values()].filter((pc) => pc.connectionState === 'connected').length;
  const viewerURL = () => new URL('viewer.html?room=' + S.room, location.href).href;
  const signal = (o) => { if (S.ws && S.ws.readyState === 1) S.ws.send(JSON.stringify(o)); };

  function open() {
    const dlg = $('#remoteDlg');
    if (!app.signalReady()) {
      $('#remoteBody').hidden = true; $('#remoteStatus').textContent = t('remoteNeedSetup');
      dlg.showModal(); return;
    }
    $('#remoteBody').hidden = false;
    if (!S.active) start();
    app.drawQR(viewerURL()); $('#roomCode').textContent = S.room;
    refresh(); dlg.showModal();
  }
  function start() {
    S.active = true;
    S.room = S.room || app.randomCode();
    S.stream = S.stream || app.preview.captureStream(15);
    connect();
  }
  function connect() {
    clearTimeout(S.retry);
    const ws = app.openSignal(S.room, 'host');
    S.ws = ws;
    ws.onopen = refresh;
    ws.onmessage = async (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type === 'welcome') { for (const p of m.peers || []) if (p.role === 'viewer') offerTo(p.id); sendState(); }
      else if (m.type === 'join' && m.role === 'viewer') { offerTo(m.id); sendState(); }
      else if (m.type === 'cmd') command(m.cmd);
      else if (m.type === 'hello') offerTo(m.from);
      else if (m.type === 'leave') closePeer(m.id);
      else if (m.type === 'answer') { const pc = S.peers.get(m.from); if (pc) await pc.setRemoteDescription(m.sdp).catch(console.warn); }
      else if (m.type === 'ice') { const pc = S.peers.get(m.from); if (pc && m.candidate) await pc.addIceCandidate(m.candidate).catch(() => {}); }
      refresh();
    };
    ws.onclose = () => { if (S.ws === ws && S.active) { refresh(); S.retry = setTimeout(connect, 2500); } };
  }
  // 보는 폰에 지금 상태 알려주기 (촬영 시작 버튼을 켜고 끄는 데 쓴다)
  function sendState() { if (S.active) signal({ type: 'state', screen: app.screen, shooting: app.shooting }); }
  // 보는 폰에서 온 명령: 촬영 시작 / 중지
  function command(cmd) {
    if (app.screen !== 'camera') { sendState(); return; }
    if (cmd === 'start' && !app.shooting) app.runSession();
    else if (cmd === 'stop' && app.shooting) app.abort();
  }
  async function offerTo(id) {
    closePeer(id);
    const pc = new RTCPeerConnection({ iceServers: await app.getIce() });
    S.peers.set(id, pc);
    S.stream.getTracks().forEach((tr) => {
      const sender = pc.addTrack(tr, S.stream);
      try {   // 화질을 너무 낮추지 않도록
        const prm = sender.getParameters(); prm.encodings = prm.encodings && prm.encodings.length ? prm.encodings : [{}];
        prm.encodings[0].maxBitrate = 2500000; prm.degradationPreference = 'maintain-resolution';
        sender.setParameters(prm).catch(() => {});
      } catch { /* 지원 안 함 */ }
    });
    pc.onicecandidate = (e) => { if (e.candidate) signal({ type: 'ice', to: id, candidate: e.candidate }); };
    pc.onconnectionstatechange = () => {
      if (['failed', 'closed'].includes(pc.connectionState)) closePeer(id);
      refresh();
    };
    await pc.setLocalDescription(await pc.createOffer());
    signal({ type: 'offer', to: id, sdp: pc.localDescription });
  }
  function closePeer(id) { const pc = S.peers.get(id); if (pc) { try { pc.close(); } catch { /* 이미 닫힘 */ } S.peers.delete(id); } }
  function refresh() {
    const el = $('#remoteStatus');
    if (el && app.signalReady()) {
      const n = linkedCount();
      el.textContent = !S.active ? '' : !S.ws || S.ws.readyState !== 1 ? t('remoteReconnect') : n ? t('remoteConnected', n) : t('remoteWaiting');
    }
    app.updateConnectButton();
  }
  setInterval(refresh, 1500);

  return { get active() { return S.active; }, get linked() { return linkedCount() > 0; }, open, sendState, refresh };
};
