import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderRoute } from '../test/renderRoute';

describe('home route (slice 2 stopgap)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 23, 30));
  });
  afterEach(() => vi.useRealTimers());

  it("creates today's list and shows it", async () => {
    renderRoute('/');

    expect(await screen.findByRole('heading', { level: 1, name: 'Fri 4 Dec' })).toBeInTheDocument();
    expect(localStorage.getItem('msm:lists')).toContain('2026-12-04');
  });

  it('keeps items when the app is opened again', async () => {
    const user = userEvent.setup();
    const first = renderRoute('/');
    await user.type(await screen.findByLabelText('Item name'), 'Milk{Enter}');
    await user.click(await screen.findByRole('checkbox', { name: 'Milk' }));
    first.unmount();

    renderRoute('/');

    expect(await screen.findByRole('checkbox', { name: 'Milk' })).toBeChecked();
  });
});
