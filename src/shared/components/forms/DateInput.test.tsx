import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { formatTypedUsDate, isoToUsDate, usDateToIso } from '../../format/dates';
import { DateField } from './DateField';

describe('mm/dd/yyyy dates', () => {
  it('converts between mm/dd/yyyy and yyyy-mm-dd', () => {
    expect(isoToUsDate('2009-06-02')).toBe('06/02/2009');
    expect(usDateToIso('06/02/2009')).toBe('2009-06-02');
    expect(usDateToIso('02/30/2009')).toBeNull();
    expect(usDateToIso('6/2/2009')).toBeNull();
    expect(usDateToIso('06/02/09')).toBeNull();
  });

  it('adds the slashes while typing and carries extra digits on', () => {
    expect(formatTypedUsDate('06022009')).toBe('06/02/2009');
    expect(formatTypedUsDate('060')).toBe('06/0');
    expect(formatTypedUsDate('12/152')).toBe('12/15/2');
    expect(formatTypedUsDate('6/2/2009')).toBe('06/02/2009');
    expect(formatTypedUsDate('06/02/20091')).toBe('06/02/2009');
    expect(formatTypedUsDate('ab')).toBe('');
  });
});

function Harness({ initial = '' }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <DateField label="Date of birth" value={value} onChange={setValue} />
      <output aria-label="Stored value">{value}</output>
      <button type="button" onClick={() => setValue('')}>
        Clear
      </button>
    </>
  );
}

describe('DateField', () => {
  it('shows a stored date as mm/dd/yyyy', () => {
    render(<Harness initial="2009-06-02" />);
    expect(screen.getByLabelText('Date of birth')).toHaveValue('06/02/2009');
    expect(screen.getByLabelText('Date of birth')).toHaveAttribute('placeholder', 'mm/dd/yyyy');
  });

  it('stores yyyy-mm-dd once the typed date is complete, and the text until then', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByLabelText('Date of birth');

    await user.type(input, '0602');
    expect(input).toHaveValue('06/02');
    expect(screen.getByLabelText('Stored value')).toHaveTextContent('06/02');

    await user.type(input, '2009');
    expect(input).toHaveValue('06/02/2009');
    expect(screen.getByLabelText('Stored value')).toHaveTextContent('2009-06-02');
  });

  it('follows a value changed from outside, such as a reset', async () => {
    const user = userEvent.setup();
    render(<Harness initial="2009-06-02" />);
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByLabelText('Date of birth')).toHaveValue('');
  });

  it('has a named calendar button', () => {
    render(<Harness />);
    expect(screen.getByRole('button', { name: 'Choose a date' })).toBeInTheDocument();
  });
});
