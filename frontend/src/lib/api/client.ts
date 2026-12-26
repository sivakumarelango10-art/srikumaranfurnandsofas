import type { ApiErrorCode, ApiErrorResponse } from '@/types/api';

/** How long content may be reused. If a refresh fails, Next.js keeps serving the last good answer. */
const REVALIDATE_SECONDS = 300;
/** A backend that hangs must not hold up a page: without an answer by then, the page does without. */
const PATIENCE_MS = 8_000;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: ApiErrorCode,
    readonly requestId: string | null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const isErrorEnvelope = (body: unknown): body is ApiErrorResponse =>
  typeof body === 'object' &&
  body !== null &&
  typeof (body as Partial<ApiErrorResponse>).error?.message === 'string';

export async function request<T>(baseUrl: string, path: string): Promise<T> {
  const response = await fetch(`${baseUrl}/api/v1${path}`, {
    headers: { Accept: 'application/json' },
    next: { revalidate: REVALIDATE_SECONDS },
    signal: AbortSignal.timeout(PATIENCE_MS),
  });

  const text = await response.text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch (cause) {
    const error = new ApiError(
      `The API did not return JSON for ${path} (status ${response.status}).`,
      response.status,
      'INTERNAL_ERROR',
      null,
    );
    error.cause = cause;
    throw error;
  }

  if (!response.ok) {
    if (isErrorEnvelope(body)) {
      const { message, code, requestId } = body.error;
      throw new ApiError(message, response.status, code, requestId);
    }
    throw new ApiError(`The API failed for ${path} (status ${response.status}).`, response.status, 'INTERNAL_ERROR', null);
  }
  return body as T;
}
