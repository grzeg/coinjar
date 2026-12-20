import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { formatPLN } from '@coinjar/shared-util';
import { normalizeSpace } from '../testing/normalize-space';
import { MoneyText } from './MoneyText';

const meta = {
  title: 'Atoms/MoneyText',
  component: MoneyText,
  args: { grosze: 123456 },
  argTypes: {
    tone: {
      control: 'radio',
      options: ['neutral', 'income', 'expense', 'signed'],
    },
  },
} satisfies Meta<typeof MoneyText>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    // Expected text is built with formatPLN: the thousands separator is a non-breaking space.
    await expect(
      within(canvasElement).getByText(normalizeSpace(formatPLN(123456))),
    ).toBeInTheDocument();
  },
};

export const Income: Story = { args: { tone: 'income', bold: true } };

export const Expense: Story = { args: { tone: 'expense' } };

export const OverspentDifference: Story = {
  args: { grosze: -45000, tone: 'signed' },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(normalizeSpace(formatPLN(-45000))),
    ).toBeInTheDocument();
  },
};

export const Zero: Story = { args: { grosze: 0 } };

export const VeryLarge: Story = { args: { grosze: 123456789012 } };

export const Dark: Story = {
  args: { tone: 'income', bold: true },
  globals: { theme: 'dark' },
};
