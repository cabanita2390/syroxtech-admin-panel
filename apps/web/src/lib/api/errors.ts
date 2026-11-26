import type { ApiErrorBody, FieldError } from './types';

/** Mensaje único para cuando no se puede hablar con el API (o con el servidor de Next). */
export const SERVER_UNREACHABLE = 'No se pudo conectar con el servidor';

/** Error HTTP del API con el cuerpo uniforme ya parseado. */
export class ApiError extends Error {
  readonly status: number;
  readonly details: FieldError[];

  constructor(status: number, message: string, details: FieldError[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }

  /** El API no respondió (caído, red, DNS): se trata como un 503. */
  static unreachable(): ApiError {
    return new ApiError(503, SERVER_UNREACHABLE);
  }

  get isUnavailable(): boolean {
    return this.status === 502 || this.status === 503 || this.status === 504;
  }

  static async fromResponse(response: Response): Promise<ApiError> {
    const body = (await response.json().catch(() => null)) as Partial<ApiErrorBody> | null;
    return new ApiError(
      response.status,
      body?.message ?? `Error ${response.status}`,
      Array.isArray(body?.details) ? body.details : [],
    );
  }
}

/** Mensaje legible para cualquier error (de red, del API o inesperado). */
export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof TypeError) return SERVER_UNREACHABLE;
  return 'Ocurrió un error inesperado';
}
