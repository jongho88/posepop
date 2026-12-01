/* 포즈팝 — 배경 지우기용 사람 영역 찾기 (MediaPipe Image Segmenter, 폰 안에서만 처리)
 *
 * 촬영 중에는 쓰지 않고, 결과 화면에서 '지우기'를 누를 때 네 장만 한 번 처리한다. 모델은 그때 처음 내려받는다.
 * 정교한 모델(머리카락·피부·옷·배경을 나눠 알려줌, 약 16MB)을 쓴다. 너무 느리면 USE를 'fast'로 되돌리기.
 * 쓰는 법: const seg = PosePopSeg(libs); await seg.load(); seg.state === 'ready'; seg.mask(canvas) → 흰=사람 알파 캔버스
 */
window.PosePopSeg = (LIBS) => {
  'use strict';
  const MODELS = {
    fine: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite',
    fast: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
  };
  const USE = 'fine';
  const seg = { tool: null, state: 'idle', wait: null };
  const maskCache = new WeakMap();     // 사진 → 사람 모양(알파) 캔버스
  function loadSegmenter() {
    if (window.__posepopFakeSeg) { seg.state = 'ready'; return Promise.resolve(); }   // 테스트용
    if (seg.wait) return seg.wait;
    seg.state = 'loading';
    seg.wait = (async () => {
      for (const base of LIBS) {
        try {
          const v = await import(base + '/vision_bundle.mjs');
          const files = await v.FilesetResolver.forVisionTasks(base + '/wasm');
          const opts = (delegate) => ({ baseOptions: { modelAssetPath: MODELS[USE], delegate }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
          try { seg.tool = await v.ImageSegmenter.createFromOptions(files, opts('GPU')); }
          catch { seg.tool = await v.ImageSegmenter.createFromOptions(files, opts('CPU')); }
          seg.state = 'ready'; return;
        } catch (e) { console.warn('segmenter', base, e); }
      }
      seg.state = 'failed'; seg.wait = null;
    })();
    return seg.wait;
  }
  // 사진 한 장에서 사람 모양(흰=사람) 만들기
  function personMask(photo) {
    if (maskCache.has(photo)) return maskCache.get(photo);
    let w, h, data, multi = false;
    if (window.__posepopFakeSeg) ({ w, h, data } = window.__posepopFakeSeg(photo));
    else {
      const res = seg.tool.segment(photo);
      const ms = res.confidenceMasks, m = ms[0]; w = m.width; h = m.height;
      if (ms.length > 1) {   // 정교한 모델: 0번이 배경 → 사람 = 1 - 배경 (머리카락·피부·옷·안경 모두 포함)
        const bgArr = m.getAsFloat32Array(); data = new Float32Array(bgArr.length);
        for (let i = 0; i < bgArr.length; i++) data[i] = 1 - bgArr[i];
        multi = true;
      } else data = m.getAsFloat32Array().slice();
      res.close && res.close();
    }
    // 모델에 따라 사람/배경이 뒤바뀌어 나올 수 있어, 가운데가 사람이 되도록 맞춘다
    const at = (x, y) => data[Math.floor(y * (h - 1)) * w + Math.floor(x * (w - 1))];
    const center = (at(.5, .55) + at(.45, .7) + at(.55, .7)) / 3, corner = (at(.02, .02) + at(.98, .02)) / 2;
    const flip = !multi && center < corner;
    const small = document.createElement('canvas'); small.width = w; small.height = h;
    const sx = small.getContext('2d'), img = sx.createImageData(w, h);
    let p = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) p[i] = flip ? 1 - data[i] : data[i];
    // 1) 부드럽게: 가로·세로 상자 흐림 두 번 (계단 모양 가장자리 없애기)
    const blur = (src, r) => {
      const tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = r * 2 + 1;
      for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += src[y * w + Math.min(w - 1, Math.max(0, x))];
        for (let x = 0; x < w; x++) { tmp[y * w + x] = s / n; s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)]; } }
      for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (let y = 0; y < h; y++) { out[y * w + x] = s / n; s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
      return out;
    };
    p = blur(blur(p, 2), 1);
    // 2) 떨어진 작은 조각(배경 얼룩) 지우기: 가장 큰 사람 덩어리와, 그 15% 이상인 덩어리만 남김
    const lab = new Int32Array(w * h), sizes = [0], stack = [];
    for (let i = 0; i < w * h; i++) {
      if (lab[i] || p[i] < 0.5) continue;
      const id = sizes.length; let n = 0; lab[i] = id; stack.push(i);
      while (stack.length) {
        const j = stack.pop(); n++; const x = j % w, y = (j / w) | 0;
        for (const k of [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, y > 0 ? j - w : -1, y < h - 1 ? j + w : -1]) {
          if (k >= 0 && !lab[k] && p[k] >= 0.5) { lab[k] = id; stack.push(k); }
        }
      }
      sizes.push(n);
    }
    const maxN = Math.max(0, ...sizes.slice(1));
    const keep = sizes.map((n, id) => id > 0 && n >= maxN * 0.15);
    // 남긴 덩어리 주변의 부드러운 가장자리는 살리고, 지운 덩어리는 통째로 0
    const kept = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) kept[i] = lab[i] && keep[lab[i]] ? 1 : 0;
    const near = blur(blur(kept, 3), 2);          // 남긴 덩어리 근처만 살리기 (지운 얼룩의 흐린 테두리까지 없애기)
    for (let i = 0; i < w * h; i++) p[i] *= Math.min(1, near[i] * 4);
    for (let i = 0; i < w * h; i++) {
      const v = Math.min(1, Math.max(0, (p[i] - 0.3) / 0.4)), s = v * v * (3 - 2 * v);   // 부드러운 계단 없는 경계
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255; img.data[i * 4 + 3] = Math.round(s * 255);
    }
    sx.putImageData(img, 0, 0);
    const big = document.createElement('canvas'); big.width = photo.width; big.height = photo.height;
    const bx = big.getContext('2d'); bx.imageSmoothingQuality = 'high'; bx.drawImage(small, 0, 0, big.width, big.height);
    maskCache.set(photo, big); return big;
  }
  return { get state() { return seg.state; }, load: loadSegmenter, mask: personMask };
};
