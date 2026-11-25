import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Prisma } from '../../generated/prisma/client.js';
import type { FieldError } from '../validation.js';

/** Cuerpo uniforme de error de la API. */
export interface ErrorBody {
  statusCode: number;
  error: string;
  message: string;
  details?: FieldError[];
  path: string;
  timestamp: string;
}

interface Mapped {
  status: number;
  message: string;
  details?: FieldError[];
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const { status, message, details } = this.map(exception);
    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.originalUrl}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const body: ErrorBody = {
      statusCode: status,
      error: HttpStatus[status] ?? 'ERROR',
      message,
      ...(details ? { details } : {}),
      path: request.originalUrl,
      timestamp: new Date().toISOString(),
    };
    response.status(status).json(body);
  }

  private map(exception: unknown): Mapped {
    if (isJsonParseError(exception)) {
      return {
        status: HttpStatus.BAD_REQUEST,
        message: 'El cuerpo de la petición no es JSON válido',
      };
    }
    if (exception instanceof HttpException) return this.fromHttp(exception);
    if (exception instanceof Prisma.PrismaClientKnownRequestError)
      return this.fromPrisma(exception);
    if (exception instanceof Prisma.PrismaClientValidationError) {
      return { status: HttpStatus.BAD_REQUEST, message: 'Consulta inválida' };
    }
    return { status: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Error interno del servidor' };
  }

  private fromHttp(exception: HttpException): Mapped {
    const status = exception.getStatus();
    const res = exception.getResponse();
    if (typeof res === 'string') return { status, message: res };

    const { message, details } = res as { message?: unknown; details?: FieldError[] };
    if (Array.isArray(message)) {
      // ParseXPipe u otros pipes de Nest devuelven una lista de mensajes sin campo.
      return { status, message: message.map(String).join('. ') };
    }
    return {
      status,
      message: typeof message === 'string' ? message : exception.message,
      ...(Array.isArray(details) ? { details } : {}),
    };
  }

  private fromPrisma(error: Prisma.PrismaClientKnownRequestError): Mapped {
    switch (error.code) {
      case 'P2002': {
        const fields = uniqueFields(error);
        return {
          status: HttpStatus.CONFLICT,
          message: fields
            ? `Ya existe un registro con ese valor en: ${fields}`
            : 'Ya existe un registro con ese valor único',
        };
      }
      case 'P2025':
        return { status: HttpStatus.NOT_FOUND, message: 'Registro no encontrado' };
      case 'P2003':
      case 'P2014':
        return {
          status: HttpStatus.CONFLICT,
          message: 'La operación viola una relación con otros registros',
        };
      default:
        return { status: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Error de base de datos' };
    }
  }
}

/**
 * Extrae los campos de una violación de unicidad. El formato de `meta` varía según el motor:
 * con el adaptador de pg solo llega el índice (`<tabla>_<campos>_key`), del que se deducen.
 */
function uniqueFields(error: Prisma.PrismaClientKnownRequestError): string | undefined {
  const meta = error.meta as
    | {
        target?: string[] | string;
        driverAdapterError?: {
          cause?: { table?: string; constraint?: { fields?: string[]; index?: string } };
        };
      }
    | undefined;
  const cause = meta?.driverAdapterError?.cause;
  const fields = meta?.target ?? cause?.constraint?.fields;
  if (fields) return Array.isArray(fields) ? fields.join(', ') : fields;

  const index = cause?.constraint?.index;
  if (index && cause?.table && index.startsWith(`${cause.table}_`) && index.endsWith('_key')) {
    return index.slice(cause.table.length + 1, -'_key'.length);
  }
  return undefined;
}

/** Error de body-parser por JSON mal formado (puede llegar envuelto en una HttpException). */
function isJsonParseError(exception: unknown): boolean {
  const type = (value: unknown) => (value as { type?: unknown } | null)?.type;
  return (
    type(exception) === 'entity.parse.failed' ||
    (exception instanceof Error && type(exception.cause) === 'entity.parse.failed') ||
    (exception instanceof Error && exception instanceof SyntaxError && 'body' in exception)
  );
}
