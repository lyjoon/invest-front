# 화면 목록 및 계획
* 작성일 : 2026-12-01 (1차 화면 4개 완료)
* 화면을 추가·변경하면 이 문서를 함께 갱신한다.

# 1차 : 조회 화면 (완료, 2026-12-01)
| 메뉴 | 경로 | 파일 | 사용 API | 비고 |
|---|---|---|---|---|
| 오늘의 추출 종목 | `/extract` | `ExtractPage.tsx` | `GET /api/stock-prices/extract` | 수급 다이버전스 + RSI 과매도. 기본 20 거래일, 수급비율 > 0%, RSI ≤ 30 |
| 과매도 누적 수급 | `/oversold` | `OversoldPage.tsx` | `GET /api/stock-prices/oversold` | 시가총액 구간별, 구간 안은 시총 대비 수급비율 순. 기본 RSI ≤ 35, `positiveOnly=true` |
| 성과 집계 | `/performance` | `PerformancePage.tsx` | `GET /api/stock-prices/extract-histories/performance` | 수익률, 위험, 판정 기준 진행 막대 |
| 증시일정 | `/market-events` | `MarketEventPage.tsx` | `GET /api/market-events`, `GET /api/market-events/buy-avoidance` | 매수 회피 카드 + 이벤트 표 (회피 기간에 걸린 행 강조) |

* `/` 는 `/extract` 로 이동한다.

## 화면 계산 기준 (백엔드 스킬·문서에서 옮긴 것)
* 과매도 누적 수급 : 백엔드 `/daily-report` 스킬(`../invest/.claude/skills/daily-report/report.js`)과 같은 기준
    * 시가총액 구간 : 대형 10조 이상 / 중형 1조 ~ 10조 / 중소형 3천억 ~ 1조 / 소형 3천억 미만. 시가총액 0 은 제외
    * ★ 과매도 : RSI14 ≤ 30 (조회 기준 이하 ~ 30 초과는 과매도 근접)
* 성과 집계 : 백엔드 `/performance` 스킬(`../invest/.claude/skills/performance/performance.js`)과 같은 기준
    * 효과 판정 : 20일 성과 100건 이상 + 신호 기간 2개월 이상 (신호일 수 ÷ 21 거래일). `RSI_ONLY` 는 판정 대상 아님
    * 스킬은 집계 전에 성과 채우기(`POST .../evaluate`)를 하지만, 화면은 조회만 하므로 호출하지 않는다.
      (백엔드 `/daily` 가 매일 성과를 채움)

# 2차 후보 : 상세 조회
| 화면 | 내용 | 필요한 것 |
|---|---|---|
| 종목 상세 | 일봉 + 수급지수 + RSI·스토캐스틱 차트 | 백엔드 DB 조회 API, 차트 라이브러리 |
| 추출 이력 목록 | 날짜별로 기록된 신호 종목과 성과 | 백엔드 추출 이력 목록 API |
| 대시보드 (제안) | 첫 화면에 매수 회피 여부 + 오늘의 추출 종목을 함께 표시 | 지금 API 로 가능 |

# 3차 후보 : 쓰기 기능 (확인받고 진행)
* 수집 실행 버튼 (백엔드 `/daily` 에 해당 : 종목업데이트 → 수급가격수집 → 추출 이력 기록)
* 반등 실증 종목 관리 (지금은 백엔드 세션의 Claude 메모리에만 있음. 테이블·API 필요)

# 필요한 백엔드 API
* 화면 세션에서는 백엔드를 고치지 않는다. 아래에 정리해 두고 백엔드(`invest`) 세션에서 만든다.

| API (안) | 용도 | 상태 | 메모 |
|---|---|---|---|
| 종목 일봉 조회 (DB 만 읽음) | 종목 상세 차트 | 미착수 | 지금 `POST /api/stock-prices` 는 키움을 호출해 다시 계산하므로 화면 조회에 쓰지 않는다 |
| 추출 이력 목록 조회 | 추출 이력 목록 | 미착수 | 지금은 성과 집계 API 만 있음 |
