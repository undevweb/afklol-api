import { BadRequestException, ValidationPipe, ValidationError } from '@nestjs/common';

function collectErrors(
  errors: ValidationError[],
  path = '',
  result: Record<string, string[]> = {},
): Record<string, string[]> {
  for (const error of errors) {
    const currentPath = path ? `${path}.${error.property}` : error.property;

    // erreurs directes (constraints)
    if (error.constraints) {
      if (!result[currentPath]) {
        result[currentPath] = [];
      }

      result[currentPath].push(...Object.values(error.constraints));
    }

    // erreurs enfants (DTO imbriqués / arrays)
    if (error.children && error.children.length > 0) {
      collectErrors(error.children, currentPath, result);
    }
  }

  return result;
}

export const validationPipeApp = new ValidationPipe({
  whitelist: true,
  transform: true,
  transformOptions: { enableImplicitConversion: true },
  forbidNonWhitelisted: true,
  forbidUnknownValues: true,

  exceptionFactory: (errors: ValidationError[]) => {
    const formattedErrors = collectErrors(errors);

    // log utile en dev
    if (process.env.NODE_ENV !== 'production') {
      console.dir(errors, { depth: null });
    }

    return new BadRequestException({
      success: false,
      errors: formattedErrors,
    });
  },
});
