export const messages = {
  title: 'Podsumowanie roczne',
  invalidYear: 'Nieprawidłowy rok w adresie.',
  year: { previous: 'Poprzedni rok', next: 'Następny rok' },
  tableLabel: 'Podsumowanie roczne według kategorii',
  chartLabel: 'Przychody i wydatki w kolejnych miesiącach',
  category: 'Kategoria',
  total: 'Razem',
  average: 'Średnio / mies.',
  averageNote: (months: number) =>
    months === 0
      ? 'Ten rok jeszcze się nie zaczął, więc nie ma średniej.'
      : `Średnia miesięczna jest liczona z ${String(months)} ${months === 1 ? 'miesiąca' : 'miesięcy'}.`,
  sections: { income: 'Przychody', expense: 'Wydatki' },
  totalOf: { income: 'Razem przychody', expense: 'Razem wydatki' },
  balance: 'Saldo',
  monthLink: (label: string) => `Pulpit: ${label}`,
  expand: (name: string) => `Rozwiń ${name}`,
  collapse: (name: string) => `Zwiń ${name}`,
  loadError: 'Nie udało się wczytać podsumowania rocznego.',
  retry: 'Spróbuj ponownie',
  empty: {
    title: 'Brak danych w tym roku',
    body: 'Dodaj transakcje, a zobaczysz tu wydatki i przychody miesiąc po miesiącu.',
    action: 'Przejdź do transakcji',
  },
} as const;
