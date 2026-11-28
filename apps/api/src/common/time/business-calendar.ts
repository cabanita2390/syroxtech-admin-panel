import { Global, Injectable, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.js';

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Rango [from, to) en instantes UTC, más los días del negocio (inclusivos) que lo forman. */
export interface BusinessRange {
  from: Date;
  to: Date;
  desde: string;
  hasta: string;
}

/** ¿Es una zona IANA válida para Intl (por ejemplo `America/Mexico_City`)? */
export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Días del negocio en su zona horaria (`BUSINESS_TIMEZONE`). Las ventas se guardan en
 * UTC; "hoy", "últimos 30 días", "este mes" y los días del gráfico se cuentan en la hora
 * de la tienda: una venta a las 23:30 en Bogotá es de ese día, aunque en UTC ya sea el
 * siguiente. Es la única implementación: la usan el dashboard y el asistente.
 *
 * Los días se representan como texto `YYYY-MM-DD` (fecha de calendario, sin hora).
 */
export class BusinessCalendar {
  private readonly dayFormat: Intl.DateTimeFormat;
  private readonly partsFormat: Intl.DateTimeFormat;

  constructor(readonly timeZone: string) {
    if (!isValidTimeZone(timeZone)) throw new Error(`Zona horaria inválida: ${timeZone}`);
    // en-CA formatea las fechas como YYYY-MM-DD.
    this.dayFormat = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    this.partsFormat = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  /** Día del negocio al que pertenece un instante. */
  dayOf(date: Date): string {
    return this.dayFormat.format(date);
  }

  today(now = new Date()): string {
    return this.dayOf(now);
  }

  /** Fecha y hora del negocio, `YYYY-MM-DD HH:mm` (para mostrar o pasar al asistente). */
  formatDateTime(date: Date): string {
    const p = this.parts(date);
    return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
  }

  /** Instante UTC en que empieza (00:00 hora del negocio) un día `YYYY-MM-DD`. */
  startOfDay(day: string): Date {
    const [y, m, d] = parseDay(day);
    const wallClock = Date.UTC(y, m - 1, d);
    // Dos pasadas: la segunda corrige si el offset cambia ese día (horario de verano).
    let instant = wallClock - this.offsetMs(new Date(wallClock));
    instant = wallClock - this.offsetMs(new Date(instant));
    return new Date(instant);
  }

  /** Suma días de calendario a un día `YYYY-MM-DD`. */
  addDays(day: string, days: number): string {
    const [y, m, d] = parseDay(day);
    return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
  }

  /** Días inclusivos [desde, hasta] del negocio → rango [from, to) para consultar. */
  range(desde: string, hasta: string): BusinessRange {
    return {
      from: this.startOfDay(desde),
      to: this.startOfDay(this.addDays(hasta, 1)),
      desde,
      hasta,
    };
  }

  /** Los últimos `days` días de calendario, hoy incluido. */
  lastDays(days: number, now = new Date()): BusinessRange {
    const hasta = this.today(now);
    return this.range(this.addDays(hasta, -(days - 1)), hasta);
  }

  /** Lista de días desde `desde` hasta `hasta`, inclusivos. */
  daysBetween(desde: string, hasta: string): string[] {
    const days: string[] = [];
    for (let day = desde; day <= hasta; day = this.addDays(day, 1)) days.push(day);
    return days;
  }

  /** Diferencia entre la hora del negocio y UTC en un instante (negativa en América). */
  private offsetMs(date: Date): number {
    const p = this.parts(date);
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
    return asUtc - Math.floor(date.getTime() / 1000) * 1000;
  }

  private parts(date: Date): Record<string, string> {
    return Object.fromEntries(
      this.partsFormat.formatToParts(date).map((part) => [part.type, part.value]),
    );
  }
}

/** Valida y separa un día `YYYY-MM-DD`. */
export function parseDay(day: string): [number, number, number] {
  const date = new Date(`${day}T00:00:00.000Z`);
  if (
    !DAY_PATTERN.test(day) ||
    Number.isNaN(date.getTime()) ||
    !date.toISOString().startsWith(day)
  ) {
    throw new Error(`Fecha inválida: ${day}`);
  }
  const [y, m, d] = day.split('-').map(Number);
  return [y, m, d];
}

@Injectable()
export class BusinessCalendarService extends BusinessCalendar {
  constructor(config: ConfigService<Env, true>) {
    super(config.get('BUSINESS_TIMEZONE', { infer: true }));
  }
}

/** Global: cualquier módulo inyecta `BusinessCalendarService` sin importarlo. */
@Global()
@Module({ providers: [BusinessCalendarService], exports: [BusinessCalendarService] })
export class BusinessCalendarModule {}
