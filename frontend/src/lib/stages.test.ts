import { describe, expect, it } from 'vitest';
import { isLate } from './stages';

describe('late deals', () => {
  const today = '2026-11-20';

  it('is late only for open deals past their close date', () => {
    expect(isLate({ stage: 'proposal', closeDate: '2026-11-19' }, today)).toBe(true);
    expect(isLate({ stage: 'proposal', closeDate: today }, today)).toBe(false);
    expect(isLate({ stage: 'won', closeDate: '2026-01-01' }, today)).toBe(false);
    expect(isLate({ stage: 'lost', closeDate: '2026-01-01' }, today)).toBe(false);
    expect(isLate({ stage: 'won', closeDate: '2026-11-19' }, today)).toBe(false);
  });
});
