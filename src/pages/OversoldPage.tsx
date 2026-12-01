import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { getOversold } from '../api/stockPrice'
import type { StockPriceOversoldDto, StockPriceOversoldRequest } from '../api/stockPrice'
import { formatDecimal, formatEok, formatNumber, formatPercent, signClass, todayString } from '../utils/format'

/** RSI14 가 이 값 이하이면 ★ 과매도, 초과 ~ 조회 기준 이하이면 과매도 근접 */
const OVERSOLD_RSI = 30

const EOK = 100_000_000
const JO = 10_000 * EOK

/** 시가총액 구간 (위에서부터 차례로 판단, /daily-report 와 같은 기준) */
const BANDS = [
  { name: '대형', range: '10조 이상', min: 10 * JO },
  { name: '중형', range: '1조 ~ 10조', min: JO },
  { name: '중소형', range: '3천억 ~ 1조', min: 3000 * EOK },
  { name: '소형', range: '3천억 미만', min: 1 },
]

interface Band {
  name: string
  range: string
  rows: StockPriceOversoldDto[]
}

/** 시가총액 구간으로 나누고, 구간 안에서는 시가총액 대비 수급비율 높은 순으로 정렬한다. (시가총액 0 은 제외) */
function groupByBand(rows: StockPriceOversoldDto[]): Band[] {
  return BANDS.map((band, index) => {
    const upper = BANDS[index - 1]
    return {
      name: band.name,
      range: band.range,
      rows: rows
        .filter((r) => r.marketCap >= band.min && (!upper || r.marketCap < upper.min))
        .sort((a, b) => b.marketCapRatio - a.marketCapRatio),
    }
  })
}

/** 과매도 누적 수급 : 과매도(근접) 종목의 기간 누적 수급을 시가총액 구간별로 보여준다. */
export default function OversoldPage() {
  const [form, setForm] = useState({ baseDate: todayString(), startDate: '', maxRsi: '35', topN: '10' })
  const [request, setRequest] = useState<StockPriceOversoldRequest>({
    baseDate: form.baseDate,
    maxRsi: 35,
    positiveOnly: true,
  })
  // 구간별 표시 개수는 화면에서만 쓰는 값이므로 API 를 다시 부르지 않는다.
  const [topN, setTopN] = useState(10)

  const { data, isPending, isError, error, isFetching } = useQuery({
    queryKey: ['oversold', request],
    queryFn: () => getOversold(request),
  })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (form.startDate && form.baseDate && form.startDate > form.baseDate) {
      alert('누적 시작일자가 기준일자보다 뒤입니다.')
      return
    }
    setRequest({
      baseDate: form.baseDate || undefined,
      startDate: form.startDate || undefined,
      maxRsi: form.maxRsi.trim() === '' ? undefined : Number(form.maxRsi),
      positiveOnly: true,
    })
    setTopN(Number(form.topN) || 0)
  }

  const first = data?.[0]
  const oversoldCount = data?.filter((r) => r.rsi14 <= OVERSOLD_RSI).length ?? 0
  const noCapRows = data?.filter((r) => !r.marketCap) ?? []

  return (
    <section>
      <h2>과매도 누적 수급</h2>
      <p className="description">
        RSI14 가 기준 이하이고 기간 누적 수급금액이 양수(매수 우위)인 종목을 시가총액 구간별로 나눠, 시가총액 대비
        수급비율 높은 순으로 보여줍니다.
      </p>

      <form className="search-form" onSubmit={handleSubmit}>
        <label>
          기준일자
          <input type="date" value={form.baseDate} onChange={(e) => setForm({ ...form, baseDate: e.target.value })} />
        </label>
        <label>
          누적 시작일자 (비우면 그달 1일)
          <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
        </label>
        <label>
          최대 RSI14
          <input type="number" step="1" value={form.maxRsi} onChange={(e) => setForm({ ...form, maxRsi: e.target.value })} />
        </label>
        <label>
          구간별 개수 (0 = 전체)
          <input type="number" min={0} value={form.topN} onChange={(e) => setForm({ ...form, topN: e.target.value })} />
        </label>
        <button type="submit" disabled={isFetching}>{isFetching ? '조회 중…' : '조회'}</button>
      </form>

      {isPending && <p>불러오는 중…</p>}
      {isError && <p className="error">{error.message}</p>}

      {data && data.length === 0 && <p>조건에 맞는 종목이 없습니다. (기준일자에 수집된 데이터가 있는지 확인하세요)</p>}

      {data && first && (
        <>
          <p className="summary">
            기간 {first.startDate} ~ {first.baseDate} ({first.tradingDays} 거래일), <strong>{data.length}</strong>종목
            (★ 과매도 ≤ {OVERSOLD_RSI} : {oversoldCount}종목, 근접 : {data.length - oversoldCount}종목)
          </p>

          {groupByBand(data).map((band) => (
            <BandTable key={band.name} band={band} topN={topN} />
          ))}

          {noCapRows.length > 0 && (
            <p className="description">
              시가총액 정보 없음(0) {noCapRows.length}종목 제외 :{' '}
              {noCapRows.map((r) => `${r.stockName}(${r.stockCode})`).join(', ')}
            </p>
          )}
        </>
      )}
    </section>
  )
}

function BandTable({ band, topN }: { band: Band; topN: number }) {
  const shown = topN > 0 ? band.rows.slice(0, topN) : band.rows

  return (
    <div className="band">
      <h3>
        {band.name} <span className="code">({band.range})</span> — {band.rows.length}종목
        {shown.length < band.rows.length && <span className="code"> 중 상위 {shown.length}종목</span>}
      </h3>
      {band.rows.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>종목</th>
                <th>시장</th>
                <th className="num">종가</th>
                <th className="num">매수세 평균단가</th>
                <th className="num">괴리율</th>
                <th className="num">기간 등락률</th>
                <th className="num">RSI14</th>
                <th className="num">누적 수급(억)</th>
                <th className="num">거래대금 대비</th>
                <th className="num">시총 대비</th>
                <th className="num">시가총액(억)</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.stockCode}>
                  <td>
                    {r.stockName} <span className="code">{r.stockCode}</span>
                  </td>
                  <td>{r.marketName ?? '-'}</td>
                  <td className="num">{formatNumber(r.closePrice)}</td>
                  <td className="num">{formatNumber(r.buyAveragePrice)}</td>
                  <td className={`num ${signClass(r.buyAveragePriceGapRate)}`}>{formatPercent(r.buyAveragePriceGapRate)}</td>
                  <td className={`num ${signClass(r.priceChangeRate)}`}>{formatPercent(r.priceChangeRate)}</td>
                  <td className="num">
                    {r.rsi14 <= OVERSOLD_RSI && <span className="star">★ </span>}
                    {formatDecimal(r.rsi14)}
                  </td>
                  <td className="num">{formatEok(r.periodSupplyDemandIndex)}</td>
                  <td className="num">{formatPercent(r.supplyDemandRatio)}</td>
                  <td className="num">{r.marketCapRatio == null ? '-' : `${r.marketCapRatio.toFixed(3)}%`}</td>
                  <td className="num">{formatNumber(Math.round(r.marketCap / EOK))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
