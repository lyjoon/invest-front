import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { getBuyAvoidance, getMarketEvents } from '../api/marketEvent'
import type { BuyAvoidanceRequest, MarketEventDto, MarketEventInquiryRequest } from '../api/marketEvent'
import { todayString } from '../utils/format'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

/** 2026-12-07 → 12-07 (월) */
function formatDay(date: string | null | undefined): string {
  if (!date) {
    return '-'
  }
  const weekday = WEEKDAYS[new Date(`${date}T00:00:00`).getDay()]
  return `${date.slice(5)} (${weekday})`
}

/** 2026-12-04T22:30:00 → 12-04 22:30 */
function formatDateTime(value: string | null): string {
  return value ? `${value.slice(5, 10)} ${value.slice(11, 16)}` : '-'
}

/** 기준일이 이벤트의 매수 회피 기간(회피 시작일 ~ 국내 반영일)에 들어가는지 (YYYY-MM-DD 는 문자열 비교로 충분) */
function isAvoiding(event: MarketEventDto, baseDate: string): boolean {
  return event.avoidStartDate <= baseDate && baseDate <= event.effectDate
}

/** 증시일정 : 기준일 매수 회피 여부와 기간 내 증시 이벤트 */
export default function MarketEventPage() {
  const [form, setForm] = useState({ baseDate: todayString(), avoidDays: '', from: '', to: '' })
  const [avoidRequest, setAvoidRequest] = useState<BuyAvoidanceRequest>({ baseDate: form.baseDate })
  const [eventRequest, setEventRequest] = useState<MarketEventInquiryRequest>({})

  // 두 API 를 따로 조회한다. 각자 로딩·오류 상태를 가지므로 한쪽이 실패해도 다른 쪽은 보인다.
  const avoidance = useQuery({
    queryKey: ['buy-avoidance', avoidRequest],
    queryFn: () => getBuyAvoidance(avoidRequest),
  })
  const events = useQuery({
    queryKey: ['market-events', eventRequest],
    queryFn: () => getMarketEvents(eventRequest),
  })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (form.from && form.to && form.from > form.to) {
      alert('조회 시작일이 종료일보다 뒤입니다.')
      return
    }
    setAvoidRequest({
      baseDate: form.baseDate || undefined,
      avoidDays: form.avoidDays.trim() === '' ? undefined : Number(form.avoidDays),
    })
    setEventRequest({ from: form.from || undefined, to: form.to || undefined })
  }

  const baseDate = avoidance.data?.baseDate ?? avoidRequest.baseDate ?? todayString()
  const fetching = avoidance.isFetching || events.isFetching

  return (
    <section>
      <h2>증시일정</h2>
      <p className="description">
        변동성이 커질 만한 증시 이벤트와, 이벤트 국내 반영일 N 거래일 전부터 반영일까지의 매수 회피 기간입니다.
      </p>

      <form className="search-form" onSubmit={handleSubmit}>
        <label>
          기준일
          <input type="date" value={form.baseDate} onChange={(e) => setForm({ ...form, baseDate: e.target.value })} />
        </label>
        <label>
          회피 기간 (비우면 종류별 기본값)
          <input type="number" min={0} max={20} value={form.avoidDays}
            onChange={(e) => setForm({ ...form, avoidDays: e.target.value })} />
        </label>
        <label>
          이벤트 조회 시작일 (비우면 오늘)
          <input type="date" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} />
        </label>
        <label>
          조회 종료일 (비우면 3개월 뒤)
          <input type="date" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} />
        </label>
        <button type="submit" disabled={fetching}>{fetching ? '조회 중…' : '조회'}</button>
      </form>

      <h3>매수 회피 여부</h3>
      {avoidance.isPending && <p>불러오는 중…</p>}
      {avoidance.isError && <p className="error">{avoidance.error.message}</p>}
      {avoidance.data && (
        <div className={avoidance.data.avoid ? 'avoid-card avoid' : 'avoid-card ok'}>
          <div className="avoid-status">
            {formatDay(avoidance.data.baseDate)} : {avoidance.data.avoid ? '매수 회피 기간' : '매수 가능'}
          </div>
          {avoidance.data.avoid && (
            <>
              <div>
                걸린 이벤트 :{' '}
                {avoidance.data.events
                  .map((e) => `${e.title} (반영일 ${formatDay(e.effectDate)}, ${e.avoidDays}거래일)`)
                  .join(', ')}
              </div>
              <div>
                다음 매수 가능일 : <strong>{formatDay(avoidance.data.nextAvailableDate)}</strong>
              </div>
            </>
          )}
        </div>
      )}

      <h3>증시 이벤트</h3>
      <p className="description">
        국내 반영일 순. 기준일이 매수 회피 기간에 걸린 이벤트는 강조해서 보여줍니다. 발표 일시는 한국시간입니다.
      </p>
      {events.isPending && <p>불러오는 중…</p>}
      {events.isError && <p className="error">{events.error.message}</p>}
      {events.data && events.data.length === 0 && <p>기간 안에 등록된 이벤트가 없습니다.</p>}
      {events.data && events.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>국내 반영일</th>
                <th>매수 회피 기간</th>
                <th>이벤트</th>
                <th>종류</th>
                <th>국가</th>
                <th>이벤트 기준일 (현지)</th>
                <th>발표 일시 (한국)</th>
                <th>등록 방식</th>
              </tr>
            </thead>
            <tbody>
              {events.data.map((e) => (
                <tr key={e.id} className={isAvoiding(e, baseDate) ? 'highlight' : ''}>
                  <td>
                    <strong>{formatDay(e.effectDate)}</strong>
                  </td>
                  <td>
                    {formatDay(e.avoidStartDate)} ~ <span className="code">({e.avoidDays}거래일)</span>
                  </td>
                  <td>{e.title}</td>
                  <td>
                    <span className="event-type">{e.eventTypeName}</span>
                  </td>
                  <td>{e.country}</td>
                  <td>{formatDay(e.eventDate)}</td>
                  <td>{formatDateTime(e.announceAt)}</td>
                  <td className="code">{e.source === 'MANUAL' ? '수기' : '규칙'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
