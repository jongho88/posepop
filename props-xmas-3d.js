/* 포즈팝 — 크리스마스 3D 소품 (제미나이로 만든 그림, v2.61.0부터)
 * src 가 있는 소품은 SVG 대신 이 그림을 쓴다. w,h 는 그림의 가로세로 비율.
 */
(function () {
  const P = window.PosePopArt.PROPS;
  window.PosePopArt.PROPS_2D = Object.assign({}, P);   // 비교·되돌리기용
  const D = 'props3d/';
  Object.assign(P, {
    santaHat:   { w: 560, h: 507, src: D + 'santaHat.webp' },
    antlers:    { w: 560, h: 482, src: D + 'antlers.webp' },
    redNose:    { w: 559, h: 560, src: D + 'redNose.webp' },
    giftBox:    { w: 507, h: 560, src: D + 'giftBox.webp' },
    earmuffs:   { w: 560, h: 511, src: D + 'earmuffs.webp' },
    santaBeard: { w: 557, h: 560, src: D + 'santaBeard.webp' },
    elfHat:     { w: 560, h: 424, src: D + 'elfHat.webp' },
    hotCocoa:   { w: 560, h: 531, src: D + 'hotCocoa.webp' },
  });
})();
