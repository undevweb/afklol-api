import { Injectable, LoggerService } from '@nestjs/common';
import { createLogger, format, Logger, LoggerOptions } from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import { clc } from '@nestjs/common/utils/cli-colors.util';

@Injectable()
export class WinstonLogger implements LoggerService {
  private readonly logger: Logger;

  constructor() {
    // Le nom de fichier daté ("logs/combined/2026-08-10.combined.log") ne suffit pas à faire une
    // vraie rotation : calculé une seule fois au démarrage du process, un process qui tourne des
    // semaines écrit toujours dans le MÊME fichier, sans jamais nettoyer les anciens ni limiter
    // sa taille (winston.transports.File n'a aucune limite native) — c'est le même défaut
    // structurel que celui qui a fait grossir ormlogs.log à 72Go (voir docs/production-logging.md).
    // DailyRotateFile gère une vraie rotation : coupure quotidienne OU au-delà de `maxSize`,
    // compression des anciens fichiers, purge automatique au-delà de `maxFiles`.
    const options: LoggerOptions = {
      level: 'info',
      format: format.combine(format.timestamp(), format.errors({ stack: true }), format.json()),
      defaultMeta: { service: 'user-service' },
      transports: [
        new DailyRotateFile({
          dirname: 'logs/error',
          filename: '%DATE%.error.log',
          datePattern: 'YYYY-MM-DD',
          level: 'error',
          maxSize: '20m',
          maxFiles: '14d',
          zippedArchive: true,
        }),
        new DailyRotateFile({
          dirname: 'logs/combined',
          filename: '%DATE%.combined.log',
          datePattern: 'YYYY-MM-DD',
          maxSize: '20m',
          maxFiles: '14d',
          zippedArchive: true,
        }),
      ],
    };

    this.logger = createLogger(options);
  }

  private stringify(value: unknown): string {
    if (typeof value === 'string') return value;
    try {
      return JSON.stringify(value, getCircularReplacer(), 2);
    } catch {
      return String(value);
    }
  }

  public log(message: unknown, context?: string): void {
    const msg = this.stringify(message);
    this.logger.info(msg, { context });
  }

  public error(message: unknown, trace?: string, context?: string): void {
    const label = message instanceof Error ? message.message : this.stringify(message);
    console.group(clc.red(label));

    if (message instanceof Error) {
      const { name, stack, message: msg, ...meta } = message as Error & Record<string, unknown>;

      console.log('Contexte : ' + clc.red(context ?? '—'));
      console.log('Trace : ' + clc.red(trace ?? stack ?? '—'));
      console.groupEnd();

      this.logger.error(msg, {
        context,
        stack: [trace ?? stack].filter(Boolean),
        name,
        ...meta,
      });
      return;
    }

    console.log('Contexte : ' + clc.red(context ?? '—'));
    if (trace) console.log('Trace : ' + clc.red(trace));
    console.groupEnd();

    this.logger.error(this.stringify(message), {
      context,
      stack: trace ? [trace] : undefined,
    });
  }

  public warn(message: unknown, context?: string): void {
    this.logger.warn(this.stringify(message), { context });
  }

  public debug(message: unknown, context?: string): void {
    this.logger.debug(this.stringify(message), { context });
  }

  public verbose(message: unknown, context?: string): void {
    this.logger.verbose(this.stringify(message), { context });
  }
}

/**
 * Helper pour éviter les erreurs de JSON.stringify sur objets circulaires
 */
function getCircularReplacer() {
  const seen = new WeakSet();
  return (_key: string, value: unknown) => {
    if (typeof value === 'object' && value !== null) {
      if (seen.has(value)) return '[Circular]';
      seen.add(value);
    }
    return value;
  };
}
