import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsNumber, IsString, Max, MaxLength, Min } from 'class-validator';
import { TRIAGE_CATEGORIES, type TriageCategory } from '../../ai/ai.types.js';

export class TriageResultDto {
  @ApiProperty({ enum: TRIAGE_CATEGORIES, description: 'Fallback is other when classification fails.' })
  @IsIn(TRIAGE_CATEGORIES)
  category!: TriageCategory;

  @ApiProperty({ minimum: 0, maximum: 1 })
  @IsNumber()
  @Min(0)
  @Max(1)
  confidence!: number;

  @ApiProperty({ maxLength: 240 })
  @IsString()
  @MaxLength(240)
  reason!: string;

  @ApiProperty({ description: 'True when malformed output, provider failure, or invalid category triggered the manual-review fallback.' })
  @IsBoolean()
  fallback!: boolean;
}
