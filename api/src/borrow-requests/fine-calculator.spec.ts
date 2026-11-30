import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  it('returns zero when the book is returned on time', () => {
    const dueDate = new Date('2026-11-10T09:00:00.000Z');
    const returnDate = new Date('2026-11-10T08:30:00.000Z');

    expect(calculateFine(dueDate, returnDate, 10)).toBe(0);
  });

  it('charges the daily rate for every late day', () => {
    const dueDate = new Date('2026-11-10T09:00:00.000Z');
    const returnDate = new Date('2026-11-13T09:00:00.000Z');

    expect(calculateFine(dueDate, returnDate, 10)).toBe(30);
  });

  it('counts a started day as a full day', () => {
    const dueDate = new Date('2026-11-10T09:00:00.000Z');
    const returnDate = new Date('2026-11-11T10:00:00.000Z');

    expect(calculateFine(dueDate, returnDate, 2.5)).toBe(5);
  });
});
