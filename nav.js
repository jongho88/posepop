/* 포즈팝 화면 이동 — 화면 표 한 장 + 겹창 스택. 뒤로 버튼 · 사파리/안드로이드 뒤로 · 밀어서 뒤로가 모두 여기를 거친다.
 *
 *   const nav = PosePopNav({ screens, guard, onShow });
 *   nav.go('camera')                 // 화면 이동 (뒤로 가기 기록 하나 쌓기)
 *   nav.go('result', { replace: true })   // 기록을 쌓지 않고 바꾸기
 *   nav.back()                       // = 뒤로 가기
 *   nav.overlay({ close, swipe, el })   // 화면 위에 잠깐 뜨는 창 (꾸미기 · 캐릭터 얼굴 편집). 뒤로 가면 close() 호출
 *   nav.screen                       // 지금 화면 이름
 *
 * 화면 표 (screens[이름]) — 새 화면은 index.html의 <section id=이름>과 여기 한 줄이면 된다
 *   camera: true             카메라를 쓰는 화면 (켜고 · 화면 꺼짐 방지)
 *   swipe:  true | () => bool   오른쪽으로 밀어서 뒤로 가기 허용
 *   hold:   () => bool        지금은 뒤로 가지 않음 (예: 촬영 중)
 *   ask:    () => bool        나가기 전에 물어봐야 함 → askLeave() 가 앱 안의 확인 창을 띄운다
 *   askLeave: () => void      확인 창 띄우기 ('나가기'를 고르면 nav.leave() 를 부른다)
 *   back:   (target) => 화면 이름 (또는 Promise)   뒤로 가면 갈 곳 (없으면 'home')
 * guard(): 모든 뒤로 가기 전에 한 번 — true면 제자리 (예: 같이 찍는 친구 폰)
 * onShow(name, cfg): 화면이 바뀐 뒤 앱이 할 일 (카메라 켜기 등)
 */
window.PosePopNav = function (opts) {
  'use strict';
  const { screens, guard = () => false, onShow = () => {} } = opts;
  const NAMES = Object.keys(screens);
  const cfg = (n) => screens[n] || {};
  const call = (v, ...a) => (typeof v === 'function' ? v(...a) : v);
  let screen = 'home', overlays = [], leaving = false;

  function show(name) {
    screen = name;
    for (const n of NAMES) { const el = document.getElementById(n); if (el) el.hidden = n !== name; }
    window.scrollTo(0, 0);
    onShow(name, cfg(name));
  }
  function go(name, { replace = false } = {}) {
    if (replace) history.replaceState({ s: name }, ''); else history.pushState({ s: name }, '');
    show(name);
  }
  const stay = () => history.pushState({ s: screen }, '');   // 방금 빠진 기록을 되돌려 제자리에

  // 겹창: 기록 하나를 쌓고, 뒤로 가면 맨 위 겹창의 close()
  function overlay(o) {
    overlays.push(o);
    history.pushState({ s: screen, o: overlays.length }, '');
  }

  // 나가기 확인 창에서 '나가기'를 고르면
  function leave() { leaving = true; history.back(); }

  window.addEventListener('popstate', async (e) => {
    const target = (e.state && e.state.s) || 'home';
    if (overlays.length) {   // 겹창부터 닫는다. close()가 false를 돌려주면 열어 둔다
      const o = overlays[overlays.length - 1];
      const ok = await o.close();
      if (ok === false) history.pushState({ s: screen, o: overlays.length }, '');
      else overlays.pop();
      return;
    }
    const forced = leaving; leaving = false;   // 확인 창에서 '나가기'를 고른 뒤라면 다시 묻지 않는다
    if (guard()) { stay(); return; }
    const c = cfg(screen);
    if (call(c.hold)) { stay(); return; }
    if (!forced && call(c.ask)) { stay(); c.askLeave && c.askLeave(); return; }
    const to = c.back ? await c.back(target) : 'home';
    if (to && to !== screen) show(to);
  });

  // ---------- 오른쪽으로 밀어서 뒤로 ----------
  const sw = { on: false, x0: 0, y0: 0, t0: 0, dx: 0, el: null, decided: false };
  const standalone = window.navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const canSwipe = () => {
    if (overlays.length) { const o = overlays[overlays.length - 1]; return call(o.swipe) ? o.el || null : null; }
    const c = cfg(screen);
    return call(c.swipe) && !call(c.hold) ? document.getElementById(screen) : null;
  };
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || document.querySelector('dialog[open]')) return;
    if (e.target.closest('#editCanvas, #csEditCanvas, select, input, .colors, .no-swipe')) return;   // 손가락으로 만지는 곳 · 입력칸은 제외
    const el = canSwipe(); if (!el) return;
    const x = e.touches[0].clientX;
    if (!standalone && x < 24) return;   // 사파리 자체 뒤로 스와이프와 겹치지 않게
    Object.assign(sw, { on: true, x0: x, y0: e.touches[0].clientY, t0: performance.now(), dx: 0, el, decided: false });
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!sw.on) return;
    const dx = e.touches[0].clientX - sw.x0, dy = e.touches[0].clientY - sw.y0;
    if (!sw.decided) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      sw.decided = true;
      if (Math.abs(dy) > Math.abs(dx) || dx < 0) { sw.on = false; return; }   // 세로 스크롤은 그대로
    }
    e.preventDefault();
    sw.dx = Math.max(0, dx);
    sw.el.style.transition = 'none';
    sw.el.style.transform = `translateX(${sw.dx}px)`;
    sw.el.style.opacity = String(1 - Math.min(0.5, sw.dx / 600));
  }, { passive: false });
  const swipeEnd = () => {
    if (!sw.on) return;
    sw.on = false;
    const el = sw.el, v = sw.dx / Math.max(1, performance.now() - sw.t0);
    const goBack = sw.dx > 90 || (sw.dx > 40 && v > 0.5);
    el.style.transition = 'transform .18s ease-out, opacity .18s ease-out';
    const c = cfg(screen);
    if (goBack && !overlays.length && call(c.ask)) {   // 물어볼 땐 화면은 제자리, 확인 창 먼저
      el.style.transform = ''; el.style.opacity = '';
      c.askLeave && c.askLeave();
      return;
    }
    if (goBack) {
      el.style.transform = 'translateX(100%)'; el.style.opacity = '0';
      setTimeout(() => { el.style.transition = 'none'; el.style.transform = ''; el.style.opacity = ''; history.back(); }, 180);
    } else { el.style.transform = ''; el.style.opacity = ''; }
  };
  document.addEventListener('touchend', swipeEnd);
  document.addEventListener('touchcancel', swipeEnd);

  history.replaceState({ s: 'home' }, '');
  return {
    go, show, overlay, leave,
    back: () => history.back(),
    get screen() { return screen; },
    usesCamera: (n = screen) => !!cfg(n).camera,
    overlayOpen: () => overlays.length > 0,
  };
};
