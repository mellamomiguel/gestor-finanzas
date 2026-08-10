import { render, screen } from '@testing-library/react-native';

import { MoneyAmount } from '@/src/components/ui';

describe('MoneyAmount', () => {
  it('renders Spanish currency formatting for integer cents', async () => {
    await render(<MoneyAmount cents={3250} />);
    expect(screen.getByText(/32,50/)).toBeTruthy();
  });
});
