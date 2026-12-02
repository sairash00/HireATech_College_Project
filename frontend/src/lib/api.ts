import axios, { AxiosError } from 'axios'

/** Shape of every successful backend response: `{ success, data, message? }`. */
export interface ApiEnvelope<T> {
  success: boolean
  data: T
  message?: string
  error?: {
    message: string
    details?: ApiErrorDetail[]
    code?: string
  }
}

export interface ApiErrorDetail {
  field?: string
  message: string
}

/** Error thrown by every helper in this module, normalised from the backend body. */
export class ApiError extends Error {
  readonly status: number
  readonly details: ApiErrorDetail[]

  constructor(status: number, message: string, details: ApiErrorDetail[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }

  /** Field name -> message map, for inline form errors. */
  get fieldErrors(): Record<string, string> {
    const map: Record<string, string> = {}
    for (const detail of this.details) {
      if (detail.field && !map[detail.field]) map[detail.field] = detail.message
    }
    return map
  }

  get isNetworkError(): boolean {
    return this.status === 0
  }
}

const http = axios.create({
  baseURL: '/api',
  // The backend authenticates with the httpOnly `hat_session` cookie.
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiEnvelope<unknown>>
    const status = axiosError.response?.status ?? 0
    const body = axiosError.response?.data

    if (!axiosError.response) {
      return new ApiError(
        0,
        'Cannot reach the HireATech API. Is the backend running on port 4000?',
      )
    }

    const message =
      body?.error?.message ?? axiosError.message ?? 'Something went wrong. Please try again.'
    return new ApiError(status, message, body?.error?.details ?? [])
  }

  return new ApiError(0, 'Something went wrong. Please try again.')
}

async function request<T>(fn: () => Promise<{ data: ApiEnvelope<T> }>): Promise<ApiEnvelope<T>> {
  try {
    const response = await fn()
    return response.data
  } catch (error) {
    throw toApiError(error)
  }
}

export const api = {
  get: <T>(url: string, params?: Record<string, unknown>) =>
    request<T>(() => http.get<ApiEnvelope<T>>(url, { params })),

  post: <T>(url: string, body?: unknown) =>
    request<T>(() => http.post<ApiEnvelope<T>>(url, body)),

  put: <T>(url: string, body?: unknown) =>
    request<T>(() => http.put<ApiEnvelope<T>>(url, body)),

  patch: <T>(url: string, body?: unknown) =>
    request<T>(() => http.patch<ApiEnvelope<T>>(url, body)),

  delete: <T>(url: string, body?: unknown) =>
    request<T>(() => http.delete<ApiEnvelope<T>>(url, { data: body })),
}

/** Convenience wrapper for the common "only care about `data`" case. */
export async function apiData<T>(
  fn: () => Promise<ApiEnvelope<T>>,
): Promise<T> {
  const envelope = await fn()
  return envelope.data as T
}
