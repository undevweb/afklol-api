import { AppError } from './AppError';

export class AlreadyExistError extends AppError {
  message: string = 'ALREADY_EXIST';
}
