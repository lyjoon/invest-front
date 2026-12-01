// 화면 표시용 숫자 형식

const integerFormat = new Intl.NumberFormat('ko-KR')
const decimalFormat = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const eokFormat = new Intl.NumberFormat('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** 정수 (예: 12,345) */
export function formatNumber(value: number | null | undefined): string {
  return value == null ? '-' : integerFormat.format(value)
}

/** 소수 둘째 자리 (예: 27.43) */
export function formatDecimal(value: number | null | undefined): string {
  return value == null ? '-' : decimalFormat.format(value)
}

/** 퍼센트 (예: -25.80%) */
export function formatPercent(value: number | null | undefined): string {
  return value == null ? '-' : `${decimalFormat.format(value)}%`
}

/** 부호 붙은 퍼센트 (예: +2.64%, -4.43%) */
export function formatSignedPercent(value: number | null | undefined): string {
  return value == null ? '-' : `${value > 0 ? '+' : ''}${decimalFormat.format(value)}%`
}

/** 부호 붙은 퍼센트포인트 (예: +0.91%p) */
export function formatSignedPoint(value: number | null | undefined): string {
  return value == null ? '-' : `${value > 0 ? '+' : ''}${decimalFormat.format(value)}%p`
}

/** 원 → 억원 (예: 291033635 → 2.9) */
export function formatEok(won: number | null | undefined): string {
  return won == null ? '-' : eokFormat.format(won / 100_000_000)
}

/** 양수는 빨강, 음수는 파랑 (국내 증시 관례) */
export function signClass(value: number | null | undefined): string {
  if (value == null || value === 0) {
    return ''
  }
  return value > 0 ? 'up' : 'down'
}

/** 오늘 날짜 (YYYY-MM-DD, 브라우저 시간대 기준) */
export function todayString(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}
