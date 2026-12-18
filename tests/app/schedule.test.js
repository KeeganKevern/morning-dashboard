import { describe, expect, it } from 'vitest';
import { CLOCK_AT_MS, PHOTO_PRELOAD_LEAD_MS, REFRESH_SLOTS, SLOTS, nextBeat, refreshSkew } from '../../app/utils/schedule.js';

const MINUTE = 60 * 1000;

// Every second of the minute (as ms) that a widget changes on, with its name
const changesInAMinute = () => [
  ...Object.entries(SLOTS).flatMap(([name, { every, at }]) =>
    Array.from({ length: MINUTE / every }, (_, k) => ({ name, at: (at + k * every) % MINUTE }))),
  { name: 'clock', at: CLOCK_AT_MS }
].sort((a, b) => a.at - b.at);

describe('widget change times', () => {
  it('repeat a whole number of times a minute, so each lands on the same second every minute', () => {
    for (const [name, { every }] of Object.entries(SLOTS)) expect(MINUTE % every, name).toBe(0);
  });

  it('never put two changes in the same second, the clock included', () => {
    const seconds = changesInAMinute().map(c => c.at / 1000);
    expect(new Set(seconds).size).toBe(seconds.length);
  });

  it('keep every change at least 2 seconds from the next, so each fade finishes first', () => {
    const list = changesInAMinute();
    list.forEach((c, i) => {
      const next = list[(i + 1) % list.length];
      const gap = (next.at - c.at + MINUTE) % MINUTE;
      expect(gap, `${c.name} to ${next.name}`).toBeGreaterThanOrEqual(2000);
    });
  });

  it('download the next photo before its swap, not on a change second of another widget', () => {
    const preloadAt = (SLOTS.photo.at - PHOTO_PRELOAD_LEAD_MS + MINUTE) % MINUTE;
    expect(preloadAt).toBeGreaterThanOrEqual(0);
    expect(PHOTO_PRELOAD_LEAD_MS).toBeLessThan(SLOTS.photo.every);
  });
});

describe('nextBeat', () => {
  const at = 3000;
  const every = 10000;

  it('finds the next beat after the time given', () => {
    expect(nextBeat(12000, every, at)).toBe(13000);
    expect(nextBeat(2000, every, at)).toBe(3000);
    expect(nextBeat(59999, every, at)).toBe(63000);
  });

  it('moves on to the following beat when the time is exactly on one', () => {
    expect(nextBeat(13000, every, at)).toBe(23000);
  });

  it('keeps the second of the minute, whatever the minute', () => {
    const start = Date.UTC(2026, 11, 18, 4, 55, 41);
    const beat = nextBeat(start, SLOTS.calendar.every, SLOTS.calendar.at);
    expect(new Date(beat).getUTCSeconds()).toBe(48);
  });
});

describe('data refresh skew', () => {
  it('gives each polled source its own slot, 2 s apart', () => {
    const slots = Object.values(REFRESH_SLOTS);
    expect(new Set(slots).size).toBe(slots.length);
    expect(refreshSkew('/api/weather')).toBe(0);
    expect(refreshSkew('/api/tasks')).toBe(2000);
    expect(refreshSkew('/api/projects')).toBe(18000);
  });

  it('has no skew for a source it does not know', () => {
    expect(refreshSkew('/api/other')).toBe(0);
  });
});
