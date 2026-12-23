import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service.js';
import { Public } from './auth/public.decorator.js';

@Controller()
@ApiTags('system')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  @Public()
  @SkipThrottle()
  @ApiOperation({ summary: 'Check API health' })
  health(): { status: 'ok' } {
    return { status: 'ok' };
  }

  @Get()
  @ApiOperation({ summary: 'Return the sample greeting' })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('slow')
  @ApiOperation({ summary: 'Run a deliberately slow service call' })
  @ApiResponse({ status: 200, description: 'The service delay completed.' })
  @ApiResponse({ status: 401, description: 'A valid bearer token is required.' })
  @ApiResponse({ status: 403, description: 'The authenticated user lacks permission.' })
  @ApiResponse({ status: 408, description: 'The service call exceeded five seconds.' })
  @ApiResponse({ status: 500, description: 'An unexpected server error occurred.' })
  getSlow(): Promise<string> {
    return this.appService.getSlow();
  }

}
