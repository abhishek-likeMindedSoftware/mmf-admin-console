import { act, render, screen } from '@testing-library/react';
import { BusyIndicator } from './BusyIndicator';
import { BusyProvider } from './BusyProvider';

describe('BusyProvider', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('shows the one loader while a BusyIndicator is on the page, with its label', () => {
    const { container, rerender } = render(
      <BusyProvider>
        <BusyIndicator label="Loading the claim" />
      </BusyProvider>,
    );
    act(() => vi.advanceTimersByTime(300));

    expect(container.ownerDocument.querySelectorAll('.mmf-busy')).toHaveLength(1);
    expect(screen.getByRole('status')).toHaveTextContent('Loading the claim');

    rerender(<BusyProvider>{null}</BusyProvider>);
    act(() => vi.advanceTimersByTime(400));
    expect(container.ownerDocument.querySelector('.mmf-busy')).toBeNull();
  });

  it('shows one loader for the app busy flag and an indicator together', () => {
    const { container } = render(
      <BusyProvider busy>
        <BusyIndicator />
      </BusyProvider>,
    );
    act(() => vi.advanceTimersByTime(300));

    expect(container.ownerDocument.querySelectorAll('.mmf-busy')).toHaveLength(1);
  });
});
