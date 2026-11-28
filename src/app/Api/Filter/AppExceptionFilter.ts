import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { WinstonLogger } from '../../../logger/winston-logger';
import { ItemNotFoundException } from '../Exception/ItemNotFoundException';
import { UserAlreadyExistsError } from '../../../user/Exception/UserAlreadyExistsError';

@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: WinstonLogger) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();

      if (status >= 500) {
        this.logger.error(exception, exception.stack, 'HTTP');
      }

      return response.status(status).json(payload);
    }

    if (exception instanceof ItemNotFoundException) {
      this.logger.warn(exception.message, 'BUSINESS');
      return response.status(HttpStatus.NOT_FOUND).json({
        success: false,
        message: exception.message,
      });
    }

    if (exception instanceof UserAlreadyExistsError) {
      return response.status(409).json({
        success: false,
        message: exception.message,
      });
    }

    this.logger.error(exception, undefined, 'UNHANDLED');

    return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: 'SERVER_ERROR',
    });
  }
}
