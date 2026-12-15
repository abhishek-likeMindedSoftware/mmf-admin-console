import { render, screen } from '@testing-library/react';
import { PriorityBadge, StatusBadge } from './StatusBadge';
import { statusTone } from './statusTones';

describe('StatusBadge', () => {
  it.each([
    ['LinkedByVerification', 'primary'],
    ['Delivered', 'success'],
    ['NotLinked', 'secondary'],
    ['Not linked', 'secondary'],
    ['AdditionalStepRequired', 'warning'],
    ['Locked', 'danger'],
    ['Submitted', 'info'],
    ['SomethingNew', 'secondary'],
  ])('maps %s to %s', (status, tone) => {
    expect(statusTone(status)).toBe(tone);
  });

  it('shows text, not color alone', () => {
    render(<StatusBadge status="AdditionalStepRequired" />);
    expect(screen.getByText('Additional step required')).toHaveClass('text-bg-warning');
  });

  it('labels the priority', () => {
    render(<PriorityBadge priority="High" />);
    expect(screen.getByText('High priority')).toHaveClass('text-bg-danger');
  });
});
