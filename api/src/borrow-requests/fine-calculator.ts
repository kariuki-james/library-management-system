const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

function toDate(value: Date | string): Date {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new RangeError('calculateFine received an invalid date');
  }

  return date;
}

/**
 * Calculate the fine for a late return.
 *
 * A return on or before the due date is free. Every started day after the due
 * date is charged at `ratePerDay`, so a return one hour late counts as one day.
 * The result is rounded to two decimal places to keep it currency-friendly.
 */
export function calculateFine(
  dueDate: Date | string,
  returnDate: Date | string,
  ratePerDay: number,
): number {
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0) {
    throw new RangeError('ratePerDay must be a non-negative number');
  }

  const due = toDate(dueDate);
  const returned = toDate(returnDate);
  const overdueMilliseconds = returned.getTime() - due.getTime();

  if (overdueMilliseconds <= 0) {
    return 0;
  }

  const lateDays = Math.ceil(overdueMilliseconds / MILLISECONDS_PER_DAY);
  return Math.round(lateDays * ratePerDay * 100) / 100;
}

export default calculateFine;
