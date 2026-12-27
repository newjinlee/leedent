# 이종석치과의원 홈페이지

남양주 진접 이종석치과의원(치과보철과 전문의) 홍보 사이트.

## 시작하기

```bash
npm install
npm run dev        # http://localhost:3000
```

- 테마 미리보기: http://localhost:3000/?preview=1 (원장님 확인용, 일반 방문자에게는 안 보여요)
- 검사: `npm run lint`, `npm run typecheck`, `npm run build`

## 스택

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4

## 폴더 구조

```
src/
├─ app/
│  ├─ layout.tsx          공통 레이아웃 (Header, Footer, FloatingCTA, NoticePopup, ThemePreview)
│  ├─ globals.css         테마 4종 CSS 변수 + 타입 스케일 토큰
│  ├─ fonts.ts            Pretendard (자체 호스팅)
│  ├─ page.tsx            메인 (임시: 히어로 + 진료시간)
│  ├─ about/doctor        원장 소개
│  ├─ about/gallery       둘러보기 · 장비
│  ├─ treatments          진료과목 목록 + [slug] 6개
│  ├─ guide               진료 안내
│  └─ location            오시는 길
├─ components/
│  ├─ layout/             Header, MobileMenu, Footer, FloatingCTA, NoticePopup, ThemePreview, SkipLink, Logo
│  └─ common/             Container, Icon, PageHeader, ComingSoon
└─ data/
   ├─ clinic.ts           병원 정보 (전화·주소·진료시간·메뉴) ← 정보가 바뀌면 여기만 수정
   ├─ notices.ts          휴진 안내 팝업 내용
   └─ themes.ts           테마 후보, 기본 테마
research/                 수집 자료 (clinic-info.md, clinic.json, 사진)
```

## 디자인 규칙

- **색:** 컴포넌트는 `bg-brand`, `text-ink`, `text-brand-deep`처럼 토큰 이름만 써요. 실제 값은 `globals.css`의 `[data-theme]`에 있어요.
  - brand 배경 위 글씨는 반드시 `text-on-brand`를 써요.
  - 밝은 배경 위 작은 강조 글씨는 `text-brand-deep`을 써요. 실버 테마 3종 모두 대비 6.4:1 이상을 확인했어요.
- **글씨:** `text-hero`, `text-slogan`, `text-h2`, `text-h3`, `text-eyebrow`, `text-body`, `text-info`, `text-button`, `text-caption` 토큰을 써요. 굵기는 토큰에 포함돼 있어요.
  - 서체는 Pretendard 하나만 써요 (로비 사인월의 굵은 고딕). 은빛 그라데이션(`bg-metal`, `text-metal`)은 로고·번호·장식 선에만 써요.
- **반응형:** 모바일 → `md`(768px, 태블릿) → `lg`(1024px, PC)
  - GNB는 `lg`부터 보여요.
  - 하단 고정 바는 `lg` 미만에서만 보이고, 넓은 PC 버튼 묶음은 `2xl`부터 보여요.
- **접근성:**
  - 터치 영역은 최소 48px이에요.
  - 본문 바로가기 링크를 넣었어요.
  - 모바일 메뉴는 포커스 가두기와 Esc 닫기를 지원하고, 휴진 팝업은 네이티브 `<dialog>`를 써요.
  - 새 창 링크에는 "(새 창)" 안내가 있고, `prefers-reduced-motion`도 존중해요.

## 원장님이 테마를 고른 뒤

1. `src/data/themes.ts`의 `DEFAULT_THEME`을 고른 테마로 바꿔요.
2. `src/app/layout.tsx`에서 `<ThemePreview />` 줄을 지워요.

## 방문 분석

`.env.example`을 `.env.local`로 복사하고 `NEXT_PUBLIC_GA_ID`에 GA4 측정 ID를 넣으면 켜져요. 비워 두면 꺼져 있어요.

- 전화 버튼 클릭은 `click_call`, 길찾기는 `click_directions`, 네이버 링크는 `click_naver` 이벤트로 기록돼요.
- 유입 경로는 GA4의 트래픽 획득 보고서에서 볼 수 있어요.

## 운영 원칙

- **예약:** 전화로만 받아요. 네이버 예약은 운영하지 않아요.
- **비급여 가격:** 홈페이지에 공개하지 않아요.
- **건강보험 안내:** `src/data/insurance.ts`에 있어요. 무치악 임플란트 확대(2027-01 시행 예정)는 고시가 나오면 다시 확인해요.

## TODO

- [ ] 로고 SVG → `public/images/logo.svg`로 넣고 `components/layout/Logo.tsx`를 교체. 그 전까지는 텍스트 워드마크를 써요.
- [ ] 없는 사진은 `ImagePlaceholder`로 자리만 비워 둬요. 원장님 프로필, 대기실, 정리된 진료실 사진이 필요해요.
- [ ] 건물 외관 사진: 지금은 로드뷰 편집본을 임시로 써요 (`public/images/exterior-temp.jpg`). 직접 찍은 사진으로 교체가 필요해요.
- [ ] 기계식 주차장 무료 시간·차종 제한: 확인 전이라 "전화 문의"로 안내해요.
- [ ] 진료과목 소개 문구와 FAQ: 원장님 검수가 필요해요.

## 병원 관리 (/admin): 휴진 관리 · 문구 수정

