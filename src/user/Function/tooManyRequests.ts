import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Un refus 429 au format de tous les refus de l'API (`{ statusCode, message, error }`), le code dans `message` : le
 * front y lit le motif comme pour les autres (`TOO_MANY_ATTEMPTS`, `TOO_MANY_REGISTRATIONS`). `new HttpException(code)`
 * enverrait le code seul, en texte nu, que le front ne saurait pas traduire.
 */
export function tooManyRequests(code: string): HttpException {
  return new HttpException(
    { statusCode: HttpStatus.TOO_MANY_REQUESTS, message: code, error: 'Too Many Requests' },
    HttpStatus.TOO_MANY_REQUESTS,
  );
}
