import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { paginate, PaginationQuery } from './pagination.js';

describe('pagination', () => {
  it('counts filtered rows before slicing', () => {
    const query = Object.assign(new PaginationQuery(), { limit: 2, offset: 1 });
    expect(paginate(['a', 'b', 'c', 'd'], query)).toEqual({
      data: ['b', 'c'], total: 4, limit: 2, offset: 1,
    });
  });

  it('returns an empty page beyond the end', () => {
    const query = Object.assign(new PaginationQuery(), { offset: 20 });
    expect(paginate(['a'], query)).toEqual({ data: [], total: 1, limit: 10, offset: 20 });
  });
});
