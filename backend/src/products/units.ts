/** What a price covers (R8). The frontend has the wording for each. */
export const UNITS = ['each', 'hour', 'day', 'month', 'year', 'user_month', 'user_year'] as const;

export type Unit = (typeof UNITS)[number];
