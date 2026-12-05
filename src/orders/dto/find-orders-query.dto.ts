import { Transform, Type } from 'class-transformer';
import { ArrayUnique, IsArray, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { ORDER_STATUSES } from '../order.types.js';
import type { OrderStatus } from '../order.types.js';

const splitValues = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.split(',').map((item) => item.trim()).filter(Boolean) : value;

export class FindOrdersQuery {
  @IsOptional()
  @Transform(splitValues)
  @IsArray()
  @ArrayUnique()
  @IsIn(ORDER_STATUSES, { each: true })
  status?: OrderStatus[];

  @IsOptional()
  @Transform(splitValues)
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  area?: string[];

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset = 0;

  @IsOptional()
  @IsIn(['id', '-id', 'totalSantim', '-totalSantim', 'restaurantId', '-restaurantId', 'status', '-status', 'area', '-area'])
  sort: string = 'id';
}
