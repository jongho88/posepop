/* 포즈팝 — 다른 폰에서 촬영 화면 보기 */
(() => {
  'use strict';
  const ko = (navigator.language || 'ko').toLowerCase().startsWith('ko');
  const T = ko
    ? { waiting: '촬영 폰과 연결하는 중…', live: '실시간 화면', lost: '연결이 끊겼어요. 다시 연결하는 중…', noRoom: '방 코드가 없어요. 촬영 폰의 QR코드를 다시 찍어주세요.', start: '촬영 시작', stop: '촬영 중지', notCam: '촬영 폰에서 테마를 고르세요', done: '촬영 끝! 폰에서 저장하세요', noServer: '중계 서버 주소가 설정되지 않았어요 (config.js).', tap: '화면을 눌러 재생', wifi: '같은 와이파이에 연결되어 있는지 확인해 주세요.' }
    : { waiting: 'Connecting to the camera phone…', live: 'Live view', lost: 'Connection lost. Reconnecting…', noRoom: 'No room code. Scan the QR code on the camera phone again.', start: 'Start', stop: 'Stop', notCam: 'Pick a theme on the camera phone', done: 'All done! Save it on the camera phone', noServer: 'Relay server address is not set (config.js).', tap: 'Tap to play', wifi: 'Make sure both phones are on the same Wi-Fi.' };
  const ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
  const status = document.getElementById('status');
  const video = document.getElementById('v');
  const room = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
  const base = ((window.POSEPOP_CONFIG || {}).signalUrl || '').replace(/\/$/, '').replace(/^http/, 'ws');
  const say = (html) => { status.innerHTML = html; };

  // 촬영 시작 버튼: 촬영 폰 상태(state)를 받아서 켜고 끈다
  const shoot = document.getElementById('shoot');
  let hostState = null;
  function renderShoot() {
    const st = hostState;
    shoot.hidden = !st;
    if (!st) return;
    const onCam = st.screen === 'camera';
    shoot.disabled = !onCam;
    shoot.classList.toggle('stop', onCam && st.shooting);
    shoot.querySelector('.label').textContent = onCam ? (st.shooting ? T.stop : T.start) : (st.screen === 'result' ? T.done : T.notCam);
  }
  shoot.onclick = () => {
    if (!hostState || hostState.screen !== 'camera') return;
    send({ type: 'cmd', cmd: hostState.shooting ? 'stop' : 'start' });
    shoot.disabled = true; setTimeout(() => { shoot.disabled = false; renderShoot(); }, 1200);   // 두 번 눌림 방지
  };

  if (!/^[A-Z0-9]{4,12}$/.test(room)) { say(T.noRoom); return; }
  if (!base) { say(T.noServer); return; }

  let ws = null, pc = null, retry = null, slowHint = null;

  function connect() {
    clearTimeout(retry);
    say(T.waiting);
    ws = new WebSocket(`${base}/room/${room}?role=viewer`);
    ws.onmessage = async (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      // 촬영 폰은 내가 들어온 것을 중계 서버로 알고 먼저 연결을 제안(offer)해 온다
      if (m.type === 'offer') {
        await answer(m);
      } else if (m.type === 'ice') {
        if (pc && m.candidate) pc.addIceCandidate(m.candidate).catch(() => {});
      } else if (m.type === 'state') {
        hostState = m; renderShoot();
      } else if (m.type === 'leave' && m.role === 'host') {
        say(T.lost); hostState = null; renderShoot();
      }
    };
    ws.onclose = () => { say(T.lost); retry = setTimeout(connect, 2500); };
  }
  const send = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };

  async function answer(m) {
    if (pc) { try { pc.close(); } catch { /* 무시 */ } }
    const hostId = m.from;
    pc = new RTCPeerConnection({ iceServers: ICE });
    pc.ontrack = (e) => {
      video.srcObject = e.streams[0] || new MediaStream([e.track]);
      video.play().catch(() => { say(T.tap); document.body.onclick = () => { video.play(); document.body.onclick = null; }; });
    };
    pc.onicecandidate = (e) => { if (e.candidate) send({ type: 'ice', to: hostId, candidate: e.candidate }); };
    pc.onconnectionstatechange = () => {
      clearTimeout(slowHint);
      if (pc.connectionState === 'connected') say(`<span class="live"></span>${T.live}`);
      else if (pc.connectionState === 'connecting') slowHint = setTimeout(() => say(`${T.waiting}<br>${T.wifi}`), 6000);
      else if (['failed', 'disconnected'].includes(pc.connectionState)) say(`${T.lost}<br>${T.wifi}`);
    };
    await pc.setRemoteDescription(m.sdp);
    const ans = await pc.createAnswer();
    await pc.setLocalDescription(ans);
    send({ type: 'answer', to: hostId, sdp: pc.localDescription });
  }

  // 화면 꺼짐 방지
  async function keepAwake() { try { if ('wakeLock' in navigator) await navigator.wakeLock.request('screen'); } catch { /* 지원 안 함 */ } }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });
  keepAwake();
  connect();
})();
