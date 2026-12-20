import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MonthSwitcher } from './MonthSwitcher';

describe('MonthSwitcher', () => {
  it('shows the label and reports clicks', async () => {
    const user = userEvent.setup();
    const onPrevious = vi.fn();
    const onNext = vi.fn();
    render(
      <MonthSwitcher
        label="wrzesień 2026"
        previousLabel="Poprzedni miesiąc"
        nextLabel="Następny miesiąc"
        onPrevious={onPrevious}
        onNext={onNext}
      />,
    );

    expect(screen.getByText('wrzesień 2026')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Poprzedni miesiąc' }));
    await user.click(screen.getByRole('button', { name: 'Następny miesiąc' }));

    expect(onPrevious).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
