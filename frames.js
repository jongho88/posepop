/* 포즈팝 (PosePop) — 꾸밈 프레임
 * 모든 그림은 캔버스로 직접 그린 오리지널. 네컷 크기(1200×3600)와 컷 자리는 기존과 같다.
 * 프레임마다:
 *   shape(ctx, i, x, y, w, h)  사진이 보이는 창 모양 (경로만 추가, beginPath 없음) — 촬영 화면에도 쓴다
 *   page(ctx, W, H, S)         바탕
 *   back(ctx, i, r, S)         사진 뒤 꾸밈
 *   front(ctx, i, r, S)        사진 위 꾸밈
 *   footer(ctx, W, fy, S)      아래 제목과 날짜
 * r = { x, y, w, h, k } (k = 크기 배율), S = { INK, FONT, HAND, lang, title, date }
 */
(function () {
  const INK = '#4a3f55';
  const HAND = "'Nanum Pen Script', cursive";

  // ---------- 공통 도우미 ----------
  function rrect(ctx, x, y, w, h, r) {
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function seeded(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function heartPath(ctx, cx, cy, s) {   // s = 너비
    const h = s * 0.9;
    ctx.moveTo(cx, cy + h * 0.45);
    ctx.bezierCurveTo(cx - s * 0.7, cy - h * 0.05, cx - s * 0.42, cy - h * 0.62, cx, cy - h * 0.25);
    ctx.bezierCurveTo(cx + s * 0.42, cy - h * 0.62, cx + s * 0.7, cy - h * 0.05, cx, cy + h * 0.45);
    ctx.closePath();
  }
  function fillStroke(ctx, fill, lw, stroke = INK) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  }
  // 글자마다 색을 바꿔 가며 가운데 정렬로 쓰기
  // 긴 글귀(내 문구)는 가로 폭에 맞게 글씨 크기를 줄인다
  function fitFont(ctx, s, font, maxW) {
    ctx.font = font; const w = ctx.measureText(s).width; if (w <= maxW) return font;
    return font.replace(/(\d+(?:\.\d+)?)px/, (_, n) => Math.max(28, Math.floor(n * maxW / w)) + 'px');
  }
  function colorText(ctx, s, cx, cy, font, colors, outline) {
    ctx.save(); font = fitFont(ctx, s, font, cx * 2 - 140); ctx.font = font; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const chars = [...s], ws = chars.map((c) => ctx.measureText(c).width);
    let x = cx - ws.reduce((a, b) => a + b, 0) / 2;
    chars.forEach((c, n) => {
      if (outline) { ctx.lineJoin = 'round'; ctx.lineWidth = outline.w; ctx.strokeStyle = outline.c; ctx.strokeText(c, x, cy); }
      ctx.fillStyle = Array.isArray(colors) ? colors[n % colors.length] : colors; ctx.fillText(c, x, cy);
      x += ws[n];
    });
    ctx.restore();
  }
  function dateLine(ctx, s, cx, cy, font, color) {
    ctx.save(); ctx.font = fitFont(ctx, s, font, cx * 2 - 140); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(s, cx, cy); ctx.restore();
  }
  function face(ctx, cx, cy, s, ink = INK) {   // 점 눈 + 웃는 입
    ctx.fillStyle = ink;
    ctx.beginPath(); ctx.arc(cx - s * 0.28, cy - s * 0.05, s * 0.08, 0, 7); ctx.arc(cx + s * 0.28, cy - s * 0.05, s * 0.08, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy + s * 0.08, s * 0.16, 0.25, Math.PI - 0.25); ctx.lineWidth = s * 0.07; ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.stroke();
  }

  // ---------- 1. 낙서 (손그림 테두리) ----------
  const DOODLE_COLORS = ['#e8684f', '#f2b928', '#4fa86b', '#4a8fd9'];
  const BLOB = [[0.05, 0.4, 0.03, 1.2, -0.08], [0.06, 2.1, 0.035, 0.3, 0.06], [0.045, 1.0, 0.04, 2.6, -0.04], [0.055, 3.0, 0.03, 1.9, 0.07]];
  function blobPts(i, x, y, w, h) {
    const [a1, p1, a2, p2, rot] = BLOB[i % 4], cx = x + w / 2, cy = y + h / 2;
    const rx = w * 0.47 / 1.1, ry = h * 0.46 / 1.1, pts = [];
    for (let n = 0; n < 96; n++) {
      const t = n / 96 * Math.PI * 2, r = 1 + a1 * Math.sin(2 * t + p1) + a2 * Math.sin(3 * t + p2);
      const px = Math.cos(t) * r, py = Math.sin(t) * r;
      pts.push([cx + (px * Math.cos(rot) - py * Math.sin(rot)) * rx, cy + (px * Math.sin(rot) + py * Math.cos(rot)) * ry]);
    }
    return pts;
  }
  function loopLine(ctx, x0, y0, x1, y1, loops, amp) {   // 꼬불꼬불 고리 선
    ctx.beginPath(); ctx.moveTo(x0, y0);
    const N = 120;
    for (let n = 1; n <= N; n++) {
      const t = n / N, a = t * loops * Math.PI * 2;
      const bx = x0 + (x1 - x0) * t, by = y0 + (y1 - y0) * t;
      const len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
      ctx.lineTo(bx + Math.cos(a) * amp * 0.9 * (x1 - x0) / len + nx * Math.sin(a) * amp, by + Math.cos(a) * amp * 0.9 * (y1 - y0) / len + ny * Math.sin(a) * amp);
    }
  }
  const doodle = {
    bg: '#fffdf8', colors: DOODLE_COLORS, bgs: ['#fffdf8', '#fde9e4', '#fdf3cf', '#e3f3e6', '#e2eefb'],
    shape(ctx, i, x, y, w, h) { const p = blobPts(i, x, y, w, h); ctx.moveTo(p[0][0], p[0][1]); p.forEach(([a, b]) => ctx.lineTo(a, b)); ctx.closePath(); },
    page(ctx, W, H, S) { ctx.fillStyle = S.bg; ctx.fillRect(0, 0, W, H); },
    back(ctx, i, r) {
      const { x, y, w, h, k } = r, col = DOODLE_COLORS[i];
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (i === 0) {         // 꼭지와 잎
        ctx.beginPath(); ctx.moveTo(x + w * 0.72, y + h * 0.1); ctx.quadraticCurveTo(x + w * 0.78, y - h * 0.02, x + w * 0.86, y - h * 0.02);
        ctx.lineWidth = 16 * k; ctx.strokeStyle = col; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x + w * 0.93, y + h * 0.03, 70 * k, 30 * k, 0.5, 0, 7); ctx.fillStyle = col; ctx.fill();
        loopLine(ctx, x + w * 0.98, y + h * 0.55, x + w * 1.12, y + h * 0.95, 2, 26 * k); ctx.lineWidth = 12 * k; ctx.strokeStyle = col; ctx.stroke();
      } else if (i === 1) {  // 햇살 같은 뾰족 장식
        const cx = x + w * 0.06, cy = y + h * 0.14;
        ctx.fillStyle = col; ctx.beginPath();
        for (let n = 0; n < 18; n++) { const a = n / 18 * Math.PI * 2, rr = n % 2 ? 40 * k : 96 * k; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
        ctx.closePath(); ctx.fill();
        loopLine(ctx, x - w * 0.1, y + h * 0.8, x + w * 0.12, y + h * 1.0, 1.5, 24 * k); ctx.lineWidth = 12 * k; ctx.strokeStyle = col; ctx.stroke();
      } else if (i === 2) {  // 위쪽 잎 두 장
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(x + w * 0.44, y + h * 0.02, 74 * k, 34 * k, -0.4, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + w * 0.56, y + h * 0.02, 74 * k, 34 * k, 0.4, 0, 7); ctx.fill();
        loopLine(ctx, x + w * 1.0, y + h * 0.3, x + w * 1.1, y + h * 0.7, 1.5, 26 * k); ctx.lineWidth = 12 * k; ctx.strokeStyle = col; ctx.stroke();
      } else {               // 물결 꼬리
        ctx.beginPath(); ctx.moveTo(x + w * 0.9, y + h * 0.88);
        ctx.bezierCurveTo(x + w * 1.02, y + h * 0.98, x + w * 0.94, y + h * 1.08, x + w * 1.08, y + h * 1.06);
        ctx.lineWidth = 14 * k; ctx.strokeStyle = col; ctx.stroke();
        loopLine(ctx, x - w * 0.1, y + h * 0.15, x + w * 0.05, y + h * 0.4, 1.5, 22 * k); ctx.stroke();
      }
      ctx.restore();
    },
    front(ctx, i, r) {
      ctx.save(); ctx.beginPath(); this.shape(ctx, i, r.x, r.y, r.w, r.h);
      fillStroke(ctx, null, 22 * r.k, DOODLE_COLORS[i]); ctx.restore();
    },
    footer(ctx, W, fy, S) {
      colorText(ctx, S.title, W / 2, fy + 130, `150px ${HAND}`, DOODLE_COLORS);
      dateLine(ctx, S.date, W / 2, fy + 240, `64px ${HAND}`, 'rgba(74,63,85,.7)');
    },
  };

  // ---------- 2. 만화 (말풍선) ----------
  function bubble(ctx, cx, cy, w, h, tail, k) {   // 둥근 말풍선
    ctx.beginPath(); ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, 7);
    ctx.moveTo(cx + tail[0] * w * 0.2, cy + h * 0.3); ctx.lineTo(cx + tail[0] * w * 0.55, cy + h * 0.85); ctx.lineTo(cx + tail[0] * w * 0.02, cy + h * 0.42);
    fillStroke(ctx, '#fff', 7 * k, '#222');
    ctx.beginPath(); ctx.ellipse(cx, cy, w / 2 - 5 * k, h / 2 - 5 * k, 0, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
  }
  function burst(ctx, cx, cy, w, h, k, rnd) {     // 뾰족 외침 풍선
    ctx.beginPath();
    const N = 22;
    for (let n = 0; n < N; n++) {
      const a = n / N * Math.PI * 2, rr = n % 2 ? 1 : 1.22 + rnd() * 0.12;
      ctx.lineTo(cx + Math.cos(a) * w / 2 * rr, cy + Math.sin(a) * h / 2 * rr);
    }
    ctx.closePath(); fillStroke(ctx, '#fff', 7 * k, '#222');
  }
  function faceHeart(ctx, cx, cy, s, rot, fill, k) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.beginPath(); heartPath(ctx, 0, 0, s); fillStroke(ctx, fill, 6 * k, '#222');
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-s * 0.16, -s * 0.06, s * 0.04, 0, 7); ctx.arc(s * 0.16, -s * 0.06, s * 0.04, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.1, s * 0.1); ctx.quadraticCurveTo(0, s * 0.16, s * 0.1, s * 0.08); ctx.lineWidth = 4 * k; ctx.stroke();
    ctx.restore();
  }
  function flower(ctx, cx, cy, s, k, fill = '#fff', center = '#ffd84a', ink = '#222') {
    for (let n = 0; n < 5; n++) {
      const a = n / 5 * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * s * 0.5, cy + Math.sin(a) * s * 0.5, s * 0.34, 0, 7); fillStroke(ctx, fill, 4 * k, ink);
    }
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.3, 0, 7); fillStroke(ctx, center, 4 * k, ink);
  }
  const COMIC_TEXT = { ko: ['찰칵!', '귀여워!!', '최고야', '사랑해!'], en: ['Snap!', 'So cute!!', 'Best!', 'Love ya!'] };
  const comic = {
    bg: '#fff1a6', bgs: ['#fff1a6', '#ffd6e2', '#c9f0dc', '#cde8fb', '#e2d8fb'], colors: ['#f06d8f', '#222', '#ffd84a', '#7cc6f0'],
    shape(ctx, i, x, y, w, h) { ctx.rect(x, y, w, h); },
    page(ctx, W, H, S) {
      ctx.fillStyle = S.bg; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = '#000';   // 망점 무늬
      for (let yy = 20; yy < H; yy += 34) for (let xx = (yy / 34 % 2) * 17 + 10; xx < W; xx += 34) { ctx.beginPath(); ctx.arc(xx, yy, 4, 0, 7); ctx.fill(); }
      ctx.restore();
    },
    back(ctx, i, r) { ctx.fillStyle = '#222'; ctx.fillRect(r.x + 4 * r.k, r.y + 6 * r.k, r.w + 14 * r.k, r.h + 14 * r.k); },   // 만화 칸 그림자
    front(ctx, i, r, S) {
      const { x, y, w, h, k } = r, rnd = seeded(i * 77 + 5);
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, w, h); fillStroke(ctx, null, 10 * k, '#222');
      const txt = COMIC_TEXT[S.lang][i];
      ctx.font = `76px ${HAND}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (i === 0) {
        bubble(ctx, x + w * 0.83, y + h * 0.1, 300 * k, 130 * k, [-1], k);
        ctx.fillStyle = '#222'; ctx.fillText(txt, x + w * 0.83, y + h * 0.1);
        faceHeart(ctx, x + w * 0.04, y + h * 0.04, 120 * k, -0.25, '#f06d8f', k);
      } else if (i === 1) {
        burst(ctx, x + w * 0.1, y + h * 0.72, 250 * k, 150 * k, k, rnd);
        ctx.fillStyle = '#222'; ctx.fillText(txt, x + w * 0.1, y + h * 0.72);
        flower(ctx, x + w * 0.92, y + h * 0.1, 56 * k, k);
      } else if (i === 2) {
        bubble(ctx, x + w * 0.2, y + h * 0.9, 300 * k, 130 * k, [1], k);
        ctx.fillStyle = '#222'; ctx.fillText(txt, x + w * 0.2, y + h * 0.9);
        faceHeart(ctx, x + w * 0.97, y + h * 0.18, 110 * k, 0.3, '#ffb3c8', k);
        ctx.beginPath(); ctx.arc(x + w * 0.88, y + h * 0.34, 10 * k, 0, 7); ctx.arc(x + w * 0.84, y + h * 0.42, 15 * k, 0, 7); fillStroke(ctx, '#fff', 4 * k, '#222');
      } else {
        burst(ctx, x + w * 0.88, y + h * 0.28, 250 * k, 150 * k, k, rnd);
        ctx.fillStyle = '#222'; ctx.fillText(txt, x + w * 0.88, y + h * 0.28);
        flower(ctx, x + w * 0.05, y + h * 0.95, 56 * k, k, '#fff', '#f06d8f');
      }
      ctx.restore();
    },
    footer(ctx, W, fy, S) {
      // 손글씨 + 만화처럼 검은 그림자·테두리
      colorText(ctx, S.title, W / 2 + 6, fy + 138, `170px ${HAND}`, '#222', { w: 10, c: '#222' });
      colorText(ctx, S.title, W / 2, fy + 130, `170px ${HAND}`, '#f06d8f', { w: 10, c: '#222' });
      dateLine(ctx, S.date, W / 2, fy + 240, `60px ${HAND}`, '#222');
    },
  };

  // ---------- 3. 꽃 우표 (빈티지) ----------
  function perforate(ctx, x, y, w, h, bg, rad) {   // 우표 톱니: 바탕색 반원으로 가장자리 물기
    ctx.save(); ctx.fillStyle = bg;
    const step = rad * 2.6;
    for (let t = x + step / 2; t < x + w; t += step) { ctx.beginPath(); ctx.arc(t, y, rad, 0, 7); ctx.arc(t, y + h, rad, 0, 7); ctx.fill(); }
    for (let t = y + step / 2; t < y + h; t += step) { ctx.beginPath(); ctx.arc(x, t, rad, 0, 7); ctx.arc(x + w, t, rad, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  function tulip(ctx, x, y, s, rot, fill, k) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.lineWidth = 3.5 * k; ctx.strokeStyle = INK; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 0.08, -s * 0.5, 0, -s * 0.9); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-s * 0.16, -s * 0.32, s * 0.08, s * 0.24, -0.5, 0, 7); fillStroke(ctx, '#b9cfa4', 3.5 * k);
    ctx.beginPath(); ctx.ellipse(s * 0.18, -s * 0.45, s * 0.07, s * 0.22, 0.5, 0, 7); fillStroke(ctx, '#b9cfa4', 3.5 * k);
    ctx.beginPath(); ctx.moveTo(-s * 0.17, -s * 1.12); ctx.lineTo(-s * 0.09, -s * 0.98); ctx.lineTo(0, -s * 1.14); ctx.lineTo(s * 0.09, -s * 0.98); ctx.lineTo(s * 0.17, -s * 1.12);
    ctx.quadraticCurveTo(s * 0.2, -s * 0.86, 0, -s * 0.84); ctx.quadraticCurveTo(-s * 0.2, -s * 0.86, -s * 0.17, -s * 1.12); ctx.closePath();
    fillStroke(ctx, fill, 3.5 * k);
    ctx.restore();
  }
  function daisy(ctx, x, y, s, k, petal = '#fff', center = '#f2d27a') {
    for (let n = 0; n < 8; n++) {
      const a = n / 8 * Math.PI * 2; ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * s * 0.42, y + Math.sin(a) * s * 0.42, s * 0.3, s * 0.15, a, 0, 7); fillStroke(ctx, petal, 3 * k);
    }
    ctx.beginPath(); ctx.arc(x, y, s * 0.2, 0, 7); fillStroke(ctx, center, 3 * k);
  }
  function stampWindow(ctx, i, x, y, w, h, insetX, insetY) {
    if (i % 2 === 0) ctx.ellipse(x + w / 2, y + h / 2, w / 2 - w * insetX * 1.6, h / 2 - h * insetY * 1.3, 0, 0, Math.PI * 2);
    else rrect(ctx, x + w * insetX * 1.5, y + h * insetY, w - w * insetX * 3, h - h * insetY * 2.3, w * 0.02);
  }
  const floral = {
    bg: '#d9cff0', bgs: ['#d9cff0', '#f3d3dc', '#d3e6cc', '#cfe0f2', '#efe3cf'], colors: ['#d9cff0', '#fbf7ec', '#e9a7b8', '#b9cfa4'],
    shape(ctx, i, x, y, w, h) { stampWindow(ctx, i, x, y, w, h, 0.07, 0.09); },
    page(ctx, W, H, S) { ctx.fillStyle = S.bg; ctx.fillRect(0, 0, W, H); },
    back(ctx, i, r, S) {
      const { x, y, w, h, k } = r;
      ctx.save(); ctx.shadowColor = 'rgba(74,63,85,.15)'; ctx.shadowBlur = 14 * k; ctx.shadowOffsetY = 4 * k;
      ctx.fillStyle = '#fbf7ec'; ctx.fillRect(x - 14 * k, y - 10 * k, w + 28 * k, h + 20 * k); ctx.restore();
      perforate(ctx, x - 14 * k, y - 10 * k, w + 28 * k, h + 20 * k, S.bg, 9 * k);
      ctx.save(); ctx.beginPath(); ctx.rect(x + 4 * k, y + 8 * k, w - 8 * k, h - 16 * k); ctx.setLineDash([3 * k, 7 * k]); ctx.lineWidth = 3 * k; ctx.strokeStyle = 'rgba(74,63,85,.45)'; ctx.stroke(); ctx.restore();
      ctx.save(); ctx.beginPath(); this.shape(ctx, i, x, y, w, h); ctx.fillStyle = '#e4dcf6'; ctx.fill(); ctx.restore();
    },
    front(ctx, i, r, S) {
      const { x, y, w, h, k } = r;
      ctx.save(); ctx.beginPath(); this.shape(ctx, i, x, y, w, h); fillStroke(ctx, null, 4 * k);
      const s = 130 * k, pinks = ['#e9a7b8', '#f2c4a0', '#c9b6f2'];
      if (i % 2 === 0) {   // 타원 창: 네 귀퉁이에 꽃
        tulip(ctx, x + w * 0.07, y + h * 0.95, s, -0.35, pinks[0], k); daisy(ctx, x + w * 0.15, y + h * 0.88, 44 * k, k);
        tulip(ctx, x + w * 0.93, y + h * 0.95, s, 0.35, pinks[1], k); daisy(ctx, x + w * 0.85, y + h * 0.9, 40 * k, k, '#fff', '#e9a7b8');
        tulip(ctx, x + w * 0.06, y + h * 0.28, s * 0.85, -0.2, pinks[2], k); daisy(ctx, x + w * 0.92, y + h * 0.12, 44 * k, k);
        daisy(ctx, x + w * 0.5, y + h * 0.03, 40 * k, k, '#f7d9e1', '#f2d27a');
      } else {             // 네모 창: 양옆 꽃 + 아래 날짜
        tulip(ctx, x + w * 0.035, y + h * 0.9, s * 0.9, -0.1, pinks[i === 1 ? 0 : 2], k);
        tulip(ctx, x + w * 0.965, y + h * 0.9, s * 0.9, 0.1, pinks[1], k);
        daisy(ctx, x + w * 0.04, y + h * 0.12, 36 * k, k); daisy(ctx, x + w * 0.96, y + h * 0.12, 36 * k, k, '#fff', '#e9a7b8');
        dateLine(ctx, S.date, x + w / 2, y + h * 0.93, `52px ${HAND}`, 'rgba(74,63,85,.75)');
      }
      ctx.restore();
    },
    footer(ctx, W, fy, S) {
      ctx.save(); ctx.translate(W / 2, fy + 130);
      tulip(ctx, -430, 70, 120, -0.25, '#e9a7b8', 1); tulip(ctx, 430, 70, 120, 0.25, '#f2c4a0', 1); ctx.restore();
      colorText(ctx, S.title, W / 2, fy + 130, `128px ${HAND}`, '#6c5a8f');
      dateLine(ctx, S.date, W / 2, fy + 236, `58px ${HAND}`, 'rgba(74,63,85,.7)');
    },
  };

  // ---------- 4. 체리 (토끼와 고양이) ----------
  function cherry(ctx, x, y, s, rot, k) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.lineWidth = 3 * k; ctx.strokeStyle = '#6f8f5a'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-s * 0.35, s * 0.3); ctx.quadraticCurveTo(-s * 0.2, -s * 0.3, s * 0.1, -s * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.3, s * 0.38); ctx.quadraticCurveTo(s * 0.2, -s * 0.2, s * 0.1, -s * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(s * 0.32, -s * 0.66, s * 0.22, s * 0.1, -0.4, 0, 7); ctx.fillStyle = '#8fb879'; ctx.fill();
    for (const [cx, cy] of [[-s * 0.35, s * 0.45], [s * 0.3, s * 0.52]]) {
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.24, 0, 7); fillStroke(ctx, '#e5535f', 2.5 * k, '#9b3440');
      ctx.beginPath(); ctx.arc(cx - s * 0.08, cy - s * 0.08, s * 0.06, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill();
    }
    ctx.restore();
  }
  function bunny(ctx, x, y, s, k) {   // 아래쪽이 창 가장자리에 걸치는 얼굴
    ctx.save(); ctx.lineWidth = 3.5 * k;
    for (const dx of [-0.22, 0.22]) { ctx.beginPath(); ctx.ellipse(x + dx * s, y - s * 0.62, s * 0.13, s * 0.36, dx * 0.6, 0, 7); fillStroke(ctx, '#fff', 3.5 * k); ctx.beginPath(); ctx.ellipse(x + dx * s, y - s * 0.6, s * 0.05, s * 0.22, dx * 0.6, 0, 7); ctx.fillStyle = '#f7c6cf'; ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(x, y, s * 0.48, s * 0.38, 0, 0, 7); fillStroke(ctx, '#fff', 3.5 * k);
    ctx.fillStyle = '#f7b6c2'; ctx.beginPath(); ctx.ellipse(x - s * 0.28, y + s * 0.08, s * 0.08, s * 0.05, 0, 0, 7); ctx.ellipse(x + s * 0.28, y + s * 0.08, s * 0.08, s * 0.05, 0, 0, 7); ctx.fill();
    face(ctx, x, y - s * 0.02, s * 0.5);
    ctx.restore();
  }
  function kitty(ctx, x, y, s, k) {
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x - s * 0.44, y - s * 0.05); ctx.lineTo(x - s * 0.36, y - s * 0.52); ctx.lineTo(x - s * 0.1, y - s * 0.32);
    ctx.lineTo(x + s * 0.1, y - s * 0.32); ctx.lineTo(x + s * 0.36, y - s * 0.52); ctx.lineTo(x + s * 0.44, y - s * 0.05);
    ctx.ellipse(x, y, s * 0.46, s * 0.36, 0, 0, Math.PI); ctx.closePath(); fillStroke(ctx, '#f6d77a', 3.5 * k);
    ctx.fillStyle = '#f7b6c2'; ctx.beginPath(); ctx.ellipse(x - s * 0.26, y + s * 0.08, s * 0.08, s * 0.05, 0, 0, 7); ctx.ellipse(x + s * 0.26, y + s * 0.08, s * 0.08, s * 0.05, 0, 0, 7); ctx.fill();
    face(ctx, x, y - s * 0.02, s * 0.5);
    ctx.restore();
  }
  const CHERRY_SPOTS = [[0.06, 0.12], [0.2, 0.04], [0.82, 0.05], [0.95, 0.2], [0.04, 0.55], [0.96, 0.6], [0.08, 0.93], [0.3, 0.96], [0.7, 0.95], [0.93, 0.92], [0.5, 0.03]];
  const cherryFrame = {
    bg: '#e7c3d6', bgs: ['#e7c3d6', '#f6d4cf', '#d7e9d2', '#d4e3f3', '#f4ead7'], colors: ['#e7c3d6', '#e5535f', '#fff', '#f6d77a'],
    shape(ctx, i, x, y, w, h) { stampWindow(ctx, i, x, y, w, h, 0.07, 0.09); },
    page(ctx, W, H, S) { ctx.fillStyle = S.bg; ctx.fillRect(0, 0, W, H); },
    back(ctx, i, r) {
      const { x, y, w, h, k } = r;
      ctx.fillStyle = '#fffaf1'; ctx.fillRect(x - 12 * k, y - 10 * k, w + 24 * k, h + 20 * k);
      ctx.save(); ctx.beginPath(); ctx.rect(x - 4 * k, y - 2 * k, w + 8 * k, h + 4 * k); ctx.setLineDash([10 * k, 8 * k]); ctx.lineWidth = 3.5 * k; ctx.strokeStyle = '#7a5c62'; ctx.stroke(); ctx.restore();
      const rnd = seeded(i * 31 + 3);
      CHERRY_SPOTS.forEach(([a, b]) => cherry(ctx, x + w * a, y + h * b, (42 + rnd() * 14) * k, rnd() - 0.5, k));
      ctx.save(); ctx.beginPath(); this.shape(ctx, i, x, y, w, h); ctx.fillStyle = '#f5dbe3'; ctx.fill(); ctx.restore();
    },
    front(ctx, i, r) {
      const { x, y, w, h, k } = r;
      ctx.save(); ctx.beginPath(); this.shape(ctx, i, x, y, w, h); fillStroke(ctx, null, 3.5 * k, '#7a5c62'); ctx.restore();
      const s = 120 * k;
      if (i === 0) { bunny(ctx, x + w * 0.8, y + h * 0.17, s, k); kitty(ctx, x + w * 0.9, y + h * 0.22, s * 0.85, k); }
      else if (i === 1) { kitty(ctx, x + w * 0.1, y + h * 0.88, s * 0.85, k); bunny(ctx, x + w * 0.9, y + h * 0.86, s * 0.9, k); }
      else if (i === 2) { bunny(ctx, x + w * 0.44, y + h * 0.93, s * 0.9, k); kitty(ctx, x + w * 0.56, y + h * 0.95, s * 0.8, k); }
      else { kitty(ctx, x + w * 0.1, y + h * 0.12, s * 0.85, k); bunny(ctx, x + w * 0.9, y + h * 0.14, s * 0.9, k); }
    },
    footer(ctx, W, fy, S) {
      cherry(ctx, W / 2 - 430, fy + 120, 80, -0.2, 1); cherry(ctx, W / 2 + 430, fy + 120, 80, 0.2, 1);
      colorText(ctx, S.title, W / 2, fy + 130, `132px ${HAND}`, '#b8434f');
      dateLine(ctx, S.date, W / 2, fy + 236, `58px ${HAND}`, 'rgba(122,92,98,.85)');
    },
  };

  // ---------- 5. 스크랩북 (메모지와 마스킹테이프) ----------
  const PAPER = [['#f6b3a9', '#fff7ee'], ['#a9d3f0', '#fffbe9'], ['#f9da7d', '#fdf2f6'], ['#bde0b2', '#f4fbff']];
  function scallopPaper(ctx, x, y, w, h, rad, fill, k) {
    const pts = [], step = rad * 1.6;
    for (let t = x; t <= x + w; t += step) pts.push([t, y], [t, y + h]);
    for (let t = y; t <= y + h; t += step) pts.push([x, t], [x + w, t]);
    ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 7 * k;
    ctx.beginPath(); pts.forEach(([a, b]) => { ctx.moveTo(a + rad, b); ctx.arc(a, b, rad, 0, 7); }); ctx.rect(x, y, w, h); ctx.stroke();
    ctx.fillStyle = fill; ctx.beginPath(); pts.forEach(([a, b]) => { ctx.moveTo(a + rad, b); ctx.arc(a, b, rad, 0, 7); }); ctx.rect(x, y, w, h); ctx.fill();
    ctx.restore();
  }
  function tape(ctx, cx, cy, w, h, rot, color, k) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2);
    for (let n = 0; n <= 6; n++) ctx.lineTo(-w / 2 + (n % 2 ? 6 : 0) * k, -h / 2 + h * n / 6);
    ctx.lineTo(w / 2, h / 2);
    for (let n = 6; n >= 0; n--) ctx.lineTo(w / 2 - (n % 2 ? 6 : 0) * k, -h / 2 + h * n / 6);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    ctx.globalAlpha = 0.25; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4 * k;
    for (let t = -w / 2 + 14 * k; t < w / 2; t += 22 * k) { ctx.beginPath(); ctx.moveTo(t, -h / 2); ctx.lineTo(t + 10 * k, h / 2); ctx.stroke(); }
    ctx.restore();
  }
  function star(ctx, cx, cy, s, rot, fill, k) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.beginPath();
    for (let n = 0; n < 10; n++) { const a = n / 10 * Math.PI * 2 - Math.PI / 2, rr = n % 2 ? s * 0.42 : s; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); fillStroke(ctx, fill, 5 * k); face(ctx, 0, s * 0.08, s * 0.45); ctx.restore();
  }
  const scrap = {
    bg: '#f7edd9', bgs: ['#f7edd9', '#fbe3e3', '#e4f0df', '#e1ecf7', '#ffffff'], colors: ['#f6b3a9', '#a9d3f0', '#f9da7d', '#bde0b2'],
    shape(ctx, i, x, y, w, h) { rrect(ctx, x + w * 0.05, y + h * 0.065, w * 0.9, h * 0.87, w * 0.015); },
    page(ctx, W, H, S) {
      ctx.fillStyle = S.bg; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(160,130,90,.18)';
      for (let yy = 24; yy < H; yy += 48) for (let xx = 24; xx < W; xx += 48) { ctx.beginPath(); ctx.arc(xx, yy, 3, 0, 7); ctx.fill(); }
    },
    back(ctx, i, r) {
      const { x, y, w, h, k } = r, [col, paper] = PAPER[i], rot = [-0.035, 0.03, -0.025, 0.035][i];
      ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot);   // 뒤에 비스듬히 놓인 색종이
      ctx.beginPath(); ctx.rect(-w / 2 + 14 * k, -h / 2 + 4 * k, w - 8 * k, h - 4 * k); fillStroke(ctx, col, 6 * k); ctx.restore();
      scallopPaper(ctx, x + 12 * k, y + 12 * k, w - 24 * k, h - 24 * k, 16 * k, paper, k);
      ctx.save(); ctx.beginPath(); this.shape(ctx, i, x, y, w, h); ctx.fillStyle = '#efe6d6'; ctx.fill(); ctx.restore();
    },
    front(ctx, i, r) {
      const { x, y, w, h, k } = r;
      ctx.save(); ctx.beginPath(); this.shape(ctx, i, x, y, w, h); fillStroke(ctx, null, 4 * k, 'rgba(74,63,85,.55)'); ctx.restore();
      if (i === 0) { tape(ctx, x + w * 0.5, y + h * 0.02, 220 * k, 64 * k, -0.04, '#9fd7c3', k); }
      else if (i === 1) {
        tape(ctx, x + w * 0.08, y + h * 0.06, 200 * k, 60 * k, -0.7, '#f4a7b9', k);
        ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.03, 50 * k, 0, 7); fillStroke(ctx, '#ffe07a', 5 * k); face(ctx, x + w * 0.5, y + h * 0.035, 42 * k);
      } else if (i === 2) {
        tape(ctx, x + w * 0.92, y + h * 0.05, 200 * k, 60 * k, 0.7, '#c9b6f2', k);
        star(ctx, x + w * 0.05, y + h * 0.92, 64 * k, -0.2, '#ffe07a', k);
      } else {
        tape(ctx, x + w * 0.5, y + h * 0.02, 220 * k, 64 * k, 0.05, '#ffd08a', k);
        ctx.save(); ctx.translate(x + w * 0.94, y + h * 0.9); ctx.rotate(0.2); ctx.beginPath(); heartPath(ctx, 0, 0, 110 * k); fillStroke(ctx, '#f6879a', 5 * k); ctx.restore();
      }
    },
    footer(ctx, W, fy, S) {
      colorText(ctx, S.title, W / 2, fy + 130, `150px ${HAND}`, ['#e86b5e', '#3f8fd0', '#e2a72e', '#4a9a5e'], { w: 16, c: '#fff' });
      dateLine(ctx, S.date, W / 2, fy + 240, `60px ${HAND}`, 'rgba(74,63,85,.7)');
    },
  };

  // ---------- 6. 필름 ----------
  const film = {
    bg: '#1f1c22', bgs: ['#1f1c22', '#2a3550', '#4a3427', '#26402f', '#5a2730'], colors: ['#1f1c22', '#f3efe6', '#ff9d4d', '#555'],
    shape(ctx, i, x, y, w, h) { rrect(ctx, x, y, w, h, Math.max(2, w * 0.006)); },
    page(ctx, W, H, S) {
      ctx.fillStyle = S.bg; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#f3efe6';
      for (let yy = 30; yy < H - 30; yy += 92) { ctx.beginPath(); rrect(ctx, 34, yy, 40, 56, 9); rrect(ctx, W - 74, yy, 40, 56, 9); ctx.fill(); }
    },
    back() {},
    front(ctx, i, r) {
      const { x, y, h } = r;
      ctx.save(); ctx.font = '700 26px ui-monospace, Menlo, monospace'; ctx.fillStyle = '#ff9d4d'; ctx.textBaseline = 'middle';
      ctx.translate(x - 16, y + h / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText(`▸ ${i + 1}A`, 0, 0);
      ctx.restore();
    },
    footer(ctx, W, fy, S) {
      dateLine(ctx, S.title, W / 2, fy + 130, `800 96px ${S.FONT}`, '#f3efe6');
      dateLine(ctx, `${S.date}  ·  ISO 400`, W / 2, fy + 236, '700 40px ui-monospace, Menlo, monospace', '#ff9d4d');
    },
  };

  window.PosePopFrames = { doodle, comic, floral, cherry: cherryFrame, scrap, film, HAND };
})();
