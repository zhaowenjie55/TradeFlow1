import type { ApiEnvelope } from "@/types"

export interface ApiError extends Error {
  code?: string
  statusCode?: number
}

function buildApiError(message: string, code?: string | null, statusCode?: number): ApiError {
  const error = new Error(message) as ApiError
  error.code = code ?? undefined
  error.statusCode = statusCode
  return error
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (init?.body && typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(init?.method?.toUpperCase() ?? "GET")) {
    const csrf = await apiRequest<{ headerName: string; token: string }>("/api/auth/csrf")
    headers.set(csrf.headerName, csrf.token)
  }
  let response: Response

  try {
    response = await fetch(path, {
      ...init,
      headers,
      cache: "no-store",
    })
  } catch {
    throw buildApiError("无法连接到后端服务，请确认 TradeFlow 服务已启动。", "NETWORK_ERROR")
  }

  let payload: ApiEnvelope<T> | null = null
  try {
    payload = (await response.json()) as ApiEnvelope<T>
  } catch {
    if (!response.ok) {
      throw buildApiError(`Request failed with status ${response.status}`, null, response.status)
    }
    throw buildApiError("Invalid API response", null, response.status)
  }

  if (!response.ok || !payload.success || payload.data === null) {
    throw buildApiError(
      payload.message ?? `Request failed with status ${response.status}`,
      payload.errorCode,
      response.status,
    )
  }

  return payload.data
}

export function stringifyBody<T>(payload: T) {
  return JSON.stringify(payload)
}
