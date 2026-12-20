import type {
  BudgetPlanEntry,
  Category,
  Transaction,
} from '@coinjar/shared-domain';
import { addMonths, daysInMonth, toMonthKey } from '@coinjar/shared-util';

export interface SeedData {
  categories: Category[];
  transactions: Transaction[];
  plan: BudgetPlanEntry[];
}

// Structure follows CLAUDE.md section 13 (sample data, no personal data).
const INCOME = [
  'Wynagrodzenie',
  'Nadgodziny',
  'Świadczenia socjalne',
  'Odsetki bankowe',
  'Sprzedaż (Allegro itp.)',
  '800+',
  'Premie bankowe',
  'Prezenty',
  'Inne przychody',
];

const EXPENSES: Record<string, string[]> = {
  Jedzenie: [
    'Jedzenie dom',
    'Jedzenie na mieście',
    'Słodycze',
    'Alkohol',
    'Kawa',
  ],
  Dom: [
    'Prąd',
    'Woda',
    'Śmieci',
    'Gaz',
    'Konserwacja i naprawy',
    'Wyposażenie domu',
    'Ubezpieczenie nieruchomości',
    'Narzędzia',
    'Ogród',
    'Inne',
  ],
  Transport: [
    'Paliwo',
    'Przeglądy i naprawy',
    'Części',
    'Ubezpieczenie auta',
    'Wysyłki paczek',
    'Bilety komunikacji',
    'Autostrada',
    'Parking',
    'Myjnia',
    'Inne',
  ],
  Telekomunikacja: ['Telefon', 'Internet', 'Serwisy streamingowe', 'Inne'],
  'Opieka zdrowotna': ['Lekarz', 'Badania', 'Lekarstwa', 'Inne'],
  Ubranie: ['Dorośli', 'Dzieci'],
  Higiena: [
    'Kosmetyki',
    'Środki czystości',
    'Fryzjer',
    'Kosmetyczka',
    'Soczewki kontaktowe',
    'Inne',
  ],
  Dzieci: [
    'Pampersy',
    'Kosmetyki',
    'Prezenty',
    'Zabawki / gry',
    'Przedszkole — wyżywienie',
    'Zajęcia dodatkowe',
    'Wycieczki',
    'Inne',
  ],
  'Rozrywka / Hobby': [
    'Akwarium',
    'Zwierzęta',
    'Książki',
    'Kino / koncerty',
    'Szycie',
    'Paznokcie',
    'Wakacje / turystyka',
    'Inne',
  ],
  'Inne wydatki': [
    'Dobroczynność',
    'Prezenty',
    'Sprzęt RTV',
    'Oprogramowanie',
    'Edukacja / szkolenia',
    'Usługi',
    'Artykuły biurowe',
    'Inne',
  ],
  'Spłata długów': ['Kredyt / pożyczka'],
  'Budowanie oszczędności': [
    'PPK',
    'Obligacje',
    'Złoto',
    'Poduszka finansowa',
    'Lokaty',
    'Inne',
  ],
  'Wydatki służbowe': ['Wydatki służbowe'],
  Kościół: ['Ofiara', 'Opłaty okolicznościowe', 'Fundusz remontowy', 'Inne'],
  Podatki: ['Podatek od nieruchomości', 'Inne'],
};

// Planned amounts in grosze for a few leaves; the rest get no plan entry.
// Key: "Parent/Leaf" for expenses, "Leaf" for income.
const PLANNED: Record<string, number> = {
  Wynagrodzenie: 1850000,
  '800+': 160000,
  'Świadczenia socjalne': 0,
  'Jedzenie/Jedzenie dom': 180000,
  'Jedzenie/Jedzenie na mieście': 40000,
  'Jedzenie/Kawa': 8000,
  'Dom/Prąd': 25000,
  'Dom/Woda': 9000,
  'Dom/Gaz': 12000,
  'Transport/Paliwo': 40000,
  'Transport/Ubezpieczenie auta': 15000,
  'Telekomunikacja/Telefon': 6000,
  'Telekomunikacja/Internet': 6500,
  'Telekomunikacja/Serwisy streamingowe': 5000,
  'Opieka zdrowotna/Lekarstwa': 10000,
  'Higiena/Środki czystości': 12000,
  'Dzieci/Przedszkole — wyżywienie': 30000,
  'Rozrywka / Hobby/Kino / koncerty': 8000,
  'Spłata długów/Kredyt / pożyczka': 150000,
  'Budowanie oszczędności/Poduszka finansowa': 100000,
};

