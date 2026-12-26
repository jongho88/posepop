/* 포즈팝 셀카 보정 — 얼굴 점(MediaPipe 468점)으로 피부·눈·입·얼굴선만 골라 보정한다. 모두 폰 안에서 처리.
 *   const r = PosePopRetouch(photoCanvas, faces)   // faces: [[{x,y}…468]] 사진 픽셀 기준. 처음 한 번만 무겁다
 *   r.draw(ctx, { skin, spot, tone, dark, eye, teeth, lip, lipColor, blush, liner, shadow, brow, contour, big, jaw, nose, face, taps })
 *     숫자는 모두 0~100. taps: 손가락으로 찍어 지울 점들 [{x, y}] (사진 비율 0~1)
 *   r.unwarp(x, y, 같은 설정)   // 모양을 바꾼 화면의 자리 → 원래 사진의 자리 (비율)
 */
window.PosePopRetouch = function (photo, faces) {
  'use strict';
  const OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
  const EYES = [[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7], [263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249]];
  const BROWS = [[70,63,105,66,107,55,65,52,53,46], [300,293,334,296,336,285,295,282,283,276]];
  const BAGS = [[33,7,163,144,145,153,154,155,133,244,233,232,231,230,229,228,31,226], [263,249,390,373,374,380,381,382,362,464,453,452,451,450,449,448,261,446]];
  const LIP = [61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146];
  const MOUTH = [78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95];
  const NOSTRILS = [[98,97,2,326,327,328,2,99]];
  const LIDS = [[33,246,161,160,159,158,157,173,133], [263,466,388,387,386,385,384,398,362]];   // 위 눈꺼풀 (바깥 → 안쪽)
  const CREASE = [[226,247,30,29,27,28,56,190,243], [446,467,260,259,257,258,286,414,463]];
  const JAW = [[132,.5],[58,.8],[172,1],[136,1],[150,.8],[361,.5],[288,.8],[397,1],[365,1],[379,.8]];

  const W = photo.width, H = photo.height;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // 상자 흐림 (사파리에는 캔버스 흐림 필터가 없어서 직접)
  function box(src, w, h, r) {
    r = Math.max(1, Math.round(r));
    const tmp = new Float32Array(w * h), out = new Float32Array(w * h), col = new Float64Array(w), n = 2 * r + 1;
    for (let y = 0; y < h; y++) {
      const o = y * w; let s = 0;
      for (let i = -r; i <= r; i++) s += src[o + clamp(i, 0, w - 1)];
      for (let x = 0; x < w; x++) { tmp[o + x] = s / n; s += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; }
    }
    for (let i = -r; i <= r; i++) { const o = clamp(i, 0, h - 1) * w; for (let x = 0; x < w; x++) col[x] += tmp[o + x]; }
    for (let y = 0; y < h; y++) {
      const o = y * w, a = Math.min(h - 1, y + r + 1) * w, b = Math.max(0, y - r) * w;
      for (let x = 0; x < w; x++) { out[o + x] = col[x] / n; col[x] += tmp[a + x] - tmp[b + x]; }
    }
    return out;
  }

  // 칠한 부분만 잘라서 보관 (폰 메모리 아끼기)   fn(i, out) → out = [r,g,b,알파 0~1]
  function cropLayer(w, h, fn) {
    const d = new Uint8ClampedArray(w * h * 4), o = [0, 0, 0, 0]; let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0, i = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, i++, j += 4) {
      o[3] = 0; fn(i, o); if (!(o[3] > .003)) continue;
      d[j] = o[0]; d[j + 1] = o[1]; d[j + 2] = o[2]; d[j + 3] = o[3] * 255;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) return null;
    const c = mk(x1 - x0 + 1, y1 - y0 + 1); c.getContext('2d').putImageData(new ImageData(d, w, h), -x0, -y0);
    return { c, x: x0, y: y0 };
  }
  // 입술: 필요한 부분만 들고 있다가, 색을 고르면 그때 만든다
  function lipMaker(L, M, w, h) {
    let x0 = w, y0 = h, x1 = -1, y1 = -1, sum = 0, n = 0;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (M[i] > .003) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (M[i] > .5) { sum += L[i]; n++; } }
    if (x1 < 0) return () => null;
    const W2 = x1 - x0 + 1, H2 = y1 - y0 + 1, l = new Float32Array(W2 * H2), m = new Float32Array(W2 * H2), avg = n ? sum / n : 128, made = {};
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const i = (y + y0) * w + x + x0; l[y * W2 + x] = L[i]; m[y * W2 + x] = M[i]; }
    return (id) => {
      if (!(id in made)) {
        const c = window.PosePopRetouch.LIPS[id], q = cropLayer(W2, H2, (i, o) => {
          const k = l[i] / avg, hi = Math.max(0, l[i] - avg * 1.25) * .7;   // 결·윤기는 그대로, 색만
          for (let t = 0; t < 3; t++) o[t] = c[t] * k + hi; o[3] = m[i];
        });
        made[id] = q && { c: q.c, x: q.x + x0, y: q.y + y0 };
      }
      return made[id];
    };
  }

  function prepare(pts) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const i of OVAL) { const p = pts[i]; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
    const fw = Math.hypot(pts[454].x - pts[234].x, pts[454].y - pts[234].y) || 1;
    if (fw < 40) return null;
    const bx = Math.max(0, Math.floor(x0 - fw * .35)), by = Math.max(0, Math.floor(y0 - fw * .3));
    const w = Math.min(W, Math.ceil(x1 + fw * .35)) - bx, h = Math.min(H, Math.ceil(y1 + fw * .45)) - by;
    if (w < 20 || h < 20) return null;
    const N = w * h, P = pts.map((p) => ({ x: p.x - bx, y: p.y - by }));
    const src = photo.getContext('2d').getImageData(bx, by, w, h).data;

    // 여러 모양을 칠해서 부드러운 가림판으로
    function mask(add, cut, feather) {
      const c = mk(w, h), g = c.getContext('2d', { willReadFrequently: true });
      const fill = (idx) => { g.beginPath(); idx.forEach((i, k) => (k ? g.lineTo(P[i].x, P[i].y) : g.moveTo(P[i].x, P[i].y))); g.closePath(); g.fill(); };
      g.fillStyle = '#fff'; add.forEach(fill);
      g.globalCompositeOperation = 'destination-out'; g.lineJoin = 'round';
      for (const [idx, grow] of cut) { fill(idx); if (grow) { g.lineWidth = grow * 2; g.stroke(); } }
      const d = g.getImageData(0, 0, w, h).data, m = new Float32Array(N);
      for (let i = 0; i < N; i++) m[i] = d[i * 4 + 3] / 255;
      return box(box(m, w, h, feather), w, h, feather);
    }
    // 선·점을 직접 그려서 만드는 가림판
    function paint(fn, feather) {
      const c = mk(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; fn(g);
      const d = g.getImageData(0, 0, w, h).data, m = new Float32Array(N);
      for (let i = 0; i < N; i++) m[i] = d[i * 4 + 3] / 255;
      return box(box(m, w, h, feather), w, h, feather);
    }
    const R = new Float32Array(N), G = new Float32Array(N), B = new Float32Array(N), L = new Float32Array(N);
    for (let i = 0, j = 0; i < N; i++, j += 4) { R[i] = src[j]; G[i] = src[j + 1]; B[i] = src[j + 2]; L[i] = .299 * R[i] + .587 * G[i] + .114 * B[i]; }

    // 이 사람의 피부색 (두 볼 · 코 옆의 가운데값) — 피부색이 달라도 그 사람 기준으로
    const sm = [];
    for (const i of [50, 280, 101, 330, 205, 425, 118, 347]) {
      const q = P[i], r = Math.max(2, fw * .02);
      for (let y = -r; y <= r; y += 2) for (let x = -r; x <= r; x += 2) {
        const X = Math.round(q.x + x), Y = Math.round(q.y + y); if (X >= 0 && Y >= 0 && X < w && Y < h) sm.push(Y * w + X);
      }
    }
    const med = (A) => { const v = sm.map((i) => A[i]).sort((a, b) => a - b); return v[v.length >> 1] || 128; };
    const sr = med(R), sg = med(G), sb = med(B), sl = .299 * sr + .587 * sg + .114 * sb;
    const like = new Float32Array(N);   // 피부색과 닮은 정도 (머리카락·안경·배경 빼기)
    for (let i = 0; i < N; i++) {
      const k = sl / Math.max(12, L[i]), dc = Math.abs(R[i] * k - sr) + Math.abs(B[i] * k - sb);
      like[i] = (1 - step(sl * .28, sl * .62, dc)) * step(sl * .38, sl * .62, L[i]);
    }
    const likeS = box(like, w, h, fw * .006);

    const g1 = fw * .012;
    const cuts = [[EYES[0], fw * .018], [EYES[1], fw * .018], [BROWS[0], fw * .008], [BROWS[1], fw * .008], [LIP, fw * .012], [NOSTRILS[0], fw * .008]];
    const geo = mask([OVAL], cuts, g1), skinM = new Float32Array(N), near = box(like, w, h, fw * .035);
    for (let i = 0; i < N; i++) skinM[i] = geo[i] * likeS[i];

    // 피부결: 윤곽은 지키고 잔결만 고르게 (guided filter), 잡티: 주변 피부보다 어둡거나 붉은 작은 점만 채우기
    const rad = Math.max(2, fw * .022), eps = 150;
    const mL = box(L, w, h, rad), vL = new Float32Array(N);
    for (let i = 0; i < N; i++) vL[i] = L[i] * L[i];
    const mLL = box(vL, w, h, rad);
    for (let i = 0; i < N; i++) vL[i] = Math.max(0, mLL[i] - mL[i] * mL[i]);
    const wide = fw * .045, wM = box(skinM, w, h, wide);
    const smooth = [], base = [];
    for (const C of [R, G, B]) {
      const t = new Float32Array(N); for (let i = 0; i < N; i++) t[i] = C[i] * L[i];
      const mC = box(C, w, h, rad), mCL = box(t, w, h, rad), a = new Float32Array(N), b = new Float32Array(N);
      for (let i = 0; i < N; i++) { a[i] = (mCL[i] - mC[i] * mL[i]) / (vL[i] + eps); b[i] = mC[i] - a[i] * mL[i]; }
      const mA = box(a, w, h, rad), mB = box(b, w, h, rad), fine = box(C, w, h, Math.max(1, fw * .004));
      const o = new Float32Array(N);
      for (let i = 0; i < N; i++) o[i] = mA[i] * L[i] + mB[i] + (C[i] - fine[i]) * .3;   // 모공 느낌은 30% 남긴다
      smooth.push(o);
      for (let i = 0; i < N; i++) t[i] = C[i] * skinM[i];
      const z = box(t, w, h, wide); for (let i = 0; i < N; i++) z[i] = wM[i] > .02 ? z[i] / wM[i] : C[i];
      base.push(z);
    }
    const layer = (fn) => cropLayer(w, h, fn);
    const lay = {};
    lay.skin = layer((i, o) => { o[0] = smooth[0][i]; o[1] = smooth[1][i]; o[2] = smooth[2][i]; o[3] = skinM[i]; });
    const small = box(L, w, h, Math.max(1, fw * .008)), sR = box(R, w, h, Math.max(1, fw * .008)), sG = box(G, w, h, Math.max(1, fw * .008));
    const hit = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const bl = .299 * base[0][i] + .587 * base[1][i] + .114 * base[2][i];
      hit[i] = Math.max(step(4, 13, bl - small[i]), step(5, 14, (sR[i] - sG[i]) - (base[0][i] - base[1][i]))) * step(.55, .8, near[i]) * step(sl * .3, sl * .42, L[i]);
    }
    // 콧구멍·콧볼 그늘은 잡티가 아니다
    const noseM = paint((g) => { g.lineWidth = fw * .075; g.beginPath(); [129, 64, 98, 97, 2, 326, 327, 294, 358].forEach((i, k) => (k ? g.lineTo(P[i].x, P[i].y) : g.moveTo(P[i].x, P[i].y))); g.stroke(); }, fw * .008);
    for (let i = 0; i < N; i++) hit[i] *= 1 - noseM[i];
    const hitS = box(hit, w, h, fw * .007);
    // 잡티를 뺀 깨끗한 피부만으로 다시 채운다
    const clean = new Float32Array(N); for (let i = 0; i < N; i++) clean[i] = skinM[i] * (1 - clamp(hitS[i] * 3, 0, 1));
    const fillR = fw * .032, cw = box(box(clean, w, h, fillR), w, h, fillR);
    [R, G, B].forEach((C, k) => {
      const t = new Float32Array(N); for (let i = 0; i < N; i++) t[i] = C[i] * clean[i];
      const z = box(box(t, w, h, fillR), w, h, fillR); for (let i = 0; i < N; i++) if (cw[i] > .02) base[k][i] = z[i] / cw[i];
    });
    lay.spot = layer((i, o) => { for (let k = 0; k < 3; k++) o[k] = base[k][i]; o[3] = geo[i] * clamp(hitS[i] * 2.4, 0, 1); });

    // 톤: 얼굴·귀·목까지 피부색 닮은 곳을 서서히 환하게
    const cx = P[1].x, cy = P[1].y + fw * .05;
    lay.tone = layer((i, o) => {
      const x = i % w, y = (i / w) | 0, d = Math.hypot((x - cx) / (fw * .85), (y - cy) / (fw * 1.1));
      const f = (v) => 255 * Math.pow(v / 255, .74);
      o[0] = f(R[i]) + 1; o[1] = f(G[i]); o[2] = f(B[i]) + 3; o[3] = likeS[i] * (1 - step(.62, 1, d));
    });
    const bagM = mask(BAGS, [[EYES[0], fw * .008], [EYES[1], fw * .008]], fw * .018);
    lay.dark = layer((i, o) => {
      const lift = clamp((sl - L[i]) * .7, 0, 46), k = (L[i] + lift) / Math.max(1, L[i]);
      o[0] = R[i] * k * .7 + (sr * (L[i] + lift) / sl) * .3; o[1] = G[i] * k * .7 + (sg * (L[i] + lift) / sl) * .3; o[2] = B[i] * k * .7 + (sb * (L[i] + lift) / sl) * .3;
      o[3] = bagM[i] * likeS[i];
    });
    const eyeM = mask(EYES, [], Math.max(1, fw * .005)), eb = [R, G, B].map((C) => box(C, w, h, fw * .012));
    lay.eye = layer((i, o) => {
      if (eyeM[i] < .01) return;
      const wht = step(80, 150, L[i]);
      [R, G, B].forEach((C, k) => { const v = C[i] + (C[i] - eb[k][i]) * .55; o[k] = v + (L[i] - v) * .25 * wht + 20 * wht; }); o[3] = eyeM[i];
    });
    const open = Math.hypot(P[13].x - P[14].x, P[13].y - P[14].y) > fw * .025;
    const thM = mask([MOUTH], [], Math.max(1, fw * .005));
    lay.teeth = layer((i, o) => {
      if (!open || thM[i] < .01) return;
      const sat = (Math.max(R[i], G[i], B[i]) - Math.min(R[i], G[i], B[i])) / Math.max(1, Math.max(R[i], G[i], B[i]));
      const v = 255 * Math.pow(L[i] / 255, .82); o[0] = R[i] + (v - R[i]) * .75; o[1] = G[i] + (v - G[i]) * .75; o[2] = B[i] + (v + 2 - B[i]) * .75;
      o[3] = thM[i] * step(sl * .42, sl * .7, L[i]) * (1 - step(.34, .52, sat));
    });
    const lipM = mask([LIP], [[MOUTH, 0]], Math.max(1, fw * .006));
    lay.lip = lipMaker(L, lipM, w, h);
    const br = fw * .17, ck = [[50, 205], [280, 425]].map(([a, b]) => ({ x: P[a].x * .6 + P[b].x * .4, y: P[a].y * .7 + P[b].y * .3 }));
    lay.blush = layer((i, o) => {
      const x = i % w, y = (i / w) | 0; let a = 0;
      for (const c of ck) { const d = ((x - c.x) ** 2 + ((y - c.y) * 1.25) ** 2) / (br * br); a = Math.max(a, Math.exp(-d * 2)); }
      if (a < .02) return; o[0] = R[i] * 1.03 + 4; o[1] = G[i] * .8; o[2] = B[i] * .87; o[3] = a * skinM[i];
    });

    // 아이라인 + 속눈썹
    const linM = paint((g) => LIDS.forEach((lid, e) => {
      const p = lid.map((i) => P[i]), far = P[EYES[e][8]], out = Math.sign(p[0].x - far.x) || 1, ew = Math.hypot(p[0].x - far.x, p[0].y - far.y);
      const upx = (P[10].x - P[152].x), upy = (P[10].y - P[152].y), ul = Math.hypot(upx, upy) || 1, ux = upx / ul, uy = upy / ul;
      const th = (k) => ew * (.055 - .042 * k / (p.length - 1));
      const tip = { x: p[0].x + (p[0].x - far.x) / ew * ew * .13 + ux * ew * .09, y: p[0].y + (p[0].y - far.y) / ew * ew * .13 + uy * ew * .09 };
      g.beginPath(); g.moveTo(tip.x, tip.y); p.forEach((q, k) => g.lineTo(q.x + ux * th(k), q.y + uy * th(k)));
      for (let k = p.length - 1; k >= 0; k--) g.lineTo(p[k].x, p[k].y); g.closePath(); g.fill();
      g.lineWidth = Math.max(.8, ew * .014);
      for (let n = 0; n < 9; n++) {   // 바깥쪽일수록 길게
        const t = n / 8 * 5.5, a = t | 0, f = t - a, q = { x: p[a].x * (1 - f) + p[a + 1].x * f, y: p[a].y * (1 - f) + p[a + 1].y * f }, len = ew * (.17 - .011 * n), lean = .85 - n * .11;
        g.beginPath(); g.moveTo(q.x, q.y); g.quadraticCurveTo(q.x + out * len * lean * .7 + ux * len * .3, q.y + uy * len * .3, q.x + out * len * lean + ux * len, q.y + uy * len); g.stroke();
      }
    }), Math.max(1, fw * .002));
    lay.liner = layer((i, o) => { o[0] = R[i] * .2 + 22; o[1] = G[i] * .16 + 14; o[2] = B[i] * .16 + 13; o[3] = Math.min(1, linM[i] * 1.25); });
    const shM = paint((g) => LIDS.forEach((lid, e) => { g.beginPath(); lid.forEach((i, k) => (k ? g.lineTo(P[i].x, P[i].y) : g.moveTo(P[i].x, P[i].y))); [...CREASE[e]].reverse().forEach((i) => g.lineTo(P[i].x, P[i].y)); g.closePath(); g.fill(); }), fw * .012);
    lay.shadow = layer((i, o) => { o[0] = R[i] * .86; o[1] = G[i] * .66; o[2] = B[i] * .64; o[3] = shM[i] * (1 - eyeM[i]); });
    const brM = mask(BROWS, [], fw * .007);
    lay.brow = layer((i, o) => { o[0] = R[i] * .55 + 16; o[1] = G[i] * .5 + 10; o[2] = B[i] * .5 + 8; o[3] = brM[i] * .85; });
    // 음영: 볼 아래·턱선·콧대 옆은 어둡게, 콧등·이마·광대는 밝게
    const strokes = (g, list) => list.forEach(([idx, lw]) => { g.lineWidth = fw * lw; g.beginPath(); idx.forEach((i, k) => (k ? g.lineTo(P[i].x, P[i].y) : g.moveTo(P[i].x, P[i].y))); g.stroke(); });
    const coM = paint((g) => strokes(g, [[[177, 147, 187], .06], [[401, 376, 411], .06], [[172, 136, 150], .06], [[397, 365, 379], .06], [[193, 196, 236, 198], .018], [[417, 419, 456, 420], .018]]), fw * .028);
    const hiM = paint((g) => strokes(g, [[[168, 197, 5], .022], [[151, 9], .07], [[117, 118], .05], [[346, 347], .05], [[199, 175], .04]]), fw * .02);
    lay.contour = layer((i, o) => { o[0] = R[i] * .8; o[1] = G[i] * .7; o[2] = B[i] * .66; o[3] = coM[i] * skinM[i] * .8; });
    lay.hi = layer((i, o) => { o[0] = R[i] + (255 - R[i]) * .5; o[1] = G[i] + (255 - G[i]) * .47; o[2] = B[i] + (255 - B[i]) * .43; o[3] = hiM[i] * skinM[i] * .6; });

    // 모양: 1만큼 움직일 때의 거리를 미리 계산
    const ex = new Float32Array(N), ey = new Float32Array(N), jx = new Float32Array(N), jy = new Float32Array(N);
    for (const E of EYES) {
      const c = { x: 0, y: 0 }; for (const i of E) { c.x += P[i].x / E.length; c.y += P[i].y / E.length; }
      const r = Math.hypot(P[E[0]].x - P[E[8]].x, P[E[0]].y - P[E[8]].y) * 1.05;
      for (let y = Math.max(0, c.y - r | 0); y < Math.min(h, c.y + r); y++) for (let x = Math.max(0, c.x - r | 0); x < Math.min(w, c.x + r); x++) {
        const dx = x - c.x, dy = y - c.y, t = (dx * dx + dy * dy) / (r * r); if (t >= 1) continue;
        const k = .16 * (1 - t) * (1 - t); ex[y * w + x] -= dx * k; ey[y * w + x] -= dy * k;
      }
    }
    const ax = { x: P[152].x - P[10].x, y: P[152].y - P[10].y }, al = Math.hypot(ax.x, ax.y) || 1; ax.x /= al; ax.y /= al;
    const edge = (x, y) => Math.min(1, x / (fw * .08), y / (fw * .08), (w - 1 - x) / (fw * .08), (h - 1 - y) / (fw * .08));
    // 점들을 얼굴 가운데 선 쪽으로 밀기
    function push(list, r, amp, dx, dy) {
      const A = list.map(([i, s]) => { const vx = P[i].x - P[10].x, vy = P[i].y - P[10].y, t = vx * ax.x + vy * ax.y, ox = vx - ax.x * t, oy = vy - ax.y * t, m = Math.hypot(ox, oy) || 1; return [P[i].x, P[i].y, ox / m * s, oy / m * s]; });
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        let sx = 0, sy = 0, sw = 0, mx = 0;
        for (const q of A) { const t = ((x - q[0]) ** 2 + (y - q[1]) ** 2) / (r * r); if (t < 1) { const k = (1 - t) * (1 - t); sx += q[2] * k; sy += q[3] * k; sw += k; if (k > mx) mx = k; } }
        if (sw) { const k = mx / sw * amp * edge(x, y); dx[y * w + x] = sx * k; dy[y * w + x] = sy * k; }
      }
    }
    push(JAW, fw * .3, fw * .05, jx, jy);
    const nx = new Float32Array(N), ny = new Float32Array(N), qx = new Float32Array(N), qy = new Float32Array(N);
    push([[129, 1], [358, 1], [198, .6], [420, .6]], fw * .1, fw * .02, nx, ny);
    const fc = P[5], fr = fw * 1.15;   // 얼굴 작게: 코를 가운데로 전체를 살짝 줄이고, 바깥은 자연스럽게 이어 준다
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const dx = x - fc.x, dy = y - fc.y, t = (dx * dx + dy * dy) / (fr * fr); if (t >= 1) continue;
      const k = .09 * (1 - t) * (1 - t) * edge(x, y); qx[i] = dx * k; qy[i] = dy * k;
    }
    return { bx, by, w, h, fw, lay, sh: { big: [ex, ey], jaw: [jx, jy], nose: [nx, ny], face: [qx, qy] } };
  }

  const SHAPES = ['big', 'jaw', 'nose', 'face'];
  const shift = (F, o) => SHAPES.filter((k) => o[k] > 0).map((k) => [...F.sh[k], o[k] / 100]);
  function warp(ctx, F, o) {
    const { w, h } = F, im = ctx.getImageData(F.bx, F.by, w, h), s = im.data, out = new Uint8ClampedArray(s), list = shift(F, o);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      let dx = 0, dy = 0; for (const [a, b, k] of list) { dx += a[i] * k; dy += b[i] * k; }
      if (!dx && !dy) continue;
      const X = clamp(x + dx, 0, w - 1.001), Y = clamp(y + dy, 0, h - 1.001), a = X | 0, b = Y | 0, u = X - a, v = Y - b, p = (b * w + a) * 4, q = p + w * 4;
      for (let k = 0; k < 3; k++) out[i * 4 + k] = (s[p + k] * (1 - u) + s[p + 4 + k] * u) * (1 - v) + (s[q + k] * (1 - u) + s[q + 4 + k] * u) * v;
    }
    im.data.set(out); ctx.putImageData(im, F.bx, F.by);
  }
  // 찍은 점 지우기: 둘레의 깨끗한 색을 안쪽으로 이어서 채운다
  function heal(ctx, t) {
    const cx = t.x * W, cy = t.y * H, F = ready.find((f) => cx >= f.bx && cy >= f.by && cx < f.bx + f.w && cy < f.by + f.h);
    const r = Math.max(5, (F ? F.fw : Math.min(W, H) * .5) * .026), R2 = Math.ceil(r * 1.5), x0 = Math.round(cx) - R2, y0 = Math.round(cy) - R2, n = R2 * 2 + 1;
    if (x0 < 0 || y0 < 0 || x0 + n > W || y0 + n > H) return;
    const im = ctx.getImageData(x0, y0, n, n), d = im.data, src = new Uint8ClampedArray(d), ring = [];
    for (let a = 0; a < 40; a++) {
      const th = a / 40 * Math.PI * 2, c = [0, 0, 0]; let m = 0;
      for (const q of [1.15, 1.25, 1.35]) { const j = (Math.round(R2 + Math.sin(th) * r * q) * n + Math.round(R2 + Math.cos(th) * r * q)) * 4; for (let k = 0; k < 3; k++) c[k] += src[j + k]; m++; }
      ring.push([R2 + Math.cos(th) * r * 1.2, R2 + Math.sin(th) * r * 1.2, c[0] / m, c[1] / m, c[2] / m]);
    }
    const lum = ring.map((q) => q[2] + q[3] + q[4]).sort((a, b) => a - b)[20];
    const good = ring.filter((q) => Math.abs(q[2] + q[3] + q[4] - lum) < 75);   // 머리카락·눈썹 같은 것은 빼고
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const e = Math.hypot(x - R2, y - R2) / r; if (e >= 1.12) continue;
      let sw = 0, c = [0, 0, 0]; for (const q of good) { const k = 1 / ((x - q[0]) ** 2 + (y - q[1]) ** 2 + 1); sw += k; c[0] += q[2] * k; c[1] += q[3] * k; c[2] += q[4] * k; }
      const a = 1 - step(.72, 1.12, e), j = (y * n + x) * 4; for (let k = 0; k < 3; k++) d[j + k] = d[j + k] * (1 - a) + c[k] / sw * a;
    }
    ctx.putImageData(im, x0, y0);
  }

  const ready = faces.map(prepare).filter(Boolean);
  return {
    count: ready.length,
    draw(ctx, o) {
      ctx.globalAlpha = 1; ctx.drawImage(photo, 0, 0);
      for (const F of ready) {
        const put = (q, v, max) => { if (q && v > 0) { ctx.globalAlpha = Math.min(1, v / 100 * max); ctx.drawImage(q.c, F.bx + q.x, F.by + q.y); ctx.globalAlpha = 1; } };
        const A = F.lay;
        put(A.skin, o.skin, .95); put(A.spot, o.spot, 1.4); put(A.dark, o.dark, .9); put(A.tone, o.tone, .7);
      }
      for (const t of o.taps || []) heal(ctx, t);
      for (const F of ready) {
        const put = (q, v, max) => { if (q && v > 0) { ctx.globalAlpha = Math.min(1, v / 100 * max); ctx.drawImage(q.c, F.bx + q.x, F.by + q.y); ctx.globalAlpha = 1; } };
        const A = F.lay;
        put(A.contour, o.contour, .75); put(A.hi, o.contour, .7); put(A.blush, o.blush, .8);
        put(A.eye, o.eye, .9); put(A.shadow, o.shadow, .8); put(A.liner, o.liner, .9); put(A.brow, o.brow, .7); put(A.teeth, o.teeth, .9);
        if (o.lip > 0) put(A.lip(o.lipColor), o.lip, .75);
        if (SHAPES.some((k) => o[k] > 0)) warp(ctx, F, o);
      }
    },
    unwarp(x, y, o) {
      let X = x * W, Y = y * H;
      for (const F of ready) {
        const a = Math.round(X - F.bx), b = Math.round(Y - F.by); if (a < 0 || b < 0 || a >= F.w || b >= F.h) continue;
        const i = b * F.w + a; let dx = 0, dy = 0; for (const [p, q, k] of shift(F, o)) { dx += p[i] * k; dy += q[i] * k; } X += dx; Y += dy; break;
      }
      return { x: X / W, y: Y / H };
    },
  };
};
window.PosePopRetouch.LIPS = { coral: [226, 108, 92], rose: [206, 88, 106], red: [190, 42, 54], mlbb: [184, 102, 98] };
