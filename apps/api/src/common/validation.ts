import { BadRequestException, ValidationPipe, type ValidationError } from '@nestjs/common';

/** Error de validación de un campo. `field` usa notación de ruta: `customer.email`, `items.0.quantity`. */
export interface FieldError {
  field: string;
  message: string;
}

/** Aplana el árbol de errores de class-validator (incluye objetos y arrays anidados). */
export function flattenValidationErrors(errors: ValidationError[], parent = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property;
    const own = Object.values(error.constraints ?? {}).map((message) => ({ field, message }));
    return [...own, ...flattenValidationErrors(error.children ?? [], field)];
  });
}

/** ValidationPipe global: whitelist estricta, transformación y errores por campo. */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    stopAtFirstError: true,
    exceptionFactory: (errors) =>
      new BadRequestException({
        message: 'Datos inválidos',
        details: flattenValidationErrors(errors),
      }),
  });
}
