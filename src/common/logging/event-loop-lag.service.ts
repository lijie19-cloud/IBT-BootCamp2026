import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { monitorEventLoopDelay } from 'node:perf_hooks';

@Injectable()
export class EventLoopLagService implements OnModuleInit, OnModuleDestroy {
  private readonly histogram = monitorEventLoopDelay({ resolution: 20 });
  private timer?: NodeJS.Timeout;

  constructor(private readonly logger: PinoLogger) {}

  onModuleInit(): void {
    this.histogram.enable();
    this.timer = setInterval(() => {
      this.logger.info({
        eventLoopMeanMs: Number((this.histogram.mean / 1e6).toFixed(1)),
        eventLoopP99Ms: Number((this.histogram.percentile(99) / 1e6).toFixed(1)),
      }, 'Event loop lag');
      this.histogram.reset();
    }, 10_000);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.histogram.disable();
  }
}
