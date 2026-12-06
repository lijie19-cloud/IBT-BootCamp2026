import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  Max,
  IsString,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';
import { IsTeleBirrNumber } from '../../common/validators/is-telebirr-number.decorator.js';
import { IsPositiveInteger } from '../../common/validators/is-positive-integer.decorator.js';

export const DELIVERY_AREAS = ['Bole', 'Kazanchis', 'Piassa', 'Megenagna'] as const;
export type DeliveryArea = (typeof DELIVERY_AREAS)[number];

export class OrderLineDto {
  @IsPositiveInteger({ message: '$property must be a positive whole-number dish ID.' })
  dishId!: number;

  @IsInt({ message: '$property must be a whole number.' })
  @Min(1, { message: '$property must be at least 1.' })
  @Max(20, { message: '$property can be at most 20.' })
  quantity!: number;
}

export class CreateOrderDto {
  @IsInt({ message: 'Choose a restaurant using its whole-number ID.' })
  @Min(1, { message: 'Choose a restaurant from the list.' })
  restaurantId!: number;

  @IsString({ message: 'Enter your name.' })
  @Length(2, 80, { message: 'Your name must be between 2 and 80 characters.' })
  customerName!: string;

  @IsEnum(DELIVERY_AREAS, { message: 'Choose Bole, Kazanchis, Piassa, or Megenagna as your delivery area.' })
  area!: DeliveryArea;

  @IsTeleBirrNumber()
  teleBirrNumber!: string;

  @IsArray({ message: 'Add at least one dish to your order.' })
  @ArrayNotEmpty({ message: 'Add at least one dish to your order.' })
  @ArrayUnique((line: OrderLineDto) => line?.dishId, {
    message: 'Each dish can appear once; update its quantity on that line.',
  })
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  lines!: OrderLineDto[];
}
