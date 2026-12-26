/**
 * Standard backend error hierarchy & safe API error envelope formatter.
 * Ensures SQL details, internal stack traces, and secrets never reach clients.
 */

import type { ApiErrorCode, ApiErrorResponse } from '../types/api.ts';

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: ApiErrorCode;
  readonly fieldErrors: Record<string, string[]> | undefined;

  constructor(
    statusCode: number,
    code: ApiErrorCode,
    message: string,
    fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function validationError(
  message: string,
  fieldErrors?: Record<string, string[]>,
): AppError {
  return new AppError(400, 'VALIDATION_ERROR', message, fieldErrors);
}

export function unauthenticatedError(message = 'Authentication required'): AppError {
  return new AppError(401, 'UNAUTHENTICATED', message);
}

export function forbiddenError(message = 'Insufficient permissions'): AppError {
  return new AppError(403, 'FORBIDDEN', message);
}

export function notFoundError(message = 'Resource not found'): AppError {
  return new AppError(404, 'NOT_FOUND', message);
}

export function conflictError(message = 'Resource conflict'): AppError {
  return new AppError(409, 'CONFLICT', message);
}

export function rateLimitedError(message = 'Too many requests; please try again later'): AppError {
  return new AppError(429, 'RATE_LIMITED', message);
}

export function payloadTooLargeError(message = 'Request payload exceeds allowed size'): AppError {
  return new AppError(413, 'PAYLOAD_TOO_LARGE', message);
}

export function unsupportedMediaTypeError(message = 'Unsupported media type'): AppError {
  return new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', message);
}

export function serviceUnavailableError(
  message = 'Service is temporarily unavailable',
): AppError {
  return new AppError(503, 'SERVICE_UNAVAILABLE', message);
}

export function toErrorResponse(
  err: unknown,
  requestId: string,
): { statusCode: number; body: ApiErrorResponse } {
  if (err instanceof AppError) {
    const errorObj: ApiErrorResponse['error'] = {
      code: err.code,
      message: err.message,
      requestId,
    };
    if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
      errorObj.fieldErrors = err.fieldErrors;
    }
    return { statusCode: err.statusCode, body: { error: errorObj } };
  }

  return {
    statusCode: 500,
    body: {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
        requestId,
      },
    },
  };
}
