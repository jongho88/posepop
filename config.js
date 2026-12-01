/* 포즈팝 설정
 * signalUrl: Cloudflare에 올린 중계 서버 주소 (README의 "다른 폰으로 보기 설정" 참고)
 * 예) 'https://posepop-signal.내아이디.workers.dev'
 * 비워두면 '다른 폰으로 보기'만 꺼지고 나머지는 그대로 동작합니다.
 */
window.POSEPOP_CONFIG = {
  signalUrl: 'https://posepop-signal.jongho88.workers.dev',
  // Walgreens 1시간 인화: 중계 서버에 Walgreens API 키를 넣은 뒤 true 로 바꾸면 4×6 화면에 버튼이 나타납니다.
  walgreens: false,
};
