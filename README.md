# friend-trip-starter

친구 둘이 같은 일정을 보고, 저녁 메뉴를 고르고, 마지막 날 경비까지 정산하는 모바일 여행 앱입니다. 이 템플릿을 복사해 두 사람만의 여행 앱을 만들고 Cloudflare Workers와 D1에 배포할 수 있어요.

**[내 GitHub에 템플릿 복사하기](https://github.com/ColdTbrew/friend-trip-starter/generate)** · [로컬 실행](#로컬에서-시작하기) · [여행 설정](#우리-여행으로-바꾸기) · [배포](#cloudflare-workers와-d1에-배포하기) · [문제 해결](#문제-해결)

| 여행 요약과 날씨 | 날짜별 일정과 티켓 | 1인당 경비 통계 |
| :---: | :---: | :---: |
| ![여행 기간, 두 사람의 준비 현황과 날씨](docs/images/summary.png) | ![항공편과 시내 이동을 시간순으로 보여 주는 일정](docs/images/schedule.png) | ![경비 여덟 분류의 비중과 평균 금액을 보여 주는 도넛 차트](docs/images/stats.png) |

> [!IMPORTANT]
> 기본 설정으로 배포하면 주소를 아는 누구나 데이터를 읽고 수정할 수 있습니다. GitHub 저장소를 비공개로 만들어도 배포한 앱의 접근 권한은 별도로 설정해야 합니다. 실제 여행에는 [Cloudflare Access](#친구만-접속하도록-설정하기)를 먼저 적용하세요. 웹 번들에 포함되는 설정에는 공개 가능한 닉네임과 장소만 넣고, 예약 번호나 신분증 사진은 저장하지 마세요.

## 로컬에서 시작하기

[Node.js 24](https://nodejs.org/)와 npm, [Git](https://git-scm.com/)을 준비하세요. 로컬에서는 Cloudflare 계정 없이 실행할 수 있습니다.

### 내 여행 앱을 만들 때

1. GitHub에 로그인한 뒤 [이 템플릿으로 새 저장소 만들기](https://github.com/ColdTbrew/friend-trip-starter/generate)를 여세요.
2. 저장소 이름을 정하세요. 개인 여행용이라면 **Private**을 권장합니다. **Create repository**를 누르세요.
3. 새 저장소에서 **Code → HTTPS** 주소를 복사하세요. 아래 예시의 주소와 폴더 이름을 본인 것으로 바꿔 실행하세요.

```sh
git clone https://github.com/YOUR-USERNAME/my-trip.git
cd my-trip
```

### 예시만 먼저 써 볼 때

아래 두 줄로 공개 저장소를 받아 보세요. 이미 내 저장소를 복사했다면 이 단계는 건너뛰세요.

```sh
git clone https://github.com/ColdTbrew/friend-trip-starter.git
cd friend-trip-starter
```

### 설치하고 앱 열기

실제 여행을 바로 시작한다면 **처음 앱을 열기 전에** [여행 설정과 예시 데이터](#우리-여행으로-바꾸기)를 먼저 바꾸세요. 첫 조회 때만 빈 D1에 초기 데이터를 넣습니다.

```sh
npm ci
npm run db:init:local
npm run dev
```

터미널에 나온 주소(기본 [localhost:3000](http://localhost:3000))를 여세요. 로컬에서는 `wrangler.jsonc`의 데이터베이스 ID를 그대로 두어도 됩니다. 서버를 종료하려면 터미널에서 Ctrl+C를 누르세요.

## 예시로 둘러보기

기본 예시는 민수와 지훈의 **오사카 3박 4일 여행**입니다. 2026년 5월 1일부터 4일까지의 일정이 들어 있어요. 항공편과 숙소, 식당 후보, 이동 시간과 가격은 기능을 살펴보기 위한 예시입니다.

1. **요약**에서 날짜 미리보기를 눌러 지금 일정과 다음 일정을 확인하세요. 항공편, 체크인·체크아웃, 날씨, 공항 교통편도 모아 볼 수 있습니다.
2. **일정**에서 목록과 주간표를 전환하고 일정을 추가하거나 고쳐 보세요. 일정별로 티켓 사진을 붙일 수 있고, ‘캘린더 받기’로 ICS 파일을 내보낼 수 있습니다.
3. **지도**에서 숙소와 방문지, 맛집을 확인하세요. 출발 전에 와이파이에서 ‘오프라인용 지도 받기’를 누르면 중심부와 공항 이동 경로의 타일을 기기에 저장합니다.
4. **맛집**에서 각자 닉네임을 고르고 카드를 밀어 투표하세요. ‘결과 보기’에서 둘 다 고른 곳을 찾을 수 있습니다. 가게 이름이나 구글 지도 링크로 후보도 추가할 수 있어요.
5. **경비**에서 낸 사람과 부담할 사람을 따로 지정하세요. ‘반반’은 두 사람에게 절반씩 배분합니다. 정산 결과는 경비 탭에만 표시됩니다. 날짜가 있는 항목은 고정 날짜 헤더로 묶이고, ‘사용 영역별 통계’에는 1인당 평균과 도넛 차트가 나옵니다. 분류를 누르면 각자 부담액과 상세 내역이 펼쳐집니다.
6. **체크**에서 공용 할 일과 각자 챙길 짐을 나눠 관리하세요. **도구**는 요약 바로가기 또는 상단 언어 버튼에서 열 수 있습니다. 일본어 문장과 퀴즈, 택시 기사에게 보여 줄 숙소·공항 카드가 있습니다.

**혼자서 투표를 시험해 보세요.** 맛집 탭에서 민수를 선택하고 첫 번째 후보를 수락하세요. 지훈으로 바꿔 같은 후보를 수락한 뒤 ‘결과 보기’를 열면 두 사람이 함께 고른 후보가 보입니다. 기본 경비 13건의 합계는 914,730원이고 1인당 평균은 457,365원입니다.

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

**경비를 0원부터 시작하려면** 첫 실행 전에 `seed.json`에서 `expenses` 안의 `items`를 빈 배열 `[]`로 바꾸세요. 일정과 장소는 그대로 사용할 수 있습니다. 이미 앱을 열었다면 [문제 해결](#문제-해결)을 참고하세요.

## Cloudflare Workers와 D1에 배포하기

### 1. 로그인하고 데이터베이스 만들기

```sh
npx wrangler login
npx wrangler d1 create friend-trip-starter --update-config=false
```

[wrangler.jsonc](wrangler.jsonc)의 기존 `d1_databases` 항목에서 `REPLACE_WITH_YOUR_D1_DATABASE_ID`를 생성 결과의 ID로 바꾸세요. 다른 이름으로 만들었다면 `database_name`도 맞추세요. 앱이 사용하는 바인딩 이름은 `DB`입니다. 같은 계정에 여러 여행 앱을 배포한다면 최상위 `name`도 앱마다 다르게 지정하세요. 실제 ID가 공개 저장소에 커밋되지 않도록 주의하세요.

### 2. 원격 테이블 만들기와 빌드

```sh
npm run db:init:remote
npm run build
```

[마이그레이션](migrations/) 두 개가 현재 데이터(`sections`), 섹션별 최근 200개 변경 이력(`history`), 티켓 이미지(`tickets`)를 준비합니다. 로컬에서 수정한 데이터는 원격으로 복사되지 않습니다.

### 3. 배포 방식 고르기

**친구끼리 사용할 때는** [친구만 접속하도록 설정하기](#친구만-접속하도록-설정하기)로 이동하세요. **누구나 편집할 수 있는 공개 예시**를 배포할 때만 아래 명령을 실행하세요.

```sh
npx wrangler deploy
```

## 친구만 접속하도록 설정하기

1. Cloudflare Zero Trust의 Access에서 자체 호스팅 애플리케이션을 만드세요. 사용할 호스트 전체를 대상으로 지정하고, 허용 정책에 두 사람의 이메일만 추가하세요. 사용하지 않는 별도 공개 주소와 미리보기 주소도 차단하거나 비활성화하세요.
2. 팀 도메인과 애플리케이션의 Audience(AUD) 값을 확인하세요. [.env.example](.env.example)을 `.env.access`로 복사한 뒤 아래 세 줄의 주석을 풀고 실제 값으로 바꾸세요. 이 파일은 Git에서 제외됩니다.
   - `ACCESS_TEAM_DOMAIN`에는 https로 시작하는 팀 도메인을 입력합니다.
   - `ACCESS_AUD`에는 애플리케이션의 AUD를 입력합니다.
   - `ALLOWED_EMAILS`에는 허용할 이메일을 쉼표로 구분해 입력합니다.
3. 세 값을 Worker 비밀 값으로 함께 배포하세요. 로컬 파일은 자동으로 원격에 올라가지 않습니다.

```sh
npx wrangler deploy --secrets-file .env.access
```

4. 새 시크릿 창에서 배포 주소를 열고 로그인 화면이 나타나는지 확인하세요. 허용된 두 계정으로 각각 접속해 체크리스트를 하나 변경하고 상대방 기기에도 반영되는지 확인하세요. 앱 안에서 선택한 닉네임은 투표와 짐 목록에 사용합니다.

[Worker 진입점](worker/index.js)은 **세 값이 모두 있을 때만** [Access 검증](worker/access.js)을 수행합니다. 하나라도 비어 있으면 앱 자체 검증이 꺼집니다. 로컬에서 로그인 없이 개발할 때는 세 값을 설정하지 마세요. 로컬 검증에는 `.dev.vars`를 사용합니다.

자세한 내용은 Cloudflare의 [TanStack Start 배포 안내](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/), [D1 마이그레이션](https://developers.cloudflare.com/d1/reference/migrations/), [Worker 비밀 값](https://developers.cloudflare.com/workers/configuration/secrets/), [Access 토큰 검증](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)을 참고하세요.

## 문제 해결

| 증상 | 확인할 내용 |
| --- | --- |
| `no such table: sections` 또는 `tickets` | 개발 서버를 멈추고 `npm run db:init:local`을 실행한 뒤 다시 켜세요. 배포한 앱이면 D1 연결을 확인하고 `npm run db:init:remote`를 실행하세요. |
| 설정을 고쳐도 옛날 일정이나 경비가 보여요 | 기존 기록을 보호하기 위해 초기 데이터가 자동으로 덮어써지지 않습니다. 로컬에서는 개발 서버를 끄고 `.wrangler/state` 폴더를 프로젝트 밖으로 **옮겨 백업**한 다음 초기화와 실행을 반복하세요. 새 브라우저 프로필로 확인하면 기존 캐시와 섞이지 않습니다. |
| 새 여행을 시작하고 싶어요 | 새 D1을 만들고 바인딩을 교체한 뒤 원격 초기화와 빌드, 배포를 반복하세요. 예전 여행 기록은 기존 D1에 남습니다. |
| 예시 여행이 ‘여행 완료’로 표시돼요 | 날짜 미리보기로 예시 일정을 확인하거나 `start`, `end`를 여행 날짜로 바꾸세요. |
| 친구가 로그인해도 앱이 열리지 않아요 | Access의 대상 호스트와 허용 정책, 팀 도메인, 해당 앱의 AUD, 이메일 목록을 확인하세요. 세 값은 한 번에 배포하세요. |

## 개발 참고

- TanStack Start, React, TypeScript, Vite로 화면과 서버 API를 구성했습니다. 스타일은 Tailwind CSS와 shadcn/ui를 사용합니다.
- Cloudflare Workers에서 실행하고 D1에 저장합니다. 지도에는 MapLibre GL과 OpenFreeMap을 사용합니다. 날씨는 Open-Meteo, 환율은 ExchangeRate-API에서 가져옵니다. 마지막 날이 일주일 이상 지난 여행은 과거 날씨를 보여 줍니다. 예보 범위 밖이거나 연결이 끊기면 날씨가 표시되지 않을 수 있습니다.
- `npm test`로 캘린더, 정산, 통계, 투표와 Access 기본 동작을 검사합니다. `npm run typecheck`로 타입을 검사하세요.
- `npm run build` 후 `npm run pack`을 실행하면 Wrangler가 배포 파일을 로컬에서 검증합니다. 원격에 업로드하지 않습니다.

버그나 개선 의견은 [GitHub Issues](https://github.com/ColdTbrew/friend-trip-starter/issues)에 남겨 주세요. 예시 데이터로 재현한 순서와 사용한 기기·브라우저를 알려 주시면 도움이 됩니다. 화면을 공유하기 전에는 개인 일정, 티켓과 계정 정보가 보이지 않는지 확인해 주세요.

## 라이선스

[MIT](LICENSE) · Copyright (c) 2026 ColdTbrew
