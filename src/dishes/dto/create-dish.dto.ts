import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';
import { IsSantimAmount } from '../../common/validators/is-santim-amount.decorator.js';

export class CreateDishDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @IsSantimAmount()
  priceSantim!: number;

  @IsInt()
  @Min(1)
  restaurantId!: number;
}
