import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { EditOffcanvas } from './EditOffcanvas';

function Harness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Edit contact
      </button>
      <EditOffcanvas open={open} title="Edit contact" onClose={() => setOpen(false)}>
        <label htmlFor="phone">Mobile phone</label>
        <input id="phone" />
      </EditOffcanvas>
    </>
  );
}

describe('EditOffcanvas', () => {
  it('traps focus, closes on Escape and returns focus to the opener', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Edit contact' });

    await user.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'Edit contact' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();

    await user.tab();
    expect(screen.getByLabelText('Mobile phone')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });
});
