/* 포즈팝 — 사진 크게 보기 (사진첩처럼 두 손가락 확대·끌기·두 번 톡톡)
 * 앱 화면 전체는 확대되지 않게 두고, 이 창 안에서만 사진을 확대한다.
 * 쓰는 법: PosePopZoom.open(이미지 주소)
 */
window.PosePopZoom = (() => {
  'use strict';
  const MAX = 5;
  let box, img, s = 1, tx = 0, ty = 0;
  const pts = new Map();
  let pinch = null, pan = null, lastTap = 0, swipe = null;

  function build() {
    box = document.createElement('div');
    box.className = 'zoom-view'; box.hidden = true;
    box.innerHTML = '<img alt=""><button class="zoom-x" type="button" aria-label="close">✕</button><p class="zoom-hint"></p>';
    document.body.append(box);
    img = box.querySelector('img');
    box.querySelector('.zoom-x').onclick = close;
    box.addEventListener('pointerdown', down);
    box.addEventListener('pointermove', move);
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => box.addEventListener(t, up));
    box.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.clientX, e.clientY, s * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); }, { passive: false });
  }
  const center = () => { const r = box.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function apply(anim) {
    img.style.transition = anim ? 'transform .22s ease' : 'none';
    img.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
    box.classList.toggle('zoomed', s > 1.01);
  }
  // 사진이 화면 밖으로 너무 나가지 않게
  function clamp() {
    const r = box.getBoundingClientRect();
    const w = img.offsetWidth * s, h = img.offsetHeight * s;
    const mx = Math.max(0, (w - r.width) / 2), my = Math.max(0, (h - r.height) / 2);
    tx = Math.min(mx, Math.max(-mx, tx)); ty = Math.min(my, Math.max(-my, ty));
  }
  // (x,y) 지점을 기준으로 확대 — 손가락 아래 부분이 그대로 손가락 아래에 남게
  function zoomAt(x, y, ns, anim) {
    ns = Math.min(MAX, Math.max(1, ns));
    const [cx, cy] = center(), px = x - cx, py = y - cy;
    tx = px - (px - tx) * (ns / s); ty = py - (py - ty) * (ns / s); s = ns;
    if (s === 1) { tx = 0; ty = 0; }
    clamp(); apply(anim);
  }
  function down(e) {
    if (e.target.closest('.zoom-x')) return;
    box.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2 };
      pan = null; swipe = null;
    } else if (pts.size === 1) {
      const now = Date.now();
      if (now - lastTap < 300) { zoomAt(e.clientX, e.clientY, s > 1.01 ? 1 : 2.5, true); lastTap = 0; pan = null; return; }
      lastTap = now;
      if (s > 1.01) pan = { x: e.clientX, y: e.clientY, tx, ty };
      else swipe = { y: e.clientY, x: e.clientX };
    }
  }
  function move(e) {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      zoomAt(mx, my, pinch.s * (d / pinch.d));
      tx += mx - pinch.mx; ty += my - pinch.my; pinch.mx = mx; pinch.my = my; clamp(); apply();
    } else if (pan) {
      tx = pan.tx + (e.clientX - pan.x); ty = pan.ty + (e.clientY - pan.y); clamp(); apply();
    } else if (swipe) {   // 확대 안 했을 때 아래로 쓸면 닫기
      const dy = e.clientY - swipe.y;
      if (dy > 0) { img.style.transition = 'none'; img.style.transform = `translate(0, ${dy}px) scale(${1 - Math.min(dy, 300) / 1500})`; box.style.background = `rgba(0,0,0,${1 - Math.min(dy, 300) / 500})`; }
    }
  }
  function up(e) {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (pts.size === 0) {
      if (swipe && e.clientY - swipe.y > 120) { close(); }
      else if (swipe) { box.style.background = ''; apply(true); }
      pan = null; swipe = null;
    }
  }
  function open(src, hint) {
    if (!box) build();
    s = 1; tx = 0; ty = 0; pts.clear(); pinch = pan = swipe = null;
    img.src = src; box.querySelector('.zoom-hint').textContent = hint || '';
    box.style.background = ''; box.hidden = false; apply();
    requestAnimationFrame(() => box.classList.add('open'));
  }
  function close() { box.classList.remove('open'); setTimeout(() => { box.hidden = true; }, 180); }
  return { open, close, get isOpen() { return !!box && !box.hidden; } };
})();
