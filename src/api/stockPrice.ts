// 주식가격(price) API : 백엔드 org.llgs.invest.price 패키지와 대응

import { getJson } from './client'

/** 추출 조건 (백엔드 StockPriceExtractRequest). 비워 두면 백엔드 기본값을 쓴다. */
export interface StockPriceExtractRequest {
  /** 기준일자 (YYYY-MM-DD, 생략 시 오늘) */
  baseDate?: string
  /** 수급 집계 기간 (거래일 수, 1 ~ 120, 기본 20) */
  periodDays?: number
  /** 최소 기간 수급비율 (%, 기본 0) */
  minSupplyDemandRatio?: number
  /** 최대 RSI 14 (기본 30) */
  maxRsi?: number
}

/** 추출 결과 한 종목 (백엔드 StockPriceExtractDto) */
export interface StockPriceExtractDto {
  stockCode: string
  stockName: string
  /** 기준일자 */
  baseDate: string
  /** 집계 시작일자 */
  startDate: string
  closePrice: number
  /** 집계 시작일 전날 종가 (등락률 기준) */
  previousClosePrice: number
  /** 기간 등락률 (%) */
  priceChangeRate: number
  /** 기간 수급지수 합계 (원) */
  periodSupplyDemandIndex: number
  /** 기간 거래대금 합계 (원) */
  periodTradingAmount: number
  /** 기간 수급비율 (%) = 수급지수 합계 ÷ 거래대금 합계 */
  supplyDemandRatio: number
  rsi14: number
  slowK: number | null
  slowD: number | null
}

/** 추출 기준(수급 다이버전스 + RSI 과매도)에 맞는 종목 조회 */
export function getExtract(request: StockPriceExtractRequest): Promise<StockPriceExtractDto[]> {
  return getJson<StockPriceExtractDto[]>('/stock-prices/extract', { ...request })
}

/** 과매도 누적 수급 조회 조건 (백엔드 StockPriceOversoldRequest). 비워 두면 백엔드 기본값을 쓴다. */
export interface StockPriceOversoldRequest {
  /** 기준일자 (YYYY-MM-DD, 생략 시 오늘) */
  baseDate?: string
  /** 누적 시작일자 (YYYY-MM-DD, 생략 시 기준일자가 속한 달의 1일) */
  startDate?: string
  /** 최대 RSI 14 (기본 30) */
  maxRsi?: number
  /** 누적 수급금액이 양수(매수 우위)인 종목만 (기본 true) */
  positiveOnly?: boolean
}

/** 과매도 종목 한 건의 기간 누적 수급 (백엔드 StockPriceOversoldDto) */
export interface StockPriceOversoldDto {
  stockCode: string
  stockName: string
  /** 시장 (거래소, 코스닥) */
  marketName: string | null
  baseDate: string
  startDate: string
  /** 누적 거래일 수 */
  tradingDays: number
  closePrice: number
  /** 누적 시작일 종가 */
  startClosePrice: number
  /** 기간 등락률 (%) */
  priceChangeRate: number
  rsi14: number
  slowK: number | null
  slowD: number | null
  /** 누적 수급금액 (원) */
  periodSupplyDemandIndex: number
  /** 누적 거래대금 (원) */
  periodTradingAmount: number
  /** 거래대금 대비 수급비율 (%) */
  supplyDemandRatio: number
  /** 시가총액 (원, 종목정보 저장 시점 기준) */
  marketCap: number
  /** 시가총액 대비 수급비율 (%) */
  marketCapRatio: number
  /** 매수세 평균단가 (원) */
  buyAveragePrice: number | null
  /** 매수세 평균단가 대비 괴리율 (%, 음수면 현재가가 더 쌈) */
  buyAveragePriceGapRate: number | null
}

/** 추출 이력 기록 방식 : LIVE (그날 기록, 정식 실증) / BACKFILL (과거 일자 보충) */
export type StockPriceRecordType = 'LIVE' | 'BACKFILL'

/** 추출 신호 종류 : 추출 기준 / 과매도 누적 수급 / 비교 대상 (RSI 과매도만) */
export type StockPriceSignalType = 'EXTRACT' | 'OVERSOLD' | 'RSI_ONLY'

/** 성과 집계 조회 조건 (백엔드 StockPriceExtractHistoryPerformanceRequest) */
export interface StockPriceExtractHistoryPerformanceRequest {
  /** 시작 기준일자 (생략 시 종료일자 3개월 전) */
  startDate?: string
  /** 종료 기준일자 (생략 시 오늘) */
  endDate?: string
  /** 기록 방식 (생략 시 모두) */
  recordType?: StockPriceRecordType
  /** 종목당 첫 신호만 (같은 종목·신호 종류는 10 거래일 안 재신호 제외, 기본 false) */
  firstSignalOnly?: boolean
}

/** 신호 종류별 성과 (백엔드 StockPriceExtractHistoryPerformanceDto). 수익률·비율은 % 단위 */
export interface StockPriceExtractHistoryPerformanceDto {
  signalType: StockPriceSignalType
  description: string
  startDate: string
  endDate: string
  firstSignalOnly: boolean
  /** 신호 건수 */
  signalCount: number
  /** 신호가 나온 일수 (거래일) */
  signalDays: number
  count5d: number
  averageReturn5d: number | null
  winRate5d: number | null
  /** 비교 대상(RSI_ONLY) 대비 평균 수익률 차이 (%p, RSI_ONLY 는 null) */
  excessReturn5d: number | null
  count10d: number
  averageReturn10d: number | null
  winRate10d: number | null
  excessReturn10d: number | null
  count20d: number
  averageReturn20d: number | null
  winRate20d: number | null
  excessReturn20d: number | null
  /** 20 거래일 안 평균 최대 하락률 */
  averageMaxDrawdown20d: number | null
  /** 20 거래일 안 평균 최대 상승률 */
  averageMaxRise20d: number | null
  /** +10% 달성률 */
  targetHitRate: number | null
  /** 20 거래일 성과 계산을 마친 건수 */
  evaluatedCount: number
}

/** 추출 이력의 신호 종류별 성과 집계 */
export function getExtractHistoryPerformance(
  request: StockPriceExtractHistoryPerformanceRequest,
): Promise<StockPriceExtractHistoryPerformanceDto[]> {
  return getJson<StockPriceExtractHistoryPerformanceDto[]>('/stock-prices/extract-histories/performance', { ...request })
}

/** 과매도 종목의 기간 누적 수급 조회 */
export function getOversold(request: StockPriceOversoldRequest): Promise<StockPriceOversoldDto[]> {
  return getJson<StockPriceOversoldDto[]>('/stock-prices/oversold', { ...request })
}
