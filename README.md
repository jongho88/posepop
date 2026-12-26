# 포즈팝 (PosePop)

소품이 보이는 상태에서 찍는 네컷 사진 앱. 컷마다 새 소품이 나오고, 사람이 소품에 맞춰 포즈를 잡습니다.

- 테마 5개: 크리스마스, 생일 파티, 동물 친구, 엽기 얼굴, 교회·가족 행사
- 자동 4컷 연속 촬영 (카운트다운 3/5/10초) + "김치!" 하고 크게 외치면 바로 찰칵
- 끝난 뒤 원하는 컷만 다시 찍기, 소품 위치·크기·회전 조정
- 세로 1×4 스트립으로 사진 앱 저장 / 공유
- 한국어·영어 자동 전환
- 다른 폰으로 촬영 화면 실시간 보기 (QR코드)
- 서버에 사진을 저장하지 않음

## 파일

| 파일 | 내용 |
|---|---|
| `index.html`, `style.css`, `app.js` | 촬영 앱 |
| `themes.js` | 테마와 소품 일러스트 (SVG) — 테마 추가는 여기서 |
| `viewer.html`, `viewer.js` | 다른 폰에서 보는 화면 |
| `retouch.js`, `retouch-ui.js` | 한 컷 얼굴 보정 (피부·화장·모양, 점 지우기) — 폰 안에서만 처리 |
| `lib/face/` | 얼굴 점 찾기 도구 (MediaPipe Face Mesh 0.4.1633559619, Apache License 2.0, 일부 수정) — 보정을 처음 열 때만 내려받음 |
| `config.js` | 중계 서버 주소 설정 |
| `qr.js` | QR코드 생성 (qrcode-terminal에 들어 있는 QRCode 코드, Apache License 2.0) |
| `sw.js`, `manifest.webmanifest`, `icons/` | 홈 화면 앱(PWA) 설정 |
| `worker/` | Cloudflare 중계 서버 |

## 주소

- 앱 주소: **https://posepop.pages.dev** (Cloudflare Pages, GitHub에 올리면 자동 배포)
- 새 버전 낼 때: `version.js`의 숫자 한 줄만 바꾼다. 새 파일(스크립트·그림)을 추가했다면 `sw.js`의 SHELL 목록에도 넣는다.
- 예전 주소 https://jongho88.github.io/posepop/ 도 열리지만, 카메라 권한 창에 GitHub 아이디가 보여서 새 주소를 씁니다.

## 1. GitHub Pages에 올리기 (예전 방식)

1. GitHub에서 새 저장소 `posepop`을 만듭니다 (Public).
2. `worker` 폴더를 뺀 나머지 파일을 모두 올립니다. (`worker`를 같이 올려도 문제는 없습니다.)
3. 저장소 **Settings → Pages → Branch: main / root → Save**를 누릅니다.
4. 1~2분 뒤 `https://jongho88.github.io/posepop/` 에서 열립니다.
5. 아이폰 사파리에서 열고 **공유 → 홈 화면에 추가**를 누릅니다.

카메라는 https 주소에서만 켜지기 때문에, 파일을 Mac에서 바로 열면 카메라가 동작하지 않습니다.

## 2. 다른 폰으로 보기 설정 (Cloudflare 중계 서버)

이 단계를 건너뛰어도 나머지 기능은 모두 동작합니다.

Mac 터미널에서:

```bash
cd posepop/worker
npx wrangler login      # 브라우저가 열리면 Cloudflare 계정으로 허용
npx wrangler deploy
```

마지막 줄에 `https://posepop-signal.<내아이디>.workers.dev` 같은 주소가 나옵니다. 이 주소를 `config.js`에 넣고 GitHub에 다시 올립니다.

```js
window.POSEPOP_CONFIG = {
  signalUrl: 'https://posepop-signal.<내아이디>.workers.dev',
};
```

무료 요금제에서 동작합니다 (Durable Objects SQLite 방식). 브라우저에서 그 주소를 열었을 때 `PosePop relay is running.`이 보이면 정상입니다.

**사용법:** 촬영 화면의 **📺 다른 폰으로 보기** → 다른 폰 카메라로 QR코드를 찍습니다. 두 폰이 같은 와이파이에 있어야 가장 잘 연결됩니다. 한쪽이 셀룰러 데이터면 연결이 안 될 수 있습니다 (2단계에서 TURN 서버로 해결 예정).

## 소리 감지

말을 알아듣는 방식이 아니라, **주변보다 큰 소리**가 나면 찍는 방식입니다. "김치", "cheese", 박수 모두 됩니다.

- 앱이 주변 소음을 계속 듣고 기준을 잡습니다. 그래서 조용한 방이든 시끄러운 행사장이든 같은 설정으로 쓸 수 있습니다.
- 기준보다 **민감 +8dB(말소리)**, **보통 +16dB(크게 말하기)**, **둔하게 +26dB(소리 지르기)** 커지면 찍힙니다. 6dB 커질 때마다 소리 크기가 약 2배입니다.
- 소품이 나오고 1.2초가 지난 뒤부터 감지하고, 0.1초 이상 이어지는 소리에만 반응합니다 (딸깍 소리 무시).
- 화면의 **소리 감지** 막대에서 빨간 선을 넘으면 찍힙니다. 설정을 바꾸면 선 위치가 움직입니다. **끄기**를 고르면 카운트다운으로만 찍습니다.

