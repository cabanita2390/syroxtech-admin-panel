import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.js';

const MINUTE_MS = 60_000;

interface Bucket {
  day: string;
  dailyCount: number;
  recent: number[];
}

/**
 * Límite de mensajes por usuario: por día (UTC) y por minuto. En memoria: suficiente para
 * una sola instancia (la demo). Con varias instancias iría en Redis o en la base de datos.
 */
@Injectable()
export class AssistantRateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  readonly dailyLimit: number;
  private readonly perMinuteLimit: number;

  constructor(config: ConfigService<Env, true>) {
    this.dailyLimit = config.get('ASSISTANT_DAILY_LIMIT', { infer: true });
    this.perMinuteLimit = config.get('ASSISTANT_PER_MINUTE_LIMIT', { infer: true });
  }

  private bucket(userId: string, now: number): Bucket {
    const day = new Date(now).toISOString().slice(0, 10);
    let bucket = this.buckets.get(userId);
    if (!bucket || bucket.day !== day) {
      bucket = { day, dailyCount: 0, recent: [] };
      this.buckets.set(userId, bucket);
    }
    bucket.recent = bucket.recent.filter((t) => now - t < MINUTE_MS);
    return bucket;
  }

  remaining(userId: string, now = Date.now()): number {
    return Math.max(this.dailyLimit - this.bucket(userId, now).dailyCount, 0);
  }

  /** Consume un mensaje o lanza 429 con un mensaje claro. */
  consume(userId: string, now = Date.now()): void {
    const bucket = this.bucket(userId, now);
    if (bucket.dailyCount >= this.dailyLimit) {
      throw new HttpException(
        `Alcanzaste el límite de ${this.dailyLimit} mensajes por día del asistente. Vuelve mañana.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (bucket.recent.length >= this.perMinuteLimit) {
      throw new HttpException(
        'Demasiados mensajes seguidos. Espera un minuto e inténtalo de nuevo.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    bucket.dailyCount += 1;
    bucket.recent.push(now);
  }

  /** Devuelve el cupo si el mensaje no llegó a procesarse (falla del proveedor). */
  refund(userId: string): void {
    const bucket = this.buckets.get(userId);
    if (!bucket) return;
    bucket.dailyCount = Math.max(bucket.dailyCount - 1, 0);
    bucket.recent.pop();
  }
}
