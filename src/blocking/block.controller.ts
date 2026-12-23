import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/public.decorator.js';
import { Worker } from 'node:worker_threads';

@Controller('block')
@ApiTags('system')
@Public()
export class BlockController {
  @Get('blocking')
  @ApiOperation({ summary: 'Run a blocking local diagnostic' })
  blocking(@Query('ms') value?: string): { elapsedMs: number } {
    const duration = parseDuration(value);
    const start = performance.now();
    while (performance.now() - start < duration) {
      // Deliberately block the event loop for the lag demonstration.
    }
    return { elapsedMs: Math.round(performance.now() - start) };
  }

  @Get('worker')
  @ApiOperation({ summary: 'Run a worker-thread local diagnostic' })
  runInWorker(@Query('ms') value?: string): Promise<{ elapsedMs: number }> {
    const duration = parseDuration(value);
    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL('./csv.worker.js', import.meta.url), {
        workerData: { duration },
      });
      worker.once('message', resolve);
      worker.once('error', reject);
      worker.once('exit', (code) => {
        if (code !== 0) reject(new Error(`CSV worker exited with code ${code}`));
      });
    });
  }
}

function parseDuration(value?: string): number {
  const parsed = Number(value ?? 1000);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10_000) {
    throw new BadRequestException('ms must be an integer from 1 to 10000');
  }
  return parsed;
}
