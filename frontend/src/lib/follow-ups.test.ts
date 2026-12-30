import { describe, expect, it } from 'vitest';
import { followUpLabel, followUpStatus } from './follow-ups';

describe('follow-ups', () => {
  const today = '2026-11-20';

  it('is due soon from today to 7 days ahead', () => {
    expect(followUpStatus({ followUpOn: today, done: false }, today)).toBe('due_soon');
    expect(followUpStatus({ followUpOn: '2026-11-27', done: false }, today)).toBe('due_soon');
    expect(followUpStatus({ followUpOn: '2026-11-28', done: false }, today)).toBe('later');
  });

  it('is overdue from the day after the date, until done', () => {
    expect(followUpStatus({ followUpOn: '2026-11-19', done: false }, today)).toBe('overdue');
    expect(followUpStatus({ followUpOn: '2026-11-19', done: true }, today)).toBe('done');
    expect(followUpStatus({ followUpOn: null, done: false }, today)).toBeNull();
  });

  it('handles month and year ends', () => {
    expect(followUpStatus({ followUpOn: '2027-01-03', done: false }, '2026-12-27')).toBe('due_soon');
    expect(followUpStatus({ followUpOn: '2026-11-30', done: false }, '2026-12-01')).toBe('overdue');
  });

  it('says Tomorrow and 3 days overdue', () => {
    expect(followUpLabel('2026-11-17', '2026-11-20')).toBe('3 days overdue');
    expect(followUpLabel('2026-11-19', '2026-11-20')).toBe('1 day overdue');
    expect(followUpLabel('2026-11-17', '2026-11-20', true)).toBe('Nov 17');
    expect(followUpLabel('2026-12-01', '2026-11-30')).toBe('Tomorrow');
  });
});
