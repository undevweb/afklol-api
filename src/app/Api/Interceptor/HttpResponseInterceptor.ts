import { Injectable, NestInterceptor, ExecutionContext, CallHandler, HttpStatus } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class HttpResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    return next.handle().pipe(
      map((data) => {
        switch (request.method) {
          case 'POST':
            if (data !== undefined) response.status(HttpStatus.CREATED); // 201
            break;
          case 'PUT':
            response.status(HttpStatus.OK); // 200
            break;
          case 'DELETE':
            response.status(HttpStatus.NO_CONTENT); // 204
            return; // vide pour No Content
          case 'GET':
            response.status(HttpStatus.OK); // 200
            break;
        }

        return data;
      }),
    );
  }
}
