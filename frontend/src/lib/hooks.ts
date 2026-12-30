import { todayLocal } from './dates';

/** Today on this computer. Read when needed, so a page left open past midnight still agrees. */
export function useToday(): string {
  return todayLocal();
}
