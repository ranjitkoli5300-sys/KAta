import { describe, it, expect } from '@jest/globals';
import { calculateBookingTotal, formatCurrency } from '../../utils/money.js';

describe('Monetary Decimal Calculation Utility (TDD)', () => {
  it('multiplies ticketPrice by integer tickets without floating-point errors', () => {
    // In JS IEEE-754 float: 19.99 * 7 === 139.92999999999998
    const total = calculateBookingTotal('19.99', 7);
    expect(total.toFixed(2)).toBe('139.93');
    expect(formatCurrency(total)).toBe('139.93');
  });

  it('handles 64.99 * 3 accurately', () => {
    const total = calculateBookingTotal(64.99, 3);
    expect(total.toFixed(2)).toBe('194.97');
  });
});
