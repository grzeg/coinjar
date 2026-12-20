import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useForm } from 'react-hook-form';
import { expect, userEvent, within } from 'storybook/test';
import { FormSelect } from './FormSelect';
import { FormTextField } from './FormTextField';

interface Values {
  name: string;
  type: string;
}

// The stories render the two fields inside a tiny form with one required rule.
function DemoForm({ defaultName = '' }: { defaultName?: string }) {
  const { control, handleSubmit } = useForm<Values>({
    defaultValues: { name: defaultName, type: 'expense' },
  });
  return (
    <Stack
      component="form"
      noValidate
      spacing={2}
      sx={{ width: 280 }}
      onSubmit={(event) => void handleSubmit(() => undefined)(event)}
    >
      <FormTextField
        control={control}
        name="name"
        label="Nazwa"
        rules={{ required: 'Podaj nazwę' }}
      />
      <FormSelect
        control={control}
        name="type"
        label="Typ"
        options={[
          { value: 'expense', label: 'Wydatek' },
          { value: 'income', label: 'Przychód' },
        ]}
      />
      <Button type="submit" variant="contained">
        Zapisz
      </Button>
    </Stack>
  );
}

const meta = {
  title: 'Molecules/FormFields',
  component: DemoForm,
} satisfies Meta<typeof DemoForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ShowsValidationMessage: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Zapisz' }));
    await expect(await canvas.findByText('Podaj nazwę')).toBeInTheDocument();
  },
};

export const Filled: Story = { args: { defaultName: 'Jedzenie dom' } };

export const Dark: Story = { globals: { theme: 'dark' } };
