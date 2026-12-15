/* 포즈팝 얼굴 찾기 — MediaPipe 얼굴 찾기 도구를 불러오고, 그림/영상에서 얼굴 상자를 돌려준다.
 * 실시간 소품 따라가기 · 뽀샤시(찍은 사진의 얼굴) · 캐릭터 얼굴 맞추기가 모두 이것을 쓴다.
 *
 *   const faces = PosePopFace({ onFail })
 *   faces.load()        // 처음 한 번 불러오기 (여러 번 불러도 됨). 실패하면 onFail()
 *   faces.state         // 'idle' | 'loading' | 'ready' | 'failed'
 *   await faces.ready() // 불러오기가 끝날 때까지 (최대 3초) 기다림
 *   faces.detect(src)   // → [{ x, y, w, h, eyes: [[x,y],[x,y]] | null }] (src 픽셀 기준) · 준비 안 됐으면 null
 *
 * 시험용: window.__posepopFakeFaceBoxes = [{ x, y, w, h }] 이면 진짜 도구 대신 이 상자를 돌려준다.
 */
window.PosePopFace = function (opts) {
  'use strict';
  opts = opts || {};
  const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';
  const LIBS = window.PosePopFace.LIBS;
  let det = null, state = 'idle', ts = 0, loading = null;
  const fake = () => window.__posepopFakeFaceBoxes;

  function load() {
    if (fake()) { state = 'ready'; return Promise.resolve(); }
    if (loading) return loading;
    state = 'loading';
    loading = (async () => {
      for (const base of LIBS) {
        try {
          const v = await import(base + '/vision_bundle.mjs');
          const files = await v.FilesetResolver.forVisionTasks(base + '/wasm');
          const o = (delegate) => ({ baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', minDetectionConfidence: 0.5 });
          try { det = await v.FaceDetector.createFromOptions(files, o('GPU')); }
          catch { det = await v.FaceDetector.createFromOptions(files, o('CPU')); }
          state = 'ready';
          return;
        } catch (e) { console.warn('face tracking', base, e); }
      }
      state = 'failed';
      if (opts.onFail) opts.onFail();
    })();
    return loading;
  }
  async function ready(ms = 3000) {
    if (state === 'idle') load();
    const t0 = performance.now();
    while (state === 'loading' && performance.now() - t0 < ms) await new Promise((r) => setTimeout(r, 150));
    return state === 'ready';
  }
  // 영상(VIDEO) 방식은 시간표가 늘 앞으로만 가야 해서, 실시간 화면과 사진 찾기가 같이 써도 겹치지 않게
  const stamp = () => (ts = Math.max(performance.now(), ts + 1));
  function detect(src) {
    const f = fake(); if (f) return f.map((b) => ({ ...b, eyes: null }));
    if (state !== 'ready') return null;
    const W = src.videoWidth || src.width, H = src.videoHeight || src.height;
    let res; try { res = det.detectForVideo(src, stamp()); } catch { return null; }
    return ((res && res.detections) || []).filter((d) => d.boundingBox).map((d) => {
      const b = d.boundingBox, k = d.keypoints;
      return { x: b.originX, y: b.originY, w: b.width, h: b.height, eyes: k && k.length >= 2 ? [[k[0].x * W, k[0].y * H], [k[1].x * W, k[1].y * H]] : null };
    });
  }
  return { load, ready, detect, get state() { return state; } };
};
// MediaPipe 도구 주소 (얼굴 찾기와 배경 지우기(segment.js)가 같이 쓴다)
window.PosePopFace.LIBS = ['https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1', 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'];
