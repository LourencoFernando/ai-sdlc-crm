import { compareNames } from '../common/names';

/** Contacts are listed by last name, then first name. */
export const byLastName = (
  a: { lastName: string; firstName: string },
  b: { lastName: string; firstName: string },
): number => compareNames(a.lastName, b.lastName) || compareNames(a.firstName, b.firstName);
