import {
  toNewTransaction,
  transactionFormSchema,
} from './transaction-form.schema';

const valid = {
  date: '2026-09-24',
  categoryId: 'c1',
  amount: '12,50',
  note: '',
};

describe('transactionFormSchema', () => {
  it('accepts a comma and a dot as the decimal separator', () => {
    expect(transactionFormSchema.safeParse(valid).success).toBe(true);
    expect(
      transactionFormSchema.safeParse({ ...valid, amount: '12.50' }).success,
    ).toBe(true);
    expect(
      transactionFormSchema.safeParse({ ...valid, amount: '1 234,5' }).success,
    ).toBe(true);
  });

  it.each([
    ['', 'Podaj kwotę'],
    ['abc', 'Podaj kwotę większą od zera, np. 12,50'],
    ['0', 'Podaj kwotę większą od zera, np. 12,50'],
    ['-5', 'Podaj kwotę większą od zera, np. 12,50'],
    ['1,234', 'Podaj kwotę większą od zera, np. 12,50'],
  ])('rejects the amount %j with a Polish message', (amount, message) => {
    const result = transactionFormSchema.safeParse({ ...valid, amount });
    expect(result.error?.issues.map((i) => i.message)).toContain(message);
  });

  it('requires a category and a real date', () => {
    const result = transactionFormSchema.safeParse({
      ...valid,
      categoryId: '',
      date: '2026-02-30',
    });
    expect(result.error?.issues.map((i) => i.message)).toEqual([
      'Podaj poprawną datę',
      'Wybierz kategorię',
    ]);
  });

  it('limits the note to 200 characters', () => {
    expect(
      transactionFormSchema.safeParse({ ...valid, note: 'x'.repeat(201) })
        .success,
    ).toBe(false);
  });
});

describe('toNewTransaction', () => {
  it('converts złoty text to integer grosze and drops an empty note', () => {
    expect(toNewTransaction(valid)).toEqual({
      date: '2026-09-24',
      amount: 1250,
      categoryId: 'c1',
    });
  });

  it('keeps a note', () => {
    expect(
      toNewTransaction({ ...valid, amount: '0,99', note: 'Chleb' }),
    ).toMatchObject({
      amount: 99,
      note: 'Chleb',
    });
  });
});
