import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { seedLists } from '../../test/seed';
import { ListView } from './ListView';

const LIST_ID = '2026-12-04';

/** Adds an item through the UI, one fake second after the previous one (distinct `createdAt`). */
async function addThroughUi(user: ReturnType<typeof userEvent.setup>, name: string) {
  vi.advanceTimersByTime(1000);
  await user.type(screen.getByLabelText('Item name'), `${name}{Enter}`);
}

const itemNames = () =>
  within(screen.getByRole('list', { name: 'Items' }))
    .getAllByRole('listitem')
    .map((row) => row.textContent);

describe('ListView', () => {
  beforeEach(() => {
    // Fake only Date, so "today" is fixed but user-event's timers still run.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 18, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('says when the list is empty', () => {
    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);

    expect(screen.getByText('Nothing on this list yet')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Add an item…')).toBeInTheDocument();
  });

  it('a previous list has its own placeholder', () => {
    render(<ListView listId={LIST_ID} currentListId="2026-12-11" />);

    expect(screen.getByPlaceholderText('Add to this list…')).toBeInTheDocument();
  });

  it('adds a trimmed item at the top and clears the input', async () => {
    const user = userEvent.setup();
    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);

    await addThroughUi(user, 'Bread');
    await addThroughUi(user, '  Milk ');

    expect(await screen.findByRole('checkbox', { name: 'Milk' })).toBeInTheDocument();
    expect(itemNames()).toEqual(['Milk', 'Bread']);
    expect(screen.getByLabelText('Item name')).toHaveValue('');
    expect(screen.getByText('0 of 2 in the basket')).toBeInTheDocument();
  });

  it('adds with the + button too', async () => {
    const user = userEvent.setup();
    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);

    await user.type(screen.getByLabelText('Item name'), 'Eggs');
    await user.click(screen.getByRole('button', { name: 'Add item' }));

    expect(await screen.findByRole('checkbox', { name: 'Eggs' })).toBeInTheDocument();
  });

  it('ignores empty and whitespace-only names', async () => {
    const user = userEvent.setup();
    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);

    await user.click(screen.getByRole('button', { name: 'Add item' }));
    await user.type(screen.getByLabelText('Item name'), '   {Enter}');

    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    expect(screen.getByText('Nothing on this list yet')).toBeInTheDocument();
  });

  it('toggles an item; a checked item is struck through and keeps its position', async () => {
    const user = userEvent.setup();
    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);
    await addThroughUi(user, 'Apples');
    await addThroughUi(user, 'Butter');
    await addThroughUi(user, 'Cheese');

    const butter = await screen.findByRole('checkbox', { name: 'Butter' });
    await user.click(butter);

    expect(butter).toBeChecked();
    expect(screen.getByText('Butter')).toHaveStyle({ textDecorationLine: 'line-through' });
    expect(screen.getByText('Cheese')).not.toHaveStyle({ textDecorationLine: 'line-through' });
    expect(itemNames()).toEqual(['Cheese', 'Butter', 'Apples']);
    expect(screen.getByText('1 of 3 in the basket')).toBeInTheDocument();

    // Tapping the name (the label) toggles it too.
    await user.click(screen.getByText('Butter'));
    expect(butter).not.toBeChecked();
  });

  it('deletes an item', async () => {
    const user = userEvent.setup();
    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);
    await addThroughUi(user, 'Tea');
    await addThroughUi(user, 'Coffee');

    await user.click(await screen.findByRole('button', { name: 'Delete Tea' }));

    expect(screen.queryByRole('checkbox', { name: 'Tea' })).not.toBeInTheDocument();
    expect(itemNames()).toEqual(['Coffee']);
  });

  it('shows only the items of its own list', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ListView listId="2026-11-27" currentListId={LIST_ID} />);
    await addThroughUi(user, 'Old item');
    expect(await screen.findByRole('checkbox', { name: 'Old item' })).toBeInTheDocument();
    unmount();

    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);

    expect(screen.queryByText('Old item')).not.toBeInTheDocument();
  });

  // Dragging itself needs real layout (dnd-kit measures the rows): see ListView.browser.test.tsx.
  describe('reorder (R14)', () => {
    it('items saved before slice 11 (no sortKey) show newest first, as before', async () => {
      await seedLists({ [LIST_ID]: ['Milk', 'Bread', 'Eggs'] });
      render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);

      expect(await screen.findByRole('checkbox', { name: 'Milk' })).toBeInTheDocument();
      expect(itemNames()).toEqual(['Milk', 'Bread', 'Eggs']);
    });

    it('every row has a handle labelled with the item name, between Copy and delete', async () => {
      await seedLists({ '2026-11-28': ['Milk', 'Bread'], [LIST_ID]: [] });
      render(<ListView listId="2026-11-28" currentListId={LIST_ID} />);

      expect(await screen.findByRole('button', { name: 'Reorder Milk' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Reorder Bread' })).toBeInTheDocument();
      const [milkRow] = within(screen.getByRole('list', { name: 'Items' })).getAllByRole(
        'listitem',
      );
      const buttons = within(milkRow as HTMLElement)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label'));
      expect(buttons).toEqual(['Copy Milk to current list', 'Reorder Milk', 'Delete Milk']);
    });
  });
});
