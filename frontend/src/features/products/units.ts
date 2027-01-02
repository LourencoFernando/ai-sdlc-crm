import type { Price, Unit } from '../../api/products';
import { formatPrice } from '../../lib/prices';

export const UNIT_LABEL: Record<Unit, string> = {
  each: 'Each',
  hour: 'Per hour',
  day: 'Per day',
  month: 'Per month',
  year: 'Per year',
  user_month: 'Per user per month',
  user_year: 'Per user per year',
};

/** `USD 49.50 per user per month`: how a price reads outside the table (R8). */
export const priceWithUnit = ({ unitPriceCents, unit }: Price): string =>
  `${formatPrice(unitPriceCents)} ${UNIT_LABEL[unit].toLowerCase()}`;
