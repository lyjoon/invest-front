// 백엔드 API 호출 공통 함수

/** 백엔드 오류 응답 (Spring ProblemDetail) */
export interface ProblemDetail {
  title?: string
  status?: number
  detail?: string
  instance?: string
}

/** API 호출 실패 시 던지는 오류. 화면에는 detail(한국어 메시지)을 보여준다. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type QueryValue = string | number | boolean | null | undefined

/** 값이 비어 있는(undefined, null, '') 파라미터는 빼고 쿼리 문자열을 만든다. (생략하면 백엔드 기본값 사용) */
function toQueryString(params?: Record<string, QueryValue>): string {
  if (!params) {
    return ''
  }
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.append(key, String(value))
    }
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

/** GET 요청 후 JSON 을 돌려준다. path 는 /api 뒤의 경로이다. (예: '/stock-prices/extract') */
export async function getJson<T>(path: string, params?: Record<string, QueryValue>): Promise<T> {
  const response = await fetch(`/api${path}${toQueryString(params)}`, {
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) {
    throw await toApiError(response)
  }
  return (await response.json()) as T
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const problem = (await response.json()) as ProblemDetail
    return new ApiError(response.status, problem.detail ?? problem.title ?? `요청 실패 (${response.status})`)
  } catch {
    // 서버가 꺼져 있으면 프록시가 JSON 이 아닌 오류를 돌려준다.
    return new ApiError(response.status, `요청 실패 (${response.status}). 백엔드 서버가 켜져 있는지 확인하세요.`)
  }
}
