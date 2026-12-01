# invest-front

주식투자 정보 백엔드(`../invest`)의 조회 화면입니다. 수급지수는 높은데 RSI 기준으로 과매도인 종목과, 그 실증 성과를 보여줍니다.

## 실행
1. 백엔드 실행 (`../invest` 폴더) : `./mvnw spring-boot:run` → `http://localhost:8080`
2. 의존성 설치 (처음 한 번) : `npm install`
3. 개발 서버 : `npm run dev` → `http://localhost:5173`

`/api` 요청은 Vite 프록시가 백엔드(`localhost:8080`)로 넘깁니다. (`vite.config.ts`)

## 명령어
| 명령 | 내용 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | 타입 검사 + 빌드 (`dist/`) |
| `npm run lint` | 린트 (oxlint) |

## 화면
| 메뉴 | 경로 |
|---|---|
| 오늘의 추출 종목 | `/extract` |
| 과매도 누적 수급 | `/oversold` |
| 성과 집계 | `/performance` |
| 증시일정 | `/market-events` |

상세 계획은 `.claude/docs/SCREENS.md`, 작업 규칙은 `CLAUDE.md` 를 참고하세요.

※ 투자 권유가 아니라 조건 검색 결과입니다.
