import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { CategoryProgressRow } from './CategoryProgressRow';

const meta = {
  title: 'Molecules/CategoryProgressRow',
  component: CategoryProgressRow,
  args: { name: 'Jedzenie dom', planned: 180000, actual: 124550 },
  decorators: [
    (Story) => (
      <div style={{ width: 560 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CategoryProgressRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('69%')).toBeInTheDocument();
    await expect(
      canvas.getByRole('progressbar', { name: 'Jedzenie dom' }),
    ).toHaveAttribute('aria-valuenow', '69');
  },
};

export const Overspent: Story = {
  args: { name: 'Paliwo', planned: 40000, actual: 52300 },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('131%')).toBeInTheDocument();
  },
};

export const NothingPlanned: Story = {
  args: { name: 'Prezenty', planned: 0, actual: 8900 },
  play: async ({ canvasElement }) => {
    // No plan means no percentage: an em dash instead.
    await expect(within(canvasElement).getByText('—')).toBeInTheDocument();
  },
};

export const VeryLongName: Story = {
  args: {
    name: 'Ubezpieczenie nieruchomości i ruchomości domowych wraz z assistance',
  },
};

export const IncomeAboveTarget: Story = {
  args: {
    name: 'Wynagrodzenie',
    planned: 1500000,
    actual: 1620000,
    type: 'income',
  },
};

export const Dark: Story = {
  args: { actual: 187000 },
  globals: { theme: 'dark' },
};
