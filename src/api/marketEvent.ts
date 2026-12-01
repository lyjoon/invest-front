// 증시일정(calendar) API : 백엔드 org.llgs.invest.calendar 패키지와 대응

import { getJson } from './client'

/** 이벤트 종류 (백엔드 MarketEventType) */
export type MarketEventType =
  | 'FOMC'
  | 'FOMC_MINUTES'
  | 'US_CPI'
  | 'US_NFP'
  | 'BOK_RATE'
  | 'KR_OPTION_EXPIRY'
  | 'KR_QUAD_WITCHING'
  | 'LONG_HOLIDAY'

/** 등록 방식 : MANUAL (수기 등록) / RULE (규칙 생성) */
export type MarketEventSource = 'MANUAL' | 'RULE'

/** 증시 이벤트 (백엔드 MarketEventDto) */
export interface MarketEventDto {
  id: number
  eventType: MarketEventType
  eventTypeName: string
  /** 국가 (US, KR) */
  country: string
  /** 이벤트 기준일 (현지 날짜, 연휴는 첫날) */
  eventDate: string
  /** 발표 일시 (한국시간, YYYY-MM-DDTHH:mm:ss, 없으면 null) */
  announceAt: string | null
  title: string
  source: MarketEventSource
  /** 국내 반영일 (이벤트가 국내 증시에 영향을 주는 거래일) */
  effectDate: string
  /** 매수 회피 기간 (거래일 수) */
  avoidDays: number
  /** 매수 회피 시작일 (국내 반영일 N 거래일 전) */
  avoidStartDate: string
}

/** 이벤트 조회 조건 (백엔드 MarketEventInquiryRequest) */
export interface MarketEventInquiryRequest {
  /** 시작일 (생략 시 오늘) */
  from?: string
  /** 종료일 (생략 시 시작일 3개월 뒤, 최대 2년) */
  to?: string
}

/** 매수 회피 조회 조건 (백엔드 BuyAvoidanceRequest) */
export interface BuyAvoidanceRequest {
  /** 기준일 (생략 시 오늘) */
  baseDate?: string
  /** 매수 회피 기간 (거래일 수, 0 ~ 20, 생략 시 이벤트 종류별 기본값) */
  avoidDays?: number
}

/** 매수 회피 여부 (백엔드 BuyAvoidanceDto) */
export interface BuyAvoidanceDto {
  baseDate: string
  /** 기준일이 매수 회피 기간에 걸리는지 */
  avoid: boolean
  /** 기준일이 걸린 이벤트 */
  events: MarketEventDto[]
  /** 다음 매수 가능일 (기준일 포함) */
  nextAvailableDate: string | null
}

/** 기간 내 이벤트 조회 (국내 반영일 오름차순) */
export function getMarketEvents(request: MarketEventInquiryRequest): Promise<MarketEventDto[]> {
  return getJson<MarketEventDto[]>('/market-events', { ...request })
}

/** 기준일 매수 회피 여부, 걸린 이벤트, 다음 매수 가능일 */
export function getBuyAvoidance(request: BuyAvoidanceRequest): Promise<BuyAvoidanceDto> {
  return getJson<BuyAvoidanceDto>('/market-events/buy-avoidance', { ...request })
}
