import MenuItem from '@mui/material/MenuItem';
import type { FieldValues } from 'react-hook-form';
import { FormTextField, type FormTextFieldProps } from './FormTextField';

export interface FormSelectOption {
  value: string;
  label: string;
}

export type FormSelectProps<T extends FieldValues> = Omit<
  FormTextFieldProps<T>,
  'select' | 'children'
> & { options: readonly FormSelectOption[] };

/** A MUI select (native `<select>` semantics via TextField) bound to React Hook Form. */
export function FormSelect<T extends FieldValues>({
  options,
  ...props
}: FormSelectProps<T>) {
  return (
    <FormTextField {...props} select>
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </FormTextField>
  );
}
