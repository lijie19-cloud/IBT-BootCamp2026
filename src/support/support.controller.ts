import { Body, Controller, Get, NotFoundException, Param, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/public.decorator.js';
import { CreateSupportMessageDto } from './dto/create-support-message.dto.js';
import { SupportService } from './support.service.js';

@Controller('support-messages')
@ApiTags('support')
export class SupportController {
  constructor(private readonly support: SupportService) {}

  @Public()
  @Post()
  @ApiOperation({ summary: 'Submit a support message for asynchronous triage' })
  @ApiCreatedResponse({ description: 'Accepted immediately with a manual-review fallback while classification runs.' })
  async create(@Body() body: CreateSupportMessageDto) {
    const record = await this.support.create(body);
    return { id: record.id, status: record.status, triage: record.triage, createdAt: record.createdAt };
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Read a support message and its latest triage result' })
  async find(@Param('id') id: string) {
    const record = await this.support.find(id);
    if (!record) throw new NotFoundException('Support message not found');
    return { id: record.id, status: record.status, triage: record.triage, createdAt: record.createdAt };
  }
}