## 얼굴 따라가기

촬영 화면 설정의 **얼굴 따라가기**를 켜면(기본값), 카메라가 찾은 얼굴마다 모자·귀·안경 같은 소품이 붙어서 따라다닙니다. 두 명이 찍으면 소품도 두 개가 나옵니다 (최대 4명).

- Google MediaPipe Face Detector를 씁니다. 처음 켤 때 인식 프로그램을 인터넷에서 받아옵니다 (몇 MB).
- 사진은 폰 밖으로 나가지 않고 폰 안에서만 처리합니다.
- 얼굴을 못 찾거나 인식 프로그램을 못 받으면, 소품은 원래 정해진 자리에 나옵니다.
- 선물상자, 풍선, 말풍선처럼 얼굴과 상관없는 소품은 한 번만, 정해진 자리에 나옵니다.

## 테마 추가하기

`themes.js`의 `THEMES`에 하나를 더 넣으면 됩니다. 소품 위치는 컷 안의 비율(0~1)입니다.

```js
{ p: 'santaHat', x: 0.5, y: 0.2, w: 0.36, r: -6 }
//  소품 이름    가로 중심  세로 중심  너비(컷 대비)  회전(도)   flip: true = 좌우 반전
```

## 2단계로 미룬 것

- 다른 폰에서 셔터 누르기
- 셀룰러 연결 지원 (TURN)
- 얼굴을 따라가는 AR 소품
- 촬영 과정 영상 저장
- 실물 인쇄 주문
- 2×2 프레임

## 업데이트할 때

파일을 바꿔 올린 뒤 앱이 예전 모습이면, 앱을 완전히 닫았다가 다시 여세요. 인터넷이 연결되어 있으면 항상 새 파일을 먼저 받아옵니다.

## Walgreens 1시간 인화 설정

4×6 화면의 "Walgreens에서 1시간 인화" 버튼은 Walgreens Photo Prints API를 씁니다. API 키는 앱이 아니라 중계 서버(worker)에만 둡니다.

1. https://developer.walgreens.com 에 가입하고 Photo Prints API 키를 신청합니다 → **API Key**, **Affiliate ID**를 받습니다.
2. 키를 중계 서버 비밀값으로 넣고 다시 올립니다.
   ```
   cd worker
   npx wrangler secret put WAG_API_KEY
   npx wrangler secret put WAG_AFF_ID
   npx wrangler secret put WAG_PUBLISHER_ID   # 수익 공유 ID (있으면)
   npx wrangler deploy
   ```
   처음에는 연습(QA) 서버로 연결됩니다. Walgreens 승인 후 실제 서버로 바꾸려면 `wrangler.toml`에 `[vars] WAG_ENV = "prod"`를 넣고 다시 deploy 합니다.
3. `config.js`의 `walgreens: false` 를 `true`로 바꾸면 버튼이 나타납니다.

결제는 매장에서 찾을 때 합니다. 포즈팝은 카드 정보를 다루지 않습니다.

## 멀리서 같이 찍기 — Cloudflare TURN 중계 설정

셀룰러·회사 와이파이처럼 두 폰의 직접 연결이 막히는 곳에서도 연결되도록 Cloudflare TURN을 씁니다. 키는 중계 서버에만 둡니다.

1. Cloudflare 대시보드 → **Realtime**(예전 이름 Calls) → **TURN Server** → **Create** 로 TURN 키를 만듭니다 → **Turn Token ID**와 **API Token**을 받습니다.
2. ```
   cd worker
   npx wrangler secret put TURN_KEY_ID      # Turn Token ID
   npx wrangler secret put TURN_KEY_TOKEN   # API Token
   npx wrangler deploy
   ```
3. 브라우저에서 `https://<worker 주소>/turn` 을 열어 `iceServers`가 보이면 완료. 키가 없으면 앱은 직접 연결(STUN)만 씁니다.

요금: 매달 1,000GB까지 무료, 그 뒤 GB당 $0.05 (Cloudflare 데이터 기준). 직접 연결이 될 때는 TURN을 거치지 않습니다.

## 매주 TURN 사용량 폰 알림 (ntfy)

1. 폰에 **ntfy** 앱을 깔고, 남이 짐작하기 어려운 이름(예: `posepop-ab12cd34`)을 **구독(Subscribe)** 합니다.
2. Cloudflare 대시보드 → My Profile → API Tokens → Create Token → **Account Analytics: Read** 권한만 준 토큰을 만듭니다.
3. ```
   cd worker
   npx wrangler secret put NTFY_TOPIC      # 1의 이름
   npx wrangler secret put CF_API_TOKEN    # 2의 토큰
   npx wrangler secret put CF_ACCOUNT_ID   # 대시보드 오른쪽의 Account ID
   npx wrangler deploy
   ```
4. 시험: `https://<worker 주소>/report?t=<구독 이름>` 을 열면 바로 알림이 옵니다. 이후 매주 월요일 아침 자동.
