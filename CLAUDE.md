# 개요
 - 주식투자 정보 백엔드(`../invest`, Spring Boot)의 **조회 화면** 프로젝트입니다. (2026-12-01 생성)
 - 서비스 목적 : 수급지수는 높은데 RSI 기준으로 과매도인 종목을 찾고, 그 성과를 실증한다. (상세는 백엔드 문서)
 - 사용자 : 개인 1명, 개인 PC 에서 실행. 로그인 등 사용자 관리 기능은 두지 않는다.
 - Claude Code 활용을 공부하는 목적도 있으므로, 작업할 때 **무엇을 왜 하는지**(React·TypeScript 개념 포함)를 짧게 함께 설명한다.

# 명령어
 - **개발 서버** `npm run dev` → `http://localhost:5173` (백엔드 `http://localhost:8080` 이 켜져 있어야 데이터가 나옴)
 - **타입 검사 + 빌드** `npm run build` (`tsc -b && vite build`)
 - **린트** `npm run lint` (oxlint)
 - 코드를 바꾸면 최소한 `npx tsc -b` 와 `npm run lint` 를 통과시킨다.

# 기술스택
 - Vite + React 19 + TypeScript
 - React Router (`react-router`, 화면 이동), TanStack Query (`@tanstack/react-query`, API 응답 캐시·로딩·오류 상태)
 - 차트·UI 라이브러리는 아직 없다. 추가가 필요하면 먼저 제안한다.

# 백엔드 연동
 - Vite 개발 서버 프록시로 `/api` 요청을 `http://localhost:8080` 으로 넘긴다. (`vite.config.ts`)
   - 같은 주소로 요청하므로 백엔드에 CORS 설정이 없다. 프록시를 없애거나 배포 방식을 바꿀 때는 CORS 를 함께 검토한다.
 - 백엔드 context-path 는 `/api` 이다. API 경로는 `/api/stock-prices/extract` 처럼 쓴다.
 - 오류 응답은 Spring ProblemDetail(`{ title, status, detail, instance }`)이며, `detail` 에 한국어 메시지가 온다.
   (`src/api/client.ts` 의 `ApiError`)
 - 백엔드 서버 실행은 백엔드 폴더에서 `./mvnw spring-boot:run` (상세는 `../invest/CLAUDE.md`)

# 폴더 구조
 - `src/api/` : API 호출 함수와 요청·응답 타입. 백엔드 업무 영역별 파일 (`stockPrice.ts` ↔ `price`, `marketEvent.ts` ↔ `calendar`)
   - `client.ts` : 공통 GET 함수(`getJson`), 빈 값 파라미터는 빼서 백엔드 기본값을 쓰게 함
 - `src/pages/` : 화면 컴포넌트 (`{업무명}Page.tsx`). 메뉴·라우트는 `src/App.tsx` 의 `MENU_GROUPS`(사이드바 메뉴 트리) 와 `Routes` 에 함께 등록한다.
 - `src/utils/format.ts` : 숫자·날짜 표시 형식 (억 단위, %, %p, 상승 빨강 / 하락 파랑)
 - `src/index.css` : 전체 스타일 (CSS 변수, 다크 모드 지원)
   - 색 테마는 흑백 분할(`#333` 사이드바 + 흰 본문), 무채색 회색만 쓴다. 색은 뜻이 있을 때만 쓴다
     (상승 `--up` 빨강, 하락 `--down` 파랑, 안전·달성 `--safe` 초록, 주의 `--warn` 주황). 색 값은 직접 쓰지 않고 변수로 쓴다.
   - 글씨 크기는 본문 `medium`(브라우저 기본) 기준 `rem` 으로 쓴다. (px 고정 금지)
   - 표는 `<div className="table-wrap">` 으로 감싼다. (본문보다 넓으면 표 영역만 가로 스크롤)

# 코딩 규칙
 - 코드 스타일은 Vite 기본을 따른다 : 들여쓰기 2칸, 작은따옴표, 세미콜론 없음.
 - `src/api/` 의 타입 이름·필드는 **백엔드 DTO 와 같게** 맞춘다. (예: `StockPriceExtractDto` ↔ `price/dto/StockPriceExtractDto.java`)
   - 필드를 확인할 때는 백엔드 소스(`../invest/src/main/java/org/llgs/invest/{업무}/dto/`)를 읽는다. 추측해서 쓰지 않는다.
   - `BigDecimal` 은 `number`, `LocalDate` 는 `'YYYY-MM-DD'` 문자열, `LocalDateTime` 은 `'YYYY-MM-DDTHH:mm:ss'` 문자열(한국시간)이다.
 - 조회 조건은 "입력 중인 값(form)" 과 "조회에 쓰는 값(request)" 을 나누고, [조회] 를 눌렀을 때만 request 를 바꾼다.
   `queryKey` 에는 API 에 보내는 조회 조건만 넣는다. (화면에서만 쓰는 값은 넣지 않음)
 - 계산 기준이 백엔드 스킬·문서에 있으면 그대로 옮기고 출처를 주석으로 남긴다. (예: 시가총액 구간 ← `daily-report`)
 - "투자 권유가 아니다" 같은 면책·우려 문구는 화면·문서에 넣지 않는다. (사용자 본인만 쓰는 도구라 불필요)

# 작업 규칙
 - 어떤 요청이든 바로 구현하지 않고 "목적 / 정할 것 / 추천안" 을 짧게 정리해 확인받은 뒤 구현한다. (백엔드와 같은 규칙)
 - 화면은 **조회 중심**이다. 수집 실행, 삭제처럼 DB 에 쓰는 기능은 따로 확인받고 넣는다.
 - 필요한 백엔드 API 가 없으면 화면 세션에서 백엔드를 고치지 않는다. 필요한 API(경로, 조건, 응답 필드)를
   `.claude/docs/SCREENS.md` 의 "필요한 백엔드 API" 에 정리하고, 백엔드(`invest`) 세션에서 만들도록 안내한다.
 - 화면을 추가·변경하면 `.claude/docs/SCREENS.md` 를 함께 갱신한다.

# 문서
 * 화면 목록·사용 API·단계별 계획 : @.claude/docs/SCREENS.md
 * 업무 규칙은 복사하지 않고 백엔드 문서를 필요할 때 읽는다. (자동으로 불러오지 않음)
   | 내용 | 백엔드 문서 |
   |---|---|
   | 서비스 방향, 실증 기준(효과 판정 100건·2개월 등) | `../invest/.claude/docs/ROADMAP.md` |
   | 수급지수·RSI·스토캐스틱, 가격 업무용어 | `../invest/.claude/docs/PRICE.md` |
   | 추출 기준, 과매도 누적 수급 계산식 | `../invest/.claude/docs/price/EXTRACT.md` |
   | 추출 이력·성과 계산 | `../invest/.claude/docs/price/EXTRACT_HISTORY.md` |
   | 증시일정, 국내 반영일, 매수 회피 기간 | `../invest/.claude/docs/CALENDAR.md` |
   | 시스템 구성, 패키지 구조 | `../invest/.claude/docs/ARCHITECTURE.md` |