// Typical spending per leaf: [min, max] in grosze, how many times a month.
const SPENDING: Record<string, { range: [number, number]; times: number }> = {
  'Jedzenie/Jedzenie dom': { range: [2500, 21000], times: 7 },
  'Jedzenie/Jedzenie na mieście': { range: [2800, 9500], times: 3 },
  'Jedzenie/Kawa': { range: [1200, 2200], times: 3 },
  'Transport/Paliwo': { range: [18000, 29000], times: 2 },
  'Higiena/Środki czystości': { range: [2200, 6500], times: 1 },
  'Opieka zdrowotna/Lekarstwa': { range: [1800, 9500], times: 1 },
  'Rozrywka / Hobby/Kino / koncerty': { range: [4500, 9000], times: 1 },
};

/** Deterministic UUID (valid v4 shape) so seeds, tests and screenshots repeat. */
function seededId(n: number): string {
  return `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`;
}

/** Small deterministic PRNG (mulberry32). */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildCategories(): Category[] {
  let next = 1;
  const categories: Category[] = [];
  const add = (
    name: string,
    type: Category['type'],
    parentId: string | null,
    order: number,
  ): Category => {
    const category: Category = {
      id: seededId(next++),
      name,
      type,
      parentId,
      order,
      archived: false,
    };
    categories.push(category);
    return category;
  };

  INCOME.forEach((name, index) => add(name, 'income', null, index));
  Object.entries(EXPENSES).forEach(([parentName, leaves], parentIndex) => {
    const parent = add(
      parentName,
      'expense',
      null,
      INCOME.length + parentIndex,
    );
    leaves.forEach((leaf, leafIndex) =>
      add(leaf, 'expense', parent.id, leafIndex),
    );
  });
  return categories;
}

/**
 * Sample data for the mock API: categories, a plan and ~40 transactions
 * for the current and the previous month. Same `today` gives the same data.
 */
export function createSeed(today: Date): SeedData {
  const categories = buildCategories();
  const parentName = new Map(categories.map((c) => [c.id, c.name]));
  const leafKey = (category: Category) =>
    category.parentId === null
      ? category.name
      : `${parentName.get(category.parentId) ?? ''}/${category.name}`;
  const byKey = new Map(categories.map((c) => [leafKey(c), c]));

  const currentMonth = toMonthKey(today);
  const months = [addMonths(currentMonth, -1), currentMonth];
  const random = createRandom(2026);

  const plan: BudgetPlanEntry[] = [];
  const transactions: Transaction[] = [];
  let nextTransactionId = 1000;

  for (const month of months) {
    for (const [key, planned] of Object.entries(PLANNED)) {
      const category = byKey.get(key);
      if (category && planned > 0) {
        plan.push({ month, categoryId: category.id, planned });
      }
    }

    // In the current month nothing is dated after "today".
    const lastDay =
      month === currentMonth ? today.getDate() : daysInMonth(month);
    const dateOf = (day: number) =>
      `${month}-${String(Math.min(day, lastDay)).padStart(2, '0')}`;

    const salary = byKey.get('Wynagrodzenie');
    if (salary) {
      transactions.push({
        id: seededId(nextTransactionId++),
        date: dateOf(10),
        amount: 1850000 + Math.floor(random() * 20000),
        categoryId: salary.id,
        note: 'Wypłata',
      });
    }

    for (const [key, { range, times }] of Object.entries(SPENDING)) {
      const category = byKey.get(key);
      if (!category) continue;
      for (let i = 0; i < times; i++) {
        const [min, max] = range;
        transactions.push({
          id: seededId(nextTransactionId++),
          // Spread over the days that already happened in that month.
          date: dateOf(1 + Math.floor(random() * lastDay)),
          amount: min + Math.floor(random() * (max - min + 1)),
          categoryId: category.id,
        });
      }
    }
  }

  transactions.sort(
    (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id),
  );
  return { categories, transactions, plan };
}
