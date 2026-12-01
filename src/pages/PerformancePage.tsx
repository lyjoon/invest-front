import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { getExtractHistoryPerformance } from '../api/stockPrice'
import type {
  StockPriceExtractHistoryPerformanceDto,
  StockPriceExtractHistoryPerformanceRequest,
  StockPriceRecordType,
} from '../api/stockPrice'
import { formatNumber, formatPercent, formatSignedPercent, formatSignedPoint, signClass } from '../utils/format'

/** 효과 판정 기준 (백엔드 .claude/docs/ROADMAP.md 실증 기준) : 20일 성과 100건 이상, 신호 2개월 이상 */
const MIN_SIGNALS = 100
const MIN_MONTHS = 2
const TRADING_DAYS_PER_MONTH = 21

/** 5·10·20 거래일 성과 컬럼 정의. 같은 모양의 칸을 반복해서 그리기 위함 */
const PERIODS = [
  { label: '5일', avg: 'averageReturn5d', win: 'winRate5d', count: 'count5d', excess: 'excessReturn5d' },
  { label: '10일', avg: 'averageReturn10d', win: 'winRate10d', count: 'count10d', excess: 'excessReturn10d' },
  { label: '20일', avg: 'averageReturn20d', win: 'winRate20d', count: 'count20d', excess: 'excessReturn20d' },
] as const satisfies ReadonlyArray<{
  label: string
  avg: keyof StockPriceExtractHistoryPerformanceDto
  win: keyof StockPriceExtractHistoryPerformanceDto
  count: keyof StockPriceExtractHistoryPerformanceDto
  excess: keyof StockPriceExtractHistoryPerformanceDto
}>

/** 성과 집계 : 기록해 둔 추출 이력의 신호 종류별 수익률·위험과 효과 판정 진행 상황 */
export default function PerformancePage() {
  const [form, setForm] = useState({ startDate: '', endDate: '', recordType: '', firstSignalOnly: false })
  const [request, setRequest] = useState<StockPriceExtractHistoryPerformanceRequest>({})

  const { data, isPending, isError, error, isFetching } = useQuery({
    queryKey: ['performance', request],
    queryFn: () => getExtractHistoryPerformance(request),
  })

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (form.startDate && form.endDate && form.startDate > form.endDate) {
      alert('시작일자가 종료일자보다 뒤입니다.')
      return
    }
    setRequest({
      startDate: form.startDate || undefined,
      endDate: form.endDate || undefined,
      recordType: (form.recordType || undefined) as StockPriceRecordType | undefined,
      firstSignalOnly: form.firstSignalOnly || undefined,
    })
  }

  const first = data?.[0]
  const empty = data?.every((r) => r.signalCount === 0)

  return (
    <section>
      <h2>성과 집계</h2>
      <p className="description">
        추출 이력의 신호 종류별 성과입니다. 신호일 다음 거래일 시가에 매수, 매수일을 1일째로 센 N 거래일째 종가
        기준이며, 비교 대상 대비는 같은 기간 RSI 과매도만 만족한 종목(RSI_ONLY) 평균 수익률과의 차이입니다.
      </p>

      <form className="search-form" onSubmit={handleSubmit}>
        <label>
          시작일자 (비우면 3개월 전)
          <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
        </label>
        <label>
          종료일자 (비우면 오늘)
          <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
        </label>
        <label>
          기록 방식
          <select value={form.recordType} onChange={(e) => setForm({ ...form, recordType: e.target.value })}>
            <option value="">모두</option>
            <option value="LIVE">LIVE (정식 실증)</option>
            <option value="BACKFILL">BACKFILL (과거 보충)</option>
          </select>
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={form.firstSignalOnly}
            onChange={(e) => setForm({ ...form, firstSignalOnly: e.target.checked })}
          />
          종목당 첫 신호만
        </label>
        <button type="submit" disabled={isFetching}>{isFetching ? '조회 중…' : '조회'}</button>
      </form>

      {isPending && <p>불러오는 중…</p>}
      {isError && <p className="error">{error.message}</p>}

      {data && first && (
        <>
          <p className="summary">
            기간 {first.startDate} ~ {first.endDate} (신호일 기준), 기록 방식 : {request.recordType ?? '모두'},{' '}
            {first.firstSignalOnly ? '종목당 첫 신호만 (10 거래일 안 재신호 제외)' : '모든 신호 (같은 종목 반복 포함)'}
          </p>

          {empty ? (
            <p>기간 안에 기록된 추출 이력이 없습니다.</p>
          ) : (
            <>
              <h3>수익률</h3>
              <p className="description">괄호 = (승률, 건수). 승률은 수익률이 0보다 큰 비율입니다.</p>
              <ReturnTable rows={data} />

              <h3>위험 (20 거래일 성과 계산을 마친 이력만)</h3>
              <RiskTable rows={data} />

              <h3>판정 기준 진행</h3>
              <JudgeProgress rows={data} />
            </>
          )}
        </>
      )}
    </section>
  )
}

