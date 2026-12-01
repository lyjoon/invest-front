import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { getExtract } from '../api/stockPrice'
import type { StockPriceExtractRequest } from '../api/stockPrice'
import { formatDecimal, formatEok, formatNumber, formatPercent, signClass, todayString } from '../utils/format'

/** 오늘의 추출 종목 : 수급 다이버전스(기간 등락률 < 0, 수급비율 > 기준) + RSI 과매도 */
export default function ExtractPage() {
  // 입력 중인 값(form)과 조회에 쓰는 값(request)을 나눈다. [조회] 를 눌러야 request 가 바뀌고 API 를 다시 부른다.
  const [form, setForm] = useState({ baseDate: todayString(), periodDays: '20', minSupplyDemandRatio: '0', maxRsi: '30' })
  const [request, setRequest] = useState<StockPriceExtractRequest>({ baseDate: form.baseDate })

  // queryKey 가 바뀌면 TanStack Query 가 자동으로 다시 조회하고, 같은 조건은 캐시된 결과를 바로 보여준다.
  const { data, isPending, isError, error, isFetching } = useQuery({
    queryKey: ['extract', request],
    queryFn: () => getExtract(request),
  })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setRequest({
      baseDate: form.baseDate || undefined,
      periodDays: toNumber(form.periodDays),
      minSupplyDemandRatio: toNumber(form.minSupplyDemandRatio),
      maxRsi: toNumber(form.maxRsi),
    })
  }

  const first = data?.[0]

  return (
    <section>
      <h2>오늘의 추출 종목</h2>
      <p className="description">
        기간 등락률은 떨어졌는데(&lt; 0) 수급비율은 양수이고, RSI14 가 과매도인 종목입니다. 수급비율 높은 순.
      </p>

      <form className="search-form" onSubmit={handleSubmit}>
        <label>
          기준일자
          <input type="date" value={form.baseDate} onChange={(e) => setForm({ ...form, baseDate: e.target.value })} />
        </label>
        <label>
          기간(거래일)
          <input type="number" min={1} max={120} value={form.periodDays}
            onChange={(e) => setForm({ ...form, periodDays: e.target.value })} />
        </label>
        <label>
          최소 수급비율(%)
          <input type="number" step="0.1" value={form.minSupplyDemandRatio}
            onChange={(e) => setForm({ ...form, minSupplyDemandRatio: e.target.value })} />
        </label>
        <label>
          최대 RSI14
          <input type="number" step="1" value={form.maxRsi} onChange={(e) => setForm({ ...form, maxRsi: e.target.value })} />
        </label>
        <button type="submit" disabled={isFetching}>{isFetching ? '조회 중…' : '조회'}</button>
      </form>

      {isPending && <p>불러오는 중…</p>}
      {isError && <p className="error">{error.message}</p>}

      {data && (
        <>
          <p className="summary">
            {first ? `기간 ${first.startDate} ~ ${first.baseDate}, ` : ''}
            <strong>{data.length}</strong>종목
          </p>
          {data.length === 0 ? (
            <p>조건에 맞는 종목이 없습니다. (기준일자에 수집된 데이터가 있는지 확인하세요)</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>종목</th>
                    <th className="num">종가</th>
                    <th className="num">기간 등락률</th>
                    <th className="num">RSI14</th>
                    <th className="num">SLOW %K / %D</th>
                    <th className="num">기간 수급(억)</th>
                    <th className="num">기간 거래대금(억)</th>
                    <th className="num">수급비율</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item, index) => (
                    <tr key={item.stockCode}>
                      <td>{index + 1}</td>
                      <td>
                        {item.stockName} <span className="code">{item.stockCode}</span>
                      </td>
                      <td className="num">{formatNumber(item.closePrice)}</td>
                      <td className={`num ${signClass(item.priceChangeRate)}`}>{formatPercent(item.priceChangeRate)}</td>
                      <td className="num">{formatDecimal(item.rsi14)}</td>
                      <td className="num">
                        {formatDecimal(item.slowK)} / {formatDecimal(item.slowD)}
                      </td>
                      <td className={`num ${signClass(item.periodSupplyDemandIndex)}`}>
                        {formatEok(item.periodSupplyDemandIndex)}
                      </td>
                      <td className="num">{formatEok(item.periodTradingAmount)}</td>
                      <td className={`num ${signClass(item.supplyDemandRatio)}`}>{formatPercent(item.supplyDemandRatio)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  )
}

/** 빈 값은 undefined (백엔드 기본값 사용) */
function toNumber(value: string): number | undefined {
  return value.trim() === '' ? undefined : Number(value)
}
