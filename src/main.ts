import { ClassSerializerInterceptor } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { WinstonLogger } from './logger/winston-logger';
import { clc } from '@nestjs/common/utils/cli-colors.util';
import { validationPipeApp } from './app/Api/Validation/validationPipeApp';
import { AppExceptionFilter } from './app/Api/Filter/AppExceptionFilter';
import { HttpResponseInterceptor } from './app/Api/Interceptor/HttpResponseInterceptor';
import cookieParser from 'cookie-parser';
import type { Express } from 'express';

async function bootstrap() {
  process.env.SRC_DIR = __dirname + '/../src';

  const app = await NestFactory.create(AppModule);

  // Derrière un proxy (Traefik), l'adresse du client est dans X-Forwarded-For : TRUST_PROXY = nombre de proxys devant
  // l'API (1 sur le VPS). Sans lui, req.ip est celle du proxy, la même pour tout le monde, et les limites par
  // adresse IP (inscriptions, comptes invités) sont désactivées plutôt que de bloquer tous les utilisateurs à la fois.
  if (process.env.TRUST_PROXY) {
    const express = app.getHttpAdapter().getInstance() as Express;

    express.set('trust proxy', Number(process.env.TRUST_PROXY));
  }

  // logger
  app.useLogger(app.get(WinstonLogger));

  // API
  app.setGlobalPrefix('/api/' + process.env.API_VERSION);
  app.useGlobalPipes(validationPipeApp);
  app.useGlobalInterceptors(new HttpResponseInterceptor(), new ClassSerializerInterceptor(app.get(Reflector)));
  const logger = app.get(WinstonLogger);
  app.useGlobalFilters(new AppExceptionFilter(logger));
  app.enableCors({
    origin: [process.env.FRONTEND_URL],
    credentials: true,
  });
  app.use(cookieParser());

  const config = new DocumentBuilder()
    .addBearerAuth()
    .setTitle(process.env.APP_NAME ?? '')
    .setDescription(process.env.APP_DESCRIPTION ?? '')
    .setVersion(process.env.APP_VERSION ?? '')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT || 3000);
  console.log(clc.red(`Environnement de ${process.env.ENVIRONMENT}`));
  console.log(clc.magentaBright(`Server is listening on ${process.env.URL}:${process.env.PORT || 3000}/api`));
}

bootstrap();
