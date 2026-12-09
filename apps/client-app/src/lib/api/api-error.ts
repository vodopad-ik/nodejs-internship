export interface BackendErrorPayload {
  statusCode?: number;
  message?: string | string[];
  error?: string;
}

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly details: string[];

  constructor(message: string, statusCode: number, details: string[] = []) {
    super(message);
    this.name = 'ApiClientError';
    this.statusCode = statusCode;
    this.details = details;
  }

  static fromPayload(statusCode: number, payload: unknown): ApiClientError {
    if (typeof payload === 'object' && payload !== null) {
      const typed = payload as BackendErrorPayload;
      if (Array.isArray(typed.message) && typed.message.length > 0) {
        return new ApiClientError(typed.message[0] ?? 'Validation failed', statusCode, typed.message);
      }
      if (typeof typed.message === 'string' && typed.message.trim().length > 0) {
        return new ApiClientError(typed.message, statusCode);
      }
      if (typeof typed.error === 'string' && typed.error.trim().length > 0) {
        return new ApiClientError(typed.error, statusCode);
      }
    }

    return new ApiClientError(`Request failed with status ${statusCode}`, statusCode);
  }
}

export function extractErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}
