/* 포즈팝 손가락 — 끌기 · 두 손가락 벌리기/돌리기를 한 곳에서 계산한다.
 * 소품 조정 · 캐릭터 얼굴 편집 · 꾸미기 · 크게 보기가 모두 이것을 쓴다.
 *
 *   PosePopGesture(el, {
 *     map:   (e) => [x, y],          // 손가락 위치를 내 좌표로 (없으면 화면 좌표)
 *     down:  (p, e) => bool,         // 첫 손가락이 닿을 때. false면 이번 손짓은 무시
 *     begin: (n, c) => {},           // 기준을 새로 잡을 때 (손가락 수 n, 가운데 c) — 지금 상태를 기억해 둔다
 *     move:  ({ dx, dy, k, turn, c, c0, n }) => {},   // 기준에서: 가운데 이동 (dx,dy), 벌린 비율 k, 돌린 각도 turn(라디안)
 *     end:   () => {},               // 손가락을 다 뗐을 때
 *     wheel: (k, p) => {},           // 마우스 휠 (k: 키울 비율)
 *     tap2:  (p) => {},              // 두 번 톡
 *   })
 * 손가락 수가 바뀌면(1→2, 2→1) 그 순간을 새 기준으로 삼아서 튀지 않는다.
 */
window.PosePopGesture = function (el, h) {
  'use strict';
  const map = h.map || ((e) => [e.clientX, e.clientY]);
  const pts = new Map();
  let base = null, live = false, lastTap = 0;
  const mid = (a) => [a.reduce((s, q) => s + q[0], 0) / a.length, a.reduce((s, q) => s + q[1], 0) / a.length];
  const span = (a) => (a.length > 1 ? Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) : 0);
  const ang = (a) => (a.length > 1 ? Math.atan2(a[1][1] - a[0][1], a[1][0] - a[0][0]) : 0);
  function rebase() {
    const a = [...pts.values()];
    if (!a.length) { base = null; return; }
    base = { c: mid(a), d: span(a), a: ang(a), n: a.length };
    h.begin && h.begin(a.length, base.c);
  }
  el.addEventListener('pointerdown', (e) => {
    const p = map(e);
    if (!pts.size) {
      if (h.tap2) { const now = Date.now(); if (now - lastTap < 300) { lastTap = 0; h.tap2(p); return; } lastTap = now; }
      live = !h.down || h.down(p, e) !== false;
    }
    if (!live) return;
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch {}
    pts.set(e.pointerId, p);
    rebase();
  });
  el.addEventListener('pointermove', (e) => {
    if (!live || !pts.has(e.pointerId) || !base) return;
    pts.set(e.pointerId, map(e));
    const a = [...pts.values()], c = mid(a);
    const two = a.length > 1 && base.n > 1 && base.d;
    h.move && h.move({ dx: c[0] - base.c[0], dy: c[1] - base.c[1], k: two ? span(a) / base.d : 1, turn: two ? ang(a) - base.a : 0, c, c0: base.c, n: a.length });
  });
  const up = (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size) rebase();
    else { base = null; live = false; h.end && h.end(); }
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  if (h.wheel) el.addEventListener('wheel', (e) => { e.preventDefault(); h.wheel(e.deltaY < 0 ? 1.04 : 1 / 1.04, map(e)); }, { passive: false });
  return { get count() { return pts.size; }, reset() { pts.clear(); base = null; live = false; } };
};
