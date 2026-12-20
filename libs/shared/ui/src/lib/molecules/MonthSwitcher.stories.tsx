import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { MonthSwitcher } from './MonthSwitcher';

const meta = {
  title: 'Molecules/MonthSwitcher',
  component: MonthSwitcher,
  args: {
    label: 'wrzesień 2026',
    previousLabel: 'Poprzedni miesiąc',
    nextLabel: 'Następny miesiąc',
    onPrevious: fn(),
    onNext: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ width: 220 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MonthSwitcher>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      canvas.getByRole('button', { name: 'Następny miesiąc' }),
    );
    await userEvent.click(
      canvas.getByRole('button', { name: 'Poprzedni miesiąc' }),
    );

    await expect(args.onNext).toHaveBeenCalledTimes(1);
    await expect(args.onPrevious).toHaveBeenCalledTimes(1);
  },
};

export const Dark: Story = { globals: { theme: 'dark' } };
