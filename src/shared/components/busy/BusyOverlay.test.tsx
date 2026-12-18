import { act, render, screen } from '@testing-library/react';
import { BusyOverlay } from './BusyOverlay';

const LABEL = 'Loading, please wait';
const overlay = (container: HTMLElement) => container.querySelector('.mmf-busy');

describe('BusyOverlay', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('does not show for work that finishes before the delay', () => {
    const { container, rerender } = render(<BusyOverlay active label={LABEL} showDelayMs={300} />);
    act(() => vi.advanceTimersByTime(200));
    rerender(<BusyOverlay active={false} label={LABEL} showDelayMs={300} />);
    act(() => vi.advanceTimersByTime(500));

    expect(overlay(container)).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });

  it('shows the brand and announces the label after the delay', () => {
    const { container } = render(
      <BusyOverlay active label={LABEL} showDelayMs={300} brand={<span>Brand</span>} />,
    );
    act(() => vi.advanceTimersByTime(300));

    expect(overlay(container)).not.toBeNull();
    expect(screen.getByText('Brand')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(LABEL);
  });

  it('stays up for the minimum time once shown', () => {
    const props = { label: LABEL, showDelayMs: 300, minVisibleMs: 400 };
    const { container, rerender } = render(<BusyOverlay active {...props} />);
    act(() => vi.advanceTimersByTime(300));
    rerender(<BusyOverlay active={false} {...props} />);

    act(() => vi.advanceTimersByTime(200));
    expect(overlay(container)).not.toBeNull();

    act(() => vi.advanceTimersByTime(200));
    expect(overlay(container)).toBeNull();
  });
});