function ReturnTable({ rows }: { rows: StockPriceExtractHistoryPerformanceDto[] }) {
  return (
    <div className="table-wrap">
      <table className="block">
        <thead>
          <tr>
            <th>신호</th>
            <th className="num">건수 (신호일 수)</th>
            {PERIODS.map((p) => (
              <th key={p.label} colSpan={2} className="num">
                {p.label} 평균 / 비교 대상 대비
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.signalType}>
              <td>
                <strong>{r.signalType}</strong> <span className="code">{r.description}</span>
              </td>
              <td className="num">
                {formatNumber(r.signalCount)} ({r.signalDays})
              </td>
              {PERIODS.map((p) => {
                const count = r[p.count]
                return [
                  <td key={`${p.label}-avg`} className="num">
                    {count > 0 ? (
                      <>
                        <span className={signClass(r[p.avg])}>{formatSignedPercent(r[p.avg])}</span>{' '}
                        <span className="code">
                          ({formatPercent(r[p.win])}, {formatNumber(count)})
                        </span>
                      </>
                    ) : (
                      '-'
                    )}
                  </td>,
                  <td key={`${p.label}-excess`} className={`num ${signClass(r[p.excess])}`}>
                    <strong>{formatSignedPoint(r[p.excess])}</strong>
                  </td>,
                ]
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function RiskTable({ rows }: { rows: StockPriceExtractHistoryPerformanceDto[] }) {
  return (
    <div className="table-wrap">
      <table className="block">
        <thead>
          <tr>
            <th>신호</th>
            <th className="num">계산 완료</th>
            <th className="num">평균 최대 하락</th>
            <th className="num">평균 최대 상승</th>
            <th className="num">+10% 달성률</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.signalType}>
              <td>
                <strong>{r.signalType}</strong>
              </td>
              <td className="num">{formatNumber(r.evaluatedCount)}</td>
              <td className={`num ${signClass(r.averageMaxDrawdown20d)}`}>{formatSignedPercent(r.averageMaxDrawdown20d)}</td>
              <td className={`num ${signClass(r.averageMaxRise20d)}`}>{formatSignedPercent(r.averageMaxRise20d)}</td>
              <td className="num">{formatPercent(r.targetHitRate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** 효과 판정 기준(20일 성과 건수, 신호가 쌓인 기간)까지 얼마나 왔는지 막대로 보여준다. 비교 대상은 판정 대상이 아니다. */
function JudgeProgress({ rows }: { rows: StockPriceExtractHistoryPerformanceDto[] }) {
  return (
    <div className="judge">
      {rows
        .filter((r) => r.signalType !== 'RSI_ONLY')
        .map((r) => {
          const months = r.signalDays / TRADING_DAYS_PER_MONTH
          const ready = r.count20d >= MIN_SIGNALS && months >= MIN_MONTHS
          return (
            <div key={r.signalType} className="judge-row">
              <div className="judge-title">
                <strong>{r.signalType}</strong>{' '}
                <span className={ready ? 'badge ready' : 'badge'}>{ready ? '판정 가능' : '판정 전 (참고용)'}</span>
              </div>
              <ProgressBar
                label={`20일 성과 ${formatNumber(r.count20d)}건 / ${MIN_SIGNALS}건`}
                ratio={r.count20d / MIN_SIGNALS}
              />
              <ProgressBar
                label={`신호 기간 약 ${months.toFixed(1)}개월 (${r.signalDays} 거래일) / ${MIN_MONTHS}개월`}
                ratio={months / MIN_MONTHS}
              />
            </div>
          )
        })}
    </div>
  )
}

function ProgressBar({ label, ratio }: { label: string; ratio: number }) {
  const percent = Math.min(ratio, 1) * 100
  return (
    <div className="progress">
      <div className="progress-track">
        <div className={ratio >= 1 ? 'progress-fill done' : 'progress-fill'} style={{ width: `${percent}%` }} />
      </div>
      <span className="code">{label}</span>
    </div>
  )
}
