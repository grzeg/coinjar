export const messages = {
  title: 'Plan budżetu',
  invalidMonth: 'Nieprawidłowy miesiąc w adresie.',
  tabsLabel: 'Typ kategorii',
  tabs: { expense: 'Wydatki', income: 'Przychody' },
  summaryLabel: 'Podsumowanie planu',
  plannedIncome: 'Planowane przychody',
  plannedExpenses: 'Planowane wydatki',
  leftToAllocate: 'Do rozdysponowania',
  leftToAllocateCaption: 'Cel: 0 zł. Każda złotówka ma swoje zadanie.',
  table: {
    label: 'Plan według kategorii',
    category: 'Kategoria',
    planned: 'Plan',
    actual: 'Zrealizowano',
    amountLabel: (name: string) => `Plan: ${name}`,
  },
  amountInvalid: 'Podaj kwotę od zera, np. 120,50',
  copy: {
    button: (from: string) => `Kopiuj plan z: ${from}`,
    nothingToCopy: (from: string) =>
      `Plan z miesiąca ${from} jest pusty, więc nie ma czego kopiować.`,
    confirmTitle: (from: string) => `Zastąpić plan planem z: ${from}?`,
    confirmBody:
      'Obecny plan tego miesiąca zostanie nadpisany. Tej zmiany nie da się cofnąć.',
    confirm: 'Zastąp plan',
    cancel: 'Anuluj',
    done: (from: string) => `Skopiowano plan z: ${from}.`,
  },
  saveError: 'Nie udało się zapisać planu.',
  copyError: 'Nie udało się skopiować planu.',
  loadError: 'Nie udało się wczytać planu.',
  retry: 'Spróbuj ponownie',
  empty: {
    title: 'Nie masz jeszcze kategorii do zaplanowania',
    body: 'Plan składa się z kwot dla kategorii. Dodaj je najpierw.',
    action: 'Przejdź do kategorii',
  },
} as const;
