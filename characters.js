/* 포즈팝 메인 캐릭터 — 사진 없이 보여줄 때 나오는 주인공 (Gemini로 그린 3D, 배경은 투명)
 * 포피: 소품 테마 / 조이: 꾸밈 프레임 테마
 * 그림 800×600 (4:3). 얼굴(MediaPipe 상자 기준) 가운데 (50%, 50%), 너비 22% — 소품 위치의 기준 얼굴(REF_FACE)과 같다.
 */
(function () {
  window.PosePopArt = window.PosePopArt || {};
  window.PosePopArt.CHARS = {
    poppy: 'chars/poppy.webp', 'poppy-wink': 'chars/poppy-wink.webp', 'poppy-wow': 'chars/poppy-wow.webp',
    'poppy-puff': 'chars/poppy-puff.webp', 'poppy-soft': 'chars/poppy-soft.webp', 'poppy-pout': 'chars/poppy-pout.webp',
    joy: 'chars/joy.webp', 'joy-wink': 'chars/joy-wink.webp', 'joy-wow': 'chars/joy-wow.webp', 'joy-puff': 'chars/joy-puff.webp',
    'joy-pout': 'chars/joy-pout.webp', 'joy-soft': 'chars/joy-soft.webp',
  };
  // 표정 순서 — 카드·컷마다 돌아가며 쓴다 (모두 같은 자리·같은 크기라 소품 위치는 그대로)
  window.PosePopArt.CHAR_SETS = {
    poppy: ['poppy', 'poppy-wink', 'poppy-wow', 'poppy-puff', 'poppy-soft', 'poppy-pout'],
    joy: ['joy', 'joy-wow', 'joy-wink', 'joy-puff', 'joy-soft', 'joy-pout'],
  };
  window.PosePopArt.CHAR_FACE = { x: 0.5, y: 0.5, w: 0.22 };   // 그림 안 얼굴 자리 (비율)
})();
