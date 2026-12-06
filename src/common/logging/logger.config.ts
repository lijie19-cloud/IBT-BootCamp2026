import { LoggerModule } from 'nestjs-pino';
import { randomUUID } from 'node:crypto';

const isDevelopment = process.env.NODE_ENV === 'development';

export const loggerModule = LoggerModule.forRoot({
  pinoHttp: {
    level: process.env.LOG_LEVEL || 'info',
    genReqId: (request, response) => {
      const suppliedId = request.headers['x-request-id'];
      const requestId = typeof suppliedId === 'string' && suppliedId.trim()
        ? suppliedId
        : randomUUID();
      request.headers['x-request-id'] = requestId;
      response.setHeader('x-request-id', requestId);
      return requestId;
    },
    customAttributeKeys: { reqId: 'requestId' },
    autoLogging: false,
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.x-api-key',
        'headers.authorization',
        'headers.x-api-key',
        'authorization',
        'x-api-key',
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
        'body.phone',
        'body.phoneNumber',
        'body.teleBirrNumber',
        'body.phone_number',
        'body.mobile',
        'body.mobileNumber',
        'body.telephone',
        '**.authorization',
        '**.x-api-key',
        '**.phone',
        '**.phoneNumber',
        '**.teleBirrNumber',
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
