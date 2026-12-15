/* 포즈팝 — 사진 크게 보기 (사진첩처럼 두 손가락 확대·끌기·두 번 톡톡)
 * 앱 화면 전체는 확대되지 않게 두고, 이 창 안에서만 사진을 확대한다.
 * 쓰는 법: PosePopZoom.open(이미지 주소)
 */
window.PosePopZoom = (() => {
  'use strict';
  const MAX = 5;
  let box, img, s = 1, tx = 0, ty = 0;
  let g = null, mode = null, B = null, swipeDy = 0;   // 손가락 (gesture.js)

  function build() {
    box = document.createElement('div');
    box.className = 'zoom-view'; box.hidden = true;
    box.innerHTML = '<img alt=""><button class="zoom-x" type="button" aria-label="close">✕</button><p class="zoom-hint"></p>';
    document.body.append(box);
    img = box.querySelector('img');
    box.querySelector('.zoom-x').onclick = close;
    // 두 번 톡 = 확대/원래대로 · 두 손가락 = 확대 · 확대했을 때 끌기 = 옮기기 · 확대 안 했을 때 아래로 쓸기 = 닫기
    g = window.PosePopGesture(box, {
      down: (p, e) => !e.target.closest('.zoom-x'),
      tap2: ([x, y]) => zoomAt(x, y, s > 1.01 ? 1 : 2.5, true),
      begin: (n) => { B = { s, tx, ty }; mode = n > 1 ? 'pinch' : s > 1.01 ? 'pan' : 'swipe'; swipeDy = 0; },
      move: ({ dx, dy, k, c0 }) => {
        if (mode === 'pinch') { s = B.s; tx = B.tx; ty = B.ty; zoomAt(c0[0], c0[1], B.s * k); tx += dx; ty += dy; clamp(); apply(); }
        else if (mode === 'pan') { tx = B.tx + dx; ty = B.ty + dy; clamp(); apply(); }
        else if (dy > 0) {
          swipeDy = dy;
          img.style.transition = 'none'; img.style.transform = `translate(0, ${dy}px) scale(${1 - Math.min(dy, 300) / 1500})`;
          box.style.background = `rgba(0,0,0,${1 - Math.min(dy, 300) / 500})`;
        }
      },
      end: () => {
        if (mode === 'swipe') { if (swipeDy > 120) close(); else { box.style.background = ''; apply(true); } }
        mode = null;
      },
      wheel: (k, [x, y]) => zoomAt(x, y, s * (k > 1 ? 1.15 : 1 / 1.15)),
    });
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
  function open(src, hint) {
    if (!box) build();
    s = 1; tx = 0; ty = 0; g.reset(); mode = null;
    img.src = src; box.querySelector('.zoom-hint').textContent = hint || '';
    box.style.background = ''; box.hidden = false; apply();
    requestAnimationFrame(() => box.classList.add('open'));
  }
  function close() { box.classList.remove('open'); setTimeout(() => { box.hidden = true; }, 180); }
  return { open, close, get isOpen() { return !!box && !box.hidden; } };
})();
