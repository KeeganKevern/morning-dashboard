import { describe, expect, it } from 'vitest';
import { LIT, clockDigits, clockLayout, segmentShapes } from '../../app/utils/sevenSegment.js';

describe('seven-segment clock', () => {
  it('splits a time into four 24-hour digits, with leading zeros', () => {
    expect(clockDigits(new Date(2026, 11, 5, 7, 48))).toEqual([0, 7, 4, 8]);
    expect(clockDigits(new Date(2026, 11, 5, 0, 5))).toEqual([0, 0, 0, 5]);
    expect(clockDigits(new Date(2026, 11, 5, 23, 59))).toEqual([2, 3, 5, 9]);
  });

  it('lights the right segments', () => {
    expect(LIT).toHaveLength(10);
    expect([...LIT[1]].sort().join('')).toBe('bc');
    expect([...LIT[7]].sort().join('')).toBe('abc');
    expect([...LIT[8]].sort().join('')).toBe('abcdefg');
  });

  it('keeps every segment inside the digit, and every digit inside the clock', () => {
    const points = Object.values(segmentShapes()).flat();
    const widest = Math.max(...points.map(p => p[0]));
    const layout = clockLayout();
    expect(Math.min(...points.flat())).toBeGreaterThanOrEqual(0);
    expect(Math.max(...points.map(p => p[1]))).toBeLessThanOrEqual(layout.height);
    expect(layout.digits.at(-1) + widest).toBeLessThanOrEqual(layout.width);
  });
});
