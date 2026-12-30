import { addDays, type CalendarDate, daysBetween } from './dates';
import { formatDate, relativeDay } from './format';

export type FollowUpStatus = 'overdue' | 'due_soon' | 'later' | 'done';

/** Due soon from today to 7 days ahead, overdue from the day after its date, until done (A5). */
export function followUpStatus(
  a: { followUpOn: CalendarDate | null; done: boolean },
  today: CalendarDate,
): FollowUpStatus | null {
  if (!a.followUpOn) return null;
  if (a.done) return 'done';
  if (a.followUpOn < today) return 'overdue';
  if (a.followUpOn <= addDays(today, 7)) return 'due_soon';
  return 'later';
}

/** How a follow-up date reads: "Today", "Tomorrow", "3 days overdue", or the date. */
export function followUpLabel(date: CalendarDate, today: CalendarDate, done = false): string {
  const days = daysBetween(today, date);
  if (!done && days < 0) return `${-days} ${-days === 1 ? 'day' : 'days'} overdue`;
  return relativeDay(date, today) ?? formatDate(date, today);
}
