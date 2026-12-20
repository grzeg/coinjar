import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { ProgressBar } from './ProgressBar';

const meta = {
  title: 'Atoms/ProgressBar',
  component: ProgressBar,
  args: { ratio: 0.5, label: 'Jedzenie dom' },
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ProgressBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const bar = within(canvasElement).getByRole('progressbar', {
      name: 'Jedzenie dom',
    });
    await expect(bar).toHaveAttribute('aria-valuenow', '50');
  },
};

export const Full: Story = { args: { ratio: 1 } };

export const OverTheLimit: Story = {
  args: { ratio: 1.35 },
  play: async ({ canvasElement }) => {
    // The bar is clamped to 100% but turns red.
    const bar = within(canvasElement).getByRole('progressbar');
    await expect(bar).toHaveAttribute('aria-valuenow', '100');
    await expect(bar).toHaveClass('MuiLinearProgress-colorError');
  },
};

export const NothingPlanned: Story = { args: { ratio: null } };

export const IncomeAboveTarget: Story = {
  args: { ratio: 1.2, overLimitIsBad: false, label: 'Wynagrodzenie' },
};

export const Dark: Story = {
  args: { ratio: 0.72 },
  globals: { theme: 'dark' },
};
