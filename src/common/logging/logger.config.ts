import { LoggerModule } from 'nestjs-pino';
import { randomUUID } from 'node:crypto';
import { appConfig } from '../../config/configuration.js';

const isDevelopment = appConfig.nodeEnv === 'development';

export const loggerModule = LoggerModule.forRoot({
  pinoHttp: {
    level: appConfig.logLevel,
    genReqId: (request, response) => {
      const suppliedId = request.headers['x-request-id'];
      const requestId = typeof suppliedId === 'string' && /^[a-z0-9_.-]{1,64}$/i.test(suppliedId)
        ? suppliedId
        : randomUUID();
      request.headers['x-request-id'] = requestId;
      response.setHeader('x-request-id', requestId);
      return requestId;
    },
    customAttributeKeys: { reqId: 'requestId' },
    quietReqLogger: true,
    quietResLogger: true,
    serializers: {
      req: (request: { id?: string }) => ({ id: request.id }),
      res: (response: { statusCode?: number }) => ({ statusCode: response.statusCode }),
    },
    autoLogging: false,
    redact: {
      paths: [
        'email',
        'recipient',
        'to',
        'req.body.email',
        'req.body.recipient',
        'req.body.to',
        'body.email',
        'body.recipient',
        'body.to',
        'req.headers.authorization',
        'headers.authorization',
        'authorization',
        'phone',
        'phoneNumber',
        'phone_number',
        'mobile',
        'mobileNumber',
        'telephone',
        'req.body.phone',
        'req.body.phoneNumber',
        'req.body.teleBirrNumber',
        'req.body.phone_number',
        'req.body.mobile',
        'req.body.mobileNumber',
        'req.body.telephone',
        'req.body.password',
        'req.body.passwordHash',
        'req.body.refreshToken',
        'req.body.refreshHash',
        'body.phone',
        'body.phoneNumber',
        'body.teleBirrNumber',
        'body.phone_number',
        'body.mobile',
        'body.mobileNumber',
        'body.telephone',
        'body.password',
        'body.passwordHash',
        'body.refreshToken',
        'body.refreshHash',
        '**.authorization',
        '**.email',
        '**.recipient',
        '**.to',
        '**.phone',
        '**.phoneNumber',
        '**.teleBirrNumber',
        '**.password',
        '**.passwordHash',
        '**.refreshToken',
        '**.refreshHash',
      ],
      censor: '[REDACTED]',
    },
    transport: isDevelopment
      ? {
          target: 'pino-pretty',
          options: { colorize: false, singleLine: true },
        }
      : undefined,
  },
});
