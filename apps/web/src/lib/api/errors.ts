import type { ApiErrorBody, FieldError } from './types';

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
  if (error instanceof TypeError) return 'No se pudo conectar con el servidor';
  return 'Ocurrió un error inesperado';
}
