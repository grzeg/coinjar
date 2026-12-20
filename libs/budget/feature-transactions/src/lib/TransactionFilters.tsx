import type { TransactionFilters as Filters } from '@coinjar/budget-state';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import type { CategoryOption } from './category-options';
import { messages } from './messages';

interface TransactionFiltersProps {
  filters: Filters;
  categoryOptions: readonly CategoryOption[];
  onChange: (patch: Partial<Filters>) => void;
  onReset: () => void;
}

export function TransactionFilters({
  filters,
  categoryOptions,
  onChange,
  onReset,
}: TransactionFiltersProps) {
  return (
    <Stack
      component="section"
      aria-label={messages.filters.label}
      direction="row"
      useFlexGap
      sx={{ flexWrap: 'wrap', gap: 2, alignItems: 'center' }}
    >
      <ToggleButtonGroup
        exclusive
        size="small"
        aria-label={messages.filters.type}
        value={filters.type}
        onChange={(_event, value: Filters['type'] | null) => {
          // Clicking the selected button yields null: keep the current value.
          if (value) onChange({ type: value });
        }}
      >
        <ToggleButton value="all">{messages.filters.all}</ToggleButton>
        <ToggleButton value="income">{messages.filters.income}</ToggleButton>
        <ToggleButton value="expense">{messages.filters.expense}</ToggleButton>
      </ToggleButtonGroup>

      <TextField
        select
        label={messages.filters.category}
        value={filters.categoryId}
        onChange={(event) => onChange({ categoryId: event.target.value })}
        sx={{ minWidth: 240 }}
      >
        <MenuItem value="all">{messages.filters.allCategories}</MenuItem>
        {categoryOptions.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        type="search"
        label={messages.filters.text}
        placeholder={messages.filters.textHint}
        value={filters.text}
        onChange={(event) => onChange({ text: event.target.value })}
        sx={{ minWidth: 240, flex: '1 1 240px' }}
      />

      <Button onClick={onReset}>{messages.filters.reset}</Button>
    </Stack>
  );
}
