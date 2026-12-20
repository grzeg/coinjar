import TextField, { type TextFieldProps } from '@mui/material/TextField';
import {
  useController,
  type FieldValues,
  type UseControllerProps,
} from 'react-hook-form';

export type FormTextFieldProps<T extends FieldValues> = UseControllerProps<T> &
  Omit<
    TextFieldProps,
    'name' | 'value' | 'defaultValue' | 'onChange' | 'onBlur'
  >;

/** MUI TextField bound to React Hook Form; the validation message becomes the helper text. */
export function FormTextField<T extends FieldValues>({
  name,
  control,
  rules,
  defaultValue,
  shouldUnregister,
  disabled,
  helperText,
  ...props
}: FormTextFieldProps<T>) {
  const {
    field: { ref, ...field },
    fieldState,
  } = useController({
    name,
    control,
    rules,
    defaultValue,
    shouldUnregister,
    disabled,
  });

  return (
    <TextField
      {...props}
      {...field}
      // Lets React Hook Form focus the first invalid field on submit.
      inputRef={ref}
      disabled={disabled}
      error={fieldState.invalid}
      helperText={fieldState.error?.message ?? helperText}
    />
  );
}
