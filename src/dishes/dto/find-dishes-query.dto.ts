import { Transform } from 'class-transformer';
import { ArrayUnique, IsArray, IsIn, IsInt, IsOptional, Min } from 'class-validator';
import { PaginationQuery } from '../../common/pagination.js';

const splitValues = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.split(',').map((item) => item.trim()).filter(Boolean).map(Number) : value;

export class FindDishesQuery extends PaginationQuery {
  @IsOptional()
  @Transform(splitValues)
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  restaurantId?: number[];

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.split(',').map((item) => item.trim()) : value)
  @IsArray()
  @ArrayUnique()
  @IsIn(['id', 'name', 'priceSantim', 'restaurantId'], { each: true })
  fields?: string[];
}
