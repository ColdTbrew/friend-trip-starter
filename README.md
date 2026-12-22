# friend-trip-starter

친구 둘이 같은 일정을 보고, 저녁 메뉴를 고르고, 마지막 날 경비까지 정산하는 모바일 여행 앱입니다. 기본 예시는 민수와 지훈의 **오사카 3박 4일 여행**입니다. 2026년 5월 1일부터 4일까지의 일정이 들어 있어요. 항공편과 숙소, 식당 후보, 이동 시간과 가격은 기능을 살펴보기 위한 예시입니다.

> **배포 전 확인해 주세요.** 기본 설정에서는 주소를 아는 누구나 데이터를 읽고 수정할 수 있습니다. 실제 여행에 사용하기 전에 아래 Cloudflare Access 설정을 마치세요. 저장소와 웹 번들에 포함되는 설정에는 공개 가능한 닉네임과 장소만 넣으세요. 예약 정보나 신분증 사진은 넣지 마세요.

## 먼저 둘러보기

Node.js 24 LTS와 npm이 있으면 Cloudflare 계정 없이 로컬에서 시작할 수 있습니다. 프로젝트 폴더에서 순서대로 실행하세요.

```sh
npm install
npm run db:init:local
npm run dev
```

터미널에 나온 주소(기본 [localhost:3000](http://localhost:3000))를 여세요. 로컬에서는 `wrangler.jsonc`의 데이터베이스 ID를 그대로 두어도 됩니다. 첫 조회 때 D1에 없는 섹션만 샘플로 채웁니다.

1. **요약**에서 날짜 미리보기를 눌러 지금 일정과 다음 일정을 확인하세요. 항공편, 체크인·체크아웃, 날씨, 공항 교통편도 모아 볼 수 있습니다.
2. **일정**에서 목록과 주간표를 전환하고 일정을 추가하거나 고쳐 보세요. 일정별로 티켓 사진을 붙일 수 있고, ‘캘린더 받기’로 ICS 파일을 내보낼 수 있습니다.
3. **지도**에서 숙소와 방문지, 맛집을 확인하세요. 출발 전에 와이파이에서 ‘오프라인용 지도 받기’를 누르면 중심부와 공항 이동 경로의 타일을 기기에 저장합니다.
4. **맛집**에서 각자 닉네임을 고르고 카드를 밀어 투표하세요. ‘결과 보기’에서 둘 다 고른 곳을 찾을 수 있습니다. 가게 이름이나 구글 지도 링크로 후보도 추가할 수 있어요.
5. **경비**에서 낸 사람과 부담할 사람을 따로 지정하세요. ‘반반’은 두 사람에게 절반씩 배분합니다. 정산 결과는 경비 탭에만 표시됩니다. 날짜가 있는 항목은 고정 날짜 헤더로 묶이고, ‘사용 영역별 통계’에는 1인당 평균과 도넛 차트가 나옵니다. 분류를 누르면 각자 부담액과 상세 내역이 펼쳐집니다.
6. **체크**에서 공용 할 일과 각자 챙길 짐을 나눠 관리하세요. **도구**는 요약 바로가기 또는 상단 언어 버튼에서 열 수 있습니다. 일본어 문장과 퀴즈, 택시 기사에게 보여 줄 숙소·공항 카드가 있습니다.

스마트폰 브라우저에서 홈 화면에 추가하면 PWA로 열립니다. 변경 사항은 온라인일 때 저장되고 다른 기기에서 약 20초 간격으로 동기화됩니다. 오프라인에서는 마지막으로 저장한 내용을 읽을 수 있습니다. 사진과 일정 사본은 기기에 남을 수 있으니 공용 기기에서는 사용 후 사이트 데이터를 지우세요.

## 우리 여행으로 바꾸기

### 1. 여행 설정

먼저 [src/lib/trip-config.ts](src/lib/trip-config.ts)의 `trip`을 수정하세요.

| 설정 | 바꿀 내용 |
| --- | --- |
| `title`, `subtitle`, `city` | 요약 제목, 소개 문구, 도시 이름 |
| `start`, `end` | 시작일과 마지막 날을 YYYY-MM-DD로 입력합니다. 날짜와 요일은 자동 계산됩니다. |
| `travelers` | 서로 다른 닉네임 두 개를 순서대로 입력합니다. `both`는 반반 정산용 예약어입니다. |
| `baseCurrency`, `foreignCurrency`, `defaultRate` | 기준 통화, 현지 통화, 현지 통화 100단위의 기준 통화 금액입니다. 기본값은 100 JPY = 900 KRW입니다. |
| `center`, `timezone`, `countryCode` | 지도와 날씨의 중심 좌표, 현지 시간대, 장소 검색 국가 코드 |
| `flights`, `airport`, `hotel` | 첫날 가는 편과 마지막 날 오는 편, 공항·숙소 좌표, 현지 주소와 이용 시간 |

한국 출발과 일본 여행에 맞춘 기본 예시입니다. 다른 나라로 바꾸면 현지 문구와 [일본어 학습 자료](src/lib/learn.ts)도 함께 검토하세요.

### 2. 일정과 예시 데이터

[src/data/seed.json](src/data/seed.json)에서 일정, 장소, 경비, 공용 체크리스트, 준비물과 문장 카드를 편집하세요. 항목마다 고유한 `id`를 사용하세요.

- `day`는 첫날부터 1, 2, 3 순서입니다. 여행 기간 밖의 예시 항목은 건너뜁니다. 항공 일정의 `flight`는 0이 가는 편, 1이 오는 편입니다. 숙소 일정의 `hotel`에는 `checkIn` 또는 `checkOut`을 씁니다.
- 경비의 `payer`와 `split`에서 0은 첫 번째 여행자, 1은 두 번째 여행자입니다. `split`에 `"both"`를 쓰면 반반입니다. `currency`를 생략하면 현지 통화, `"base"`를 쓰면 기준 통화입니다.
- 예를 들어 아래 항목은 둘째 날 첫 번째 여행자가 두 사람의 점심값을 낸 경우입니다.

```json
{ "id": "lunch-2", "day": 2, "item": "우동 점심", "amount": 1800, "payer": 0, "split": "both" }
```

앱에서 직접 입력할 때는 항목 앞에 `5/2 우동 점심`처럼 월/일을 적으세요. 날짜가 없으면 ‘여행 전’으로 묶입니다. 환율은 항목별 환율, 기본 환율, 실시간 환율 순으로 적용됩니다. 기본값을 비우면 실시간 환율을 사용합니다.

[맛집 후보](src/data/restaurants.json)와 [공항 교통편](src/data/transport.json)은 별도 파일입니다. 음식 가격과 교통 요금은 현지 통화 기준입니다. 일정을 바꿀 때 장소와 교통편도 함께 바꾸세요.

**이미 앱을 연 적이 있다면** 설정을 바꾸고 다시 빌드해도 기존 D1 기록은 그대로입니다. 닉네임, 통화, 날짜를 정한 뒤 새 여행에는 빈 D1을 연결하는 편이 간단합니다. 로컬 예시를 처음부터 다시 보려면 개발 서버를 종료하고 `.wrangler/state`를 프로젝트 밖으로 백업한 뒤 로컬 초기화와 개발 서버 실행을 반복하세요. 기존 브라우저의 사이트 데이터도 지워 주세요.

## Cloudflare Workers와 D1에 배포하기

### 1. 로그인하고 데이터베이스 만들기

```sh
npx wrangler login
npx wrangler d1 create friend-trip-starter
```

[wrangler.jsonc](wrangler.jsonc)의 기존 `d1_databases` 항목에서 `REPLACE_WITH_YOUR_D1_DATABASE_ID`를 생성 결과의 ID로 바꾸세요. 다른 이름으로 만들었다면 `database_name`도 맞추세요. 앱이 사용하는 바인딩 이름은 `DB`입니다. 직접 입력한 ID가 공개 저장소에 커밋되지 않도록 주의하세요.

### 2. 원격 테이블 만들기와 빌드

```sh
npm run db:init:remote
npm run build
```

[마이그레이션](migrations/) 두 개가 현재 데이터(`sections`), 섹션별 최근 200개 변경 이력(`history`), 티켓 이미지(`tickets`)를 준비합니다. 로컬에서 수정한 데이터는 원격으로 복사되지 않습니다.

### 3. 배포 방식 고르기

공개 예시만 배포할 때는 다음 명령을 실행하세요.

```sh
npx wrangler deploy
```

친구끼리만 쓸 때는 아래 설정으로 접근을 제한하세요. 배포 후 출력된 주소에서 일정을 확인하고 다른 기기에서 같은 내용을 볼 수 있는지 확인하면 됩니다.

## 선택 사항 · Cloudflare Access로 친구만 초대하기

1. Cloudflare Zero Trust의 Access에서 자체 호스팅 애플리케이션을 만드세요. 사용할 호스트 전체를 대상으로 지정하고, 허용 정책에 두 사람의 이메일만 추가하세요. 사용하지 않는 별도 공개 주소와 미리보기 주소도 차단하거나 비활성화하세요.
2. 팀 도메인과 애플리케이션의 Audience(AUD) 값을 확인하세요. [.env.example](.env.example)을 `.env.access`로 복사한 뒤 아래 세 줄의 주석을 풀고 실제 값으로 바꾸세요. 이 파일은 Git에서 제외됩니다.
   - `ACCESS_TEAM_DOMAIN`에는 https로 시작하는 팀 도메인을 입력합니다.
   - `ACCESS_AUD`에는 애플리케이션의 AUD를 입력합니다.
   - `ALLOWED_EMAILS`에는 허용할 이메일을 쉼표로 구분해 입력합니다.
3. 세 값을 Worker 비밀 값으로 함께 배포하세요. 로컬 파일은 자동으로 원격에 올라가지 않습니다.

```sh
npx wrangler deploy --secrets-file .env.access
```

4. 시크릿 창에서 로그인이 필요한지 확인하고 허용된 계정으로 접속해 보세요. 앱의 닉네임 선택은 투표와 짐 목록에 사용하며 로그인 기능은 없습니다.

[Worker 진입점](worker/index.js)은 **세 값이 모두 있을 때만** [Access 검증](worker/access.js)을 수행합니다. 하나라도 비어 있으면 앱 자체 검증이 꺼집니다. 로컬에서 로그인 없이 개발할 때는 세 값을 설정하지 마세요. 로컬 검증에는 `.dev.vars`를 사용합니다.

자세한 내용은 Cloudflare의 [TanStack Start 배포 안내](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/), [D1 마이그레이션](https://developers.cloudflare.com/d1/reference/migrations/), [Worker 비밀 값](https://developers.cloudflare.com/workers/configuration/secrets/), [Access 토큰 검증](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)을 참고하세요.

## 개발 참고

- TanStack Start, React, TypeScript, Vite로 화면과 서버 API를 구성했습니다. 스타일은 Tailwind CSS와 shadcn/ui를 사용합니다.
- Cloudflare Workers에서 실행하고 D1에 저장합니다. 지도에는 MapLibre GL과 OpenFreeMap을 사용합니다. 날씨는 Open-Meteo, 환율은 ExchangeRate-API에서 가져옵니다. 마지막 날이 일주일 이상 지난 여행은 과거 날씨를 보여 줍니다. 예보 범위 밖이거나 연결이 끊기면 날씨가 표시되지 않을 수 있습니다.
- `npm test`로 캘린더, 정산, 통계, 투표와 Access 기본 동작을 검사합니다. `npm run typecheck`로 타입을 검사하세요.
- `npm run build` 후 `npm run pack`을 실행하면 Wrangler가 배포 파일을 로컬에서 검증합니다. 원격에 업로드하지 않습니다.

## 라이선스

[MIT](LICENSE) · Copyright (c) 2026 ColdTbrew
