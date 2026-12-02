/* 포즈팝 — 연결 길잡이 (STUN + Cloudflare TURN 중계)
 *
 * 두 폰은 먼저 직접 연결을 시도하고, 셀룰러·회사 와이파이처럼 직접 연결이 막히면 Cloudflare TURN이 영상을 대신 전달한다.
 * TURN 접속 정보는 중계 서버(worker.js의 /turn)가 몇 시간짜리로 그때그때 발급한다 — 키는 앱에 없다.
 * 서버에 TURN 키가 없거나 응답이 늦으면 지금처럼 STUN(직접 연결)만 쓴다.
 * 쓰는 법: const ice = PosePopIce(signalUrl); const servers = await ice.get();
 */
window.PosePopIce = (signalUrl) => {
  'use strict';
  const STUN = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
  const base = String(signalUrl || '').replace(/\/$/, '').replace(/^ws/, 'http');
  let cache = null, until = 0, pending = null;

  async function fetchTurn() {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 4000);
    try {
      const r = await fetch(base + '/turn', { signal: ctl.signal });
      if (!r.ok) return null;
      const d = await r.json();
      return Array.isArray(d.iceServers) && d.iceServers.length ? d : null;
    } catch { return null; } finally { clearTimeout(timer); }
  }
  async function get() {
    if (cache && Date.now() < until) return cache;
    if (!base) return STUN;
    if (!pending) {
      pending = fetchTurn().then((d) => {
        pending = null;
        if (!d) { cache = STUN; until = Date.now() + 60 * 1000; return cache; }   // 1분 뒤 다시 시도
        cache = d.iceServers.concat(STUN);
        until = Date.now() + Math.max(60, (d.ttl || 3600) - 600) * 1000;          // 만료 10분 전에 새로
        return cache;
      });
    }
    return pending;
  }
  get();   // 미리 받아 두기
  return { get, STUN };
};
