import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { IsSantimAmount } from '../../common/validators/is-santim-amount.decorator.js';

export class UpdateDishDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsSantimAmount()
  priceSantim?: number;
}
