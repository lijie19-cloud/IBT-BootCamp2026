import { describe, expect, it } from 'vitest';
import { canTransition, TRANSITIONS } from './transitions.js';
import type { OrderStatus } from './order.types.js';

// Five candidate destinations per active state, including both terminal outcomes.
const cases: [OrderStatus, OrderStatus, boolean][] = [
  ['PENDING', 'CONFIRMED', true], ['PENDING', 'PREPARING', false],
  ['PENDING', 'READY', false], ['PENDING', 'ON_THE_WAY', false], ['PENDING', 'CANCELLED', true],
  ['CONFIRMED', 'CONFIRMED', false], ['CONFIRMED', 'PREPARING', true],
  ['CONFIRMED', 'READY', false], ['CONFIRMED', 'ON_THE_WAY', false], ['CONFIRMED', 'CANCELLED', false],
  ['PREPARING', 'CONFIRMED', false], ['PREPARING', 'PREPARING', false],
  ['PREPARING', 'READY', true], ['PREPARING', 'ON_THE_WAY', false], ['PREPARING', 'CANCELLED', false],
  ['READY', 'CONFIRMED', false], ['READY', 'PREPARING', false],
  ['READY', 'READY', false], ['READY', 'ON_THE_WAY', true], ['READY', 'CANCELLED', false],
  ['ON_THE_WAY', 'CONFIRMED', false], ['ON_THE_WAY', 'PREPARING', false],
  ['ON_THE_WAY', 'READY', false], ['ON_THE_WAY', 'ON_THE_WAY', false], ['ON_THE_WAY', 'DELIVERED', true],
];

describe('order transitions', () => {
  it.each(cases)('%s → %s is %s', (from, to, allowed) => {
    expect(canTransition(from, to)).toBe(allowed);
  });

  it('has exactly six edges and two terminal states', () => {
    expect(Object.values(TRANSITIONS).flat()).toHaveLength(6);
    expect(TRANSITIONS.DELIVERED).toEqual([]);
    expect(TRANSITIONS.CANCELLED).toEqual([]);
  });
});
