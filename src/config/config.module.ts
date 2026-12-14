import { Global, Module } from '@nestjs/common';
import { APP_CONFIG, appConfig } from './configuration.js';

@Global()
@Module({ providers: [{ provide: APP_CONFIG, useValue: appConfig }], exports: [APP_CONFIG] })
export class AppConfigModule {}