원장님이 휴진을 등록하고 홈페이지 문구를 직접 고치는 화면이에요. 메뉴에는 없고 주소(`/admin`)로만 들어가요.

### 휴진 관리

- 휴진 등록은 **달력에서 날짜를 눌러** 골라요. 다시 누르면 취소. 목·일·공휴일(`src/data/holidays.ts`)은 원래 쉬는 날이라 회색으로 자동 표시되고, 공휴일이 있는 주의 목요일은 '진료'로 표시돼요.
- 고른 날 사이에 원래 쉬는 날만 끼어 있으면 한 건으로 이어 저장해요 (예: 토 + 월 → 토~월). 떨어져 있으면 여러 건으로 나눠 저장해요.
- 달력에서 이미 등록한 휴진(색칠된 날)을 누르면 아래 목록에서 그 휴진으로 이동해요.
- '날짜별로 바꾸기'로 그 날만 진료 ↔ 휴진을 바꿀 수 있어요 (예: 공휴일 있는 주지만 목요일은 쉬기). 팝업 없이 진료 상태·시간표·달력에만 반영돼요. 저장소: `content/site` 의 `schedule.overrides`.
- 아래 '정기 휴진 설정'에서 매주 쉬는 요일과 '공휴일 있는 주에는 정기 휴진 요일에도 진료' 여부를 바꿔요 (`schedule.holidayWeekOpen`).
- '방문자에게 보이는 팝업 미리보기'로 실제 팝업(그 달 달력 포함)을 저장 전에 볼 수 있어요.
- 등록한 휴진은 **팝업 공지**, **오늘 진료 상태**, **하단 바 안내**, **진료시간 아래 임시 휴진 목록**에 자동으로 반영돼요.
- 팝업 공지는 휴진마다 띄울지·기간(시작일~마지막 날)을 정해요. 기본은 휴진 2주 전(오늘보다 이르면 오늘)부터 휴진 마지막 날까지. 등록한 뒤에도 목록의 '팝업 기간'으로 바꿀 수 있어요. 예전에 등록한 휴진(팝업 기간 없음)은 기본 기간을 써요.
- 저장하면 바로 사이트 새로고침을 요청하고, 늦어도 1분 안에 반영돼요.
- 데이터: Firebase Firestore `closures` 컬렉션 / 로그인: Firebase Authentication (이메일·비밀번호)

### 문구 수정
- 고칠 수 있는 것: 진료시간·점심·휴진 요일, 첫 화면 제목·소개, 슬로건, 카카오톡 공유 미리보기, 원장 인사말·주요 이력·약력, 진료 원칙 3가지, 진료과목별 설명(짧은 설명·첫 문장·소개·이런 분께·치료 과정·알아두세요·자주 묻는 질문)
- 데이터: Firestore `content/site` 문서 하나의 `json` 필드 (전체를 JSON 문자열로)
- 기본값은 코드의 문구(`src/data/clinic.ts`, `src/data/treatments-content.ts`)예요. 저장된 값은 사이트가 읽을 때 칸마다 형식·글자 수를 다시 검사하고(`src/lib/site-content.ts` 의 `sanitizeContent`), 이상한 칸은 기본값으로 보여줘요.
- 진료시간 하나만 고치면 헤더 칩, 히어로 정보 띠, 푸터, 메뉴, 시간표, 진료 중 표시, 안내 문장이 전부 함께 바뀌어요 (`summarizeHours`).
- 저장 칸에 '최고·완벽·무통·할인·후기' 같은 표현이 들어가면 의료광고 주의 안내가 떠요 (저장은 막지 않아요).
- 코드의 기본 문구를 고쳐도, 원장님이 한 번 저장한 뒤에는 저장된 문구가 우선이에요.

### 사진 (둘러보기)
- 원장님이 휴대폰에서 바로 올리고, 설명·순서를 바꾸고, 지워요. **최대 10장** (관리자 화면에서 제한)
- 첫 화면 '둘러보기'는 앞의 5장(5장 미만이면 단순 격자), '둘러보기 · 장비' 페이지는 전부
- 저장: Firestore `photos` 컬렉션. Firebase Storage 는 카드 등록(Blaze)이 필요해서 쓰지 않아요.
  올릴 때 휴대폰에서 긴 변 1600px(+목록용 800px) WebP/JPEG 로 줄여 문서 하나(1MB)에 담아요.
- 사이트는 `/photos/[id]/[v]/[full|thumb]` 주소(`src/app/photos/.../route.ts`)로 그림을 받아요. 주소에 버전이 있어서 CDN 에 1년 캐시돼요.
- 올린 사진이 하나도 없으면 `clinic.spaces` 기본 사진 5장을 보여줘요.

### 처음 한 번 설정
1. Firebase 콘솔에서 프로젝트 생성 → 웹 앱 추가 → `firebaseConfig` 값 4개를 `.env.local` 에 넣기 (`.env.example` 참고)
2. Authentication → 로그인 방법 → 이메일/비밀번호 사용 설정 → 사용자 탭에서 원장님 계정 추가
3. Firestore Database 만들기 (위치: asia-northeast3 서울) → 규칙 탭에 `firestore.rules` 내용 붙여넣기 → 원장님 이메일로 바꾸고 게시
4. 배포 시 Netlify 환경변수에도 같은 4개 값 넣기
