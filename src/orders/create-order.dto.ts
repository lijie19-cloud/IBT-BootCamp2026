import { IsIn, IsInt, IsOptional, IsString, Matches, Min } from "class-validator";
import { DELIVERY_AREAS } from "./order.types";

export class CreateOrderDto {
  @IsString()
  customer!: string;

  @IsIn([...DELIVERY_AREAS])
  area!: (typeof DELIVERY_AREAS)[number];

  @IsInt()
  @Min(0)
  totalSantim!: number;

  @IsOptional()
  @IsString()
  @Matches(/^\+251\d{9}$/)
  teleBirrPhone?: string;
}
