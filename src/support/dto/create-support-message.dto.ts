import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateSupportMessageDto {
  @ApiProperty({ maxLength: 2000, example: 'My delivery has not arrived.' })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  message!: string;

  @ApiPropertyOptional({ description: 'Stored with the message; never sent to the classifier.' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  customerName?: string;

  @ApiPropertyOptional({ description: 'Stored with the message; never sent to the classifier.' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;
}
