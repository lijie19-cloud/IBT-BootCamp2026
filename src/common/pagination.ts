import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export interface Page<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

export class PaginationQuery {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset = 0;
}

export function paginate<T>(rows: T[], query: PaginationQuery): Page<T> {
  const { limit, offset } = query;
  return { data: rows.slice(offset, offset + limit), total: rows.length, limit, offset };
}
