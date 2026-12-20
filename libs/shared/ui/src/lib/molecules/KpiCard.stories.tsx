import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { formatPLN } from '@coinjar/shared-util';
import { normalizeSpace } from '../testing/normalize-space';
import { KpiCard } from './KpiCard';

const meta = {
  title: 'Molecules/KpiCard',
  component: KpiCard,
  args: { title: 'Jeszcze do wydania', grosze: 1323682 },
} satisfies Meta<typeof KpiCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const card = within(canvasElement).getByRole('region', {
      name: 'Jeszcze do wydania',
    });
    await expect(
      within(card).getByText(normalizeSpace(formatPLN(1323682))),
    ).toBeInTheDocument();
  },
};

export const IncomeWithCaption: Story = {
  args: {
    title: 'Przychody',
    grosze: 2058926,
    tone: 'income',
    caption: 'z planowanych 20 100,00 zł',
  },
};

export const OverspentBalance: Story = {
  args: {
    title: 'Pozostało do rozdysponowania',
    grosze: -125000,
    tone: 'signed',
  },
};

export const NonMoneyFigure: Story = {
  args: { title: 'Dni do końca miesiąca', grosze: undefined, valueText: '7' },
};

export const LongTitle: Story = {
  args: {
    title:
      'Średnio dostępne dziennie do końca bieżącego miesiąca rozliczeniowego',
    grosze: 189097,
  },
};

export const Dark: Story = {
  args: {
    title: 'Wydatki',
    grosze: 735244,
    tone: 'expense',
    caption: '36% przychodów',
  },
  globals: { theme: 'dark' },
};
