import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import ReadingForm from '../src/components/ReadingForm.jsx';

const user = userEvent.setup();
const onSaved = vi.fn();
const onCancel = vi.fn();

// Only the network is faked. Each test says what the server replies.
function serverReplies(status, body) {
  fetch.mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

function lastRequest() {
  const [url, options] = fetch.mock.lastCall;
  return { url, method: options.method, body: JSON.parse(options.body) };
}

beforeEach(() => vi.stubGlobal('fetch', vi.fn()));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('adding a reading', () => {
  beforeEach(() => render(<ReadingForm date="2026-10-15" onSaved={onSaved} />));

  const slot = () => screen.getByLabelText('Time slot');
  const glucose = () => screen.getByLabelText('Glucose (mg/dl)');
  const save = () => user.click(screen.getByRole('button', { name: 'Save' }));

  test('sends the date, slot and value, then clears the value', async () => {
    serverReplies(201, { reading: { id: 1 } });
    await user.selectOptions(slot(), 'After lunch');
    await user.type(glucose(), '140');
    await save();

    expect(lastRequest()).toEqual({
      url: '/api/readings',
      method: 'POST',
      body: { date: '2026-10-15', slot: 'after_lunch', value: '140' },
    });
    expect(onSaved).toHaveBeenCalledOnce();
    expect(glucose().value).toBe('');
  });

  test('shows a value error on the glucose field and keeps what was typed', async () => {
    const message = 'Value must be between 40 and 600 mg/dl.';
    serverReplies(400, { error: { message, field: 'value' } });
    await user.type(glucose(), '700');
    await save();

    const error = await screen.findByText(message);
    expect(glucose().getAttribute('aria-describedby')).toBe(error.id);
    expect(glucose().value).toBe('700');
    expect(onSaved).not.toHaveBeenCalled();
  });

  test.each([
    ['daily limit', 409, { message: 'You can add only 4 readings per day.' }],
    ['future date', 400, { message: 'Date cannot be in the future.', field: 'date' }],
  ])('shows the %s error', async (_name, status, error) => {
    serverReplies(status, { error });
    await user.type(glucose(), '120');
    await save();
    expect(await screen.findByText(error.message)).toBeTruthy();
  });

  test('shows a message when the server cannot be reached', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'));
    await save();
    expect(
      await screen.findByText('Could not reach the server. Please try again.'),
    ).toBeTruthy();
  });

  test('cannot be saved twice while the first save is running', async () => {
    fetch.mockReturnValue(new Promise(() => {}));
    await save();
    const button = screen.getByRole('button', { name: 'Saving…' });
    expect(button.disabled).toBe(true);
    await user.click(button);
    expect(fetch).toHaveBeenCalledOnce();
  });
});

describe('editing a reading', () => {
  const reading = { id: 7, date: '2026-10-15', slot: 'after_dinner', value: 135 };

  beforeEach(() => render(<ReadingForm reading={reading} onSaved={onSaved} onCancel={onCancel} />));

  test('starts with the current reading and sends the change', async () => {
    serverReplies(200, { reading });
    expect(screen.getByLabelText('Date').value).toBe('2026-10-15');
    expect(screen.getByLabelText('Time slot').value).toBe('after_dinner');

    const glucose = screen.getByLabelText('Glucose (mg/dl)');
    expect(glucose.value).toBe('135');
    await user.clear(glucose);
    await user.type(glucose, '99');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(lastRequest()).toEqual({
      url: '/api/readings/7',
      method: 'PUT',
      body: { date: '2026-10-15', slot: 'after_dinner', value: '99' },
    });
    expect(onSaved).toHaveBeenCalledOnce();
  });

  test('Cancel closes the form without saving', async () => {
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(fetch).not.toHaveBeenCalled();
  });
});
