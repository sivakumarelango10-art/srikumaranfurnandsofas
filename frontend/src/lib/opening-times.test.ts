import { describe, expect, it } from 'vitest';
import { clock, openNow } from './opening-times';

describe('clock', () => {
  it.each([['09:00', '9 am'], ['20:30', '8:30 pm'], ['12:00', '12 pm'], ['00:05', '12:05 am']])('%s is %s', (time, text) => {
    expect(clock(time)).toBe(text);
  });
});

describe('openNow', () => {
  // 26 December 2026 is a Saturday. India is 5 hours 30 minutes ahead of UTC.
  it.each([
    ['2026-12-26T03:29:00Z', 6, 'Closed now. Opens today at 9 am'],
    ['2026-12-26T03:30:00Z', 6, 'Open now, until 10 pm'],
    ['2026-12-26T16:29:00Z', 6, 'Open now, until 10 pm'],
    ['2026-12-26T16:30:00Z', 6, 'Closed now. Opens tomorrow at 9 am'],
    ['2026-12-26T18:30:00Z', 0, 'Closed now. Opens today at 9 am'], // already Sunday in India
  ])('at %s', (moment, today, text) => {
    expect(openNow(new Date(moment))).toEqual({ today, text });
  });
});
