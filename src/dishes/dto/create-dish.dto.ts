import { IsInt, IsNotEmpty, IsString, Min, MaxLength } from 'class-validator';

export class CreateDishDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @IsInt()
  @Min(1)
  priceSantim!: number;

  @IsInt()
  @Min(1)
  restaurantId!: number;
}
