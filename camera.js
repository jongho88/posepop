/* 포즈팝 카메라 — 카메라 켜기·끄기, 마이크, 멈춘 화면 다시 연결, 화면 꺼짐 방지.
 *
 *   const cam = PosePopCamera({ video, facing, wantMic, keep, watching, onLive, onStop, toast, t })
 *     facing():  'user' | 'environment'      wantMic(): 소리 감지용 마이크도 켤지
 *     keep():    지금 카메라가 필요한지 (켜는 사이 화면을 떠났으면 바로 끈다)
 *     watching(): 멈춤 감시를 할 화면인지     onLive(): 켜진 뒤 (소리 감지 · 같이 찍기 영상 바꾸기)
 *   cam.start() · cam.stop() · cam.restart()
 *   cam.watch(now)   // 매 화면마다: 영상이 2초 넘게 안 움직이면 다시 연결
 *   cam.wake(on)     // 화면 꺼짐 방지 켜기/끄기
 *   await cam.ready()  // 영상이 나올 때까지 (최대 5초)
 *   cam.stream · cam.mic (마이크가 켜졌는지)
 */
window.PosePopCamera = function (o) {
  'use strict';
  const { video } = o;
  let stream = null, mic = false, lock = null;

  async function start() {
    if (stream) {   // 켜둔 카메라가 살아 있으면 다시 재생만, 멈췄거나 끊겼으면 새로 연결
      const tr = stream.getVideoTracks()[0];
      if (tr && tr.readyState === 'live' && !tr.muted) { video.play().catch(() => {}); return; }
      stop();
    }
    const wantMic = o.wantMic();
    const vid = { facingMode: o.facing(), width: { ideal: 1920 }, height: { ideal: 1440 } };
    mic = false;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: vid, audio: wantMic ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false } : false });
      mic = wantMic;
    } catch (e) {
      if (wantMic) {
        try { stream = await navigator.mediaDevices.getUserMedia({ video: vid, audio: false }); o.toast(o.t('micDenied')); }
        catch (e2) { o.toast(o.t('camError')); console.error(e2); return; }
      } else { o.toast(o.t('camError')); console.error(e); return; }
    }
    if (!o.keep()) { stop(); return; }
    video.srcObject = stream;
    try { await video.play(); } catch { /* 자동재생은 muted라 대부분 통과 */ }
    if (o.onLive) o.onLive();
  }
  function stop() {
    if (stream) stream.getTracks().forEach((tr) => tr.stop());
    stream = null; video.srcObject = null; mic = false;
    if (o.onStop) o.onStop();
  }
  const restart = () => { stop(); return start(); };

  // 화면이 멈춘 채로 찍히지 않게: 영상이 2초 넘게 안 움직이면 다시 연결
  const fz = { t: 0, at: 0, busy: false };
  function watch(now) {
    if (!o.watching() || !stream || !video.videoWidth || fz.busy) { fz.at = now; return; }
    if (video.paused) video.play().catch(() => {});
    if (video.currentTime !== fz.t) { fz.t = video.currentTime; fz.at = now; return; }
    if (now - fz.at > 2000) {
      fz.busy = true; fz.at = now;
      restart().finally(() => { fz.busy = false; fz.at = performance.now(); });
    }
  }

  async function wake(on) {
    if (!on) { if (lock) { lock.release().catch(() => {}); lock = null; } return; }
    try { if ('wakeLock' in navigator && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch { /* 지원 안 함 */ }
  }
  // 다른 앱에 갔다 오면 화면 꺼짐 방지와 영상을 다시
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && o.watching()) { wake(true); video.play().catch(() => {}); } });

  async function ready() { for (let k = 0; k < 50 && !(stream && stream.getVideoTracks()[0]); k++) await new Promise((r) => setTimeout(r, 100)); }

  return { start, stop, restart, watch, wake, ready, get stream() { return stream; }, get mic() { return mic; } };
};
