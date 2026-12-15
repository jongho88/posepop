/* 포즈팝 메인 캐릭터 — 사진 없이 보여줄 때 나오는 주인공 (Gemini로 그린 3D, 배경은 투명)
 * 포피: 소품 테마 / 조이: 꾸밈 프레임 테마
 * 그림 800×600 (4:3). 얼굴(MediaPipe 상자 기준) 가운데 (50%, 50%), 너비 22% — 소품 위치의 기준 얼굴(REF_FACE)과 같다.
 */
(function () {
  window.PosePopArt = window.PosePopArt || {};
  window.PosePopArt.CHARS = { poppy: 'chars/poppy.webp', joy: 'chars/joy.webp' };
  window.PosePopArt.CHAR_FACE = { x: 0.5, y: 0.5, w: 0.22 };   // 그림 안 얼굴 자리 (비율)
})();
