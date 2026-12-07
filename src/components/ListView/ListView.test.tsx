import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { itemsCollection } from '../../data/collections';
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
    expect(screen.getByText('Butter')).toHaveStyle({ textDecoration: 'line-through' });
    expect(screen.getByText('Cheese')).not.toHaveStyle({ textDecoration: 'line-through' });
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

describe('ListView: edit an item (R15)', () => {
  /**
   * Seeds a list, shows it, and only then fakes the timers (see the timer note in AGENTS.md), so a
   * long press can be timed exactly.
   */
  async function showList(items: Parameters<typeof seedLists>[0][string]) {
    await seedLists({ [LIST_ID]: items });
    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);
    await screen.findByRole('list', { name: 'Items' });
    vi.stubGlobal('jest', { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    return userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
  }

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const rowOf = (name: string) => {
    const row = screen.getByRole('checkbox', { name }).closest('li');
    if (!row) throw new Error(`No row for ${name}`);
    return row;
  };
  const stored = (name: string) => itemsCollection.toArray.find((item) => item.name === name);

  /**
   * Holds the pointer on the item's name for `ms`, then lets go: over the name if it's still there,
   * otherwise (editing replaced it) over the row.
   */
  async function longPress(
    user: ReturnType<typeof userEvent.setup>,
    name: string,
    { ms = 500, pointer = 'MouseLeft' } = {},
  ) {
    const row = rowOf(name);
    const nameText = within(row).getByText(name);
    await user.pointer({ keys: `[${pointer}>]`, target: nameText });
    await act(() => vi.advanceTimersByTime(ms));
    await user.pointer({ keys: `[/${pointer}]`, target: nameText.isConnected ? nameText : row });
  }

  it('a long press opens the name in a focused input, caret at the end, without ticking', async () => {
    const user = await showList(['Milk', 'Bread']);

    await longPress(user, 'Milk');

    const input = screen.getByRole('textbox', { name: 'Edit Milk' });
    expect(input).toHaveValue('Milk');
    expect(input).toHaveFocus();
    expect(input).toHaveProperty('selectionStart', 4);
    expect(input).toHaveProperty('selectionEnd', 4);
    // The checkbox stays, unticked; the row's buttons are hidden while editing.
    expect(screen.getByRole('checkbox', { name: 'Milk' })).not.toBeChecked();
    expect(stored('Milk')?.checked).toBe(false);
    const row = within(rowOf('Milk'));
    expect(row.queryByRole('button')).not.toBeInTheDocument();
    // The other rows keep theirs.
    expect(screen.getByRole('button', { name: 'Delete Bread' })).toBeInTheDocument();
  });

  it('a long press on the checkbox itself opens editing too, and the click after it does not tick', async () => {
    const user = await showList(['Milk']);
    const checkbox = screen.getByRole('checkbox', { name: 'Milk' });

    await user.pointer({ keys: '[MouseLeft>]', target: checkbox });
    await act(() => vi.advanceTimersByTime(500));
    // The checkbox stays mounted while editing, so the release and its click land on it.
    await user.pointer({ keys: '[/MouseLeft]', target: checkbox });

    expect(screen.getByRole('textbox', { name: 'Edit Milk' })).toBeInTheDocument();
    expect(checkbox).not.toBeChecked();
    expect(stored('Milk')?.checked).toBe(false);
  });

  it('a press shorter than 500 ms ticks as before, and opens nothing', async () => {
    const user = await showList(['Milk']);

    await longPress(user, 'Milk', { ms: 300 });

    expect(screen.queryByRole('textbox', { name: 'Edit Milk' })).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Milk' })).toBeChecked();
  });

  it('Enter saves the trimmed name; the item keeps its id, place and checked state', async () => {
    const user = await showList(['Bread', { name: 'Milk', checked: true }, 'Eggs']);
    const id = stored('Milk')?.id;

    await longPress(user, 'Milk');
    await user.clear(screen.getByRole('textbox', { name: 'Edit Milk' }));
    await user.keyboard('  Milk 2% {Enter}');

    expect(screen.queryByRole('textbox', { name: /^Edit/ })).not.toBeInTheDocument();
    expect(itemNames()).toEqual(['Bread', 'Milk 2%', 'Eggs']);
    expect(screen.getByRole('checkbox', { name: 'Milk 2%' })).toBeChecked();
    expect(stored('Milk 2%')).toMatchObject({ id, checked: true });
    // The buttons are back.
    expect(screen.getByRole('button', { name: 'Delete Milk 2%' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reorder Milk 2%' })).toBeInTheDocument();
  });

  it('blur (tapping elsewhere) saves too', async () => {
    const user = await showList(['Milk']);

    await longPress(user, 'Milk');
    await user.type(screen.getByRole('textbox', { name: 'Edit Milk' }), ' 2%');
    await user.click(screen.getByText('0 of 1 in the basket'));

    expect(itemNames()).toEqual(['Milk 2%']);
    expect(stored('Milk 2%')).toBeDefined();
  });

  it('a change of casing only is saved, as typed', async () => {
    const user = await showList(['milk']);

    await longPress(user, 'milk');
    await user.clear(screen.getByRole('textbox', { name: 'Edit milk' }));
    await user.keyboard('Milk{Enter}');

    expect(itemNames()).toEqual(['Milk']);
  });

  it('Escape cancels: the old name stays and nothing is written', async () => {
    const user = await showList(['Milk']);
    const update = vi.spyOn(itemsCollection, 'update');

    await longPress(user, 'Milk');
    await user.type(screen.getByRole('textbox', { name: 'Edit Milk' }), ' 2%');
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('textbox', { name: /^Edit/ })).not.toBeInTheDocument();
    expect(itemNames()).toEqual(['Milk']);
    expect(update).not.toHaveBeenCalled();
  });

  it('an empty or unchanged name keeps the old one and writes nothing', async () => {
    const user = await showList(['Milk']);
    const update = vi.spyOn(itemsCollection, 'update');

    await longPress(user, 'Milk');
    await user.clear(screen.getByRole('textbox', { name: 'Edit Milk' }));
    await user.keyboard('   {Enter}');
    await longPress(user, 'Milk');
    await user.keyboard('{Enter}');

    expect(itemNames()).toEqual(['Milk']);
    expect(update).not.toHaveBeenCalled();
  });

  it('a duplicate name is allowed (R10 is only about copying)', async () => {
    const user = await showList(['Milk', 'Bread']);

    await longPress(user, 'Bread');
    await user.clear(screen.getByRole('textbox', { name: 'Edit Bread' }));
    await user.keyboard('milk{Enter}');

    expect(itemNames()).toEqual(['Milk', 'milk']);
  });

  it('a long press on another row saves the first one and edits the second', async () => {
    const user = await showList(['Milk', 'Bread']);

    await longPress(user, 'Milk');
    await user.type(screen.getByRole('textbox', { name: 'Edit Milk' }), ' 2%');
    await longPress(user, 'Bread');

    expect(stored('Milk 2%')).toBeDefined();
    expect(screen.queryByRole('textbox', { name: /Edit Milk/ })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Edit Bread' })).toHaveFocus();
  });

  it('with touch, the input is focused when the finger lifts (so iOS opens the keyboard)', async () => {
    const user = await showList(['Milk']);
    const row = rowOf('Milk');

    await user.pointer({ keys: '[TouchA>]', target: within(row).getByText('Milk') });
    await act(() => vi.advanceTimersByTime(500));
    const input = screen.getByRole('textbox', { name: 'Edit Milk' });
    expect(input).not.toHaveFocus();

    // Just the `pointerup`: user-event would add the mouse events a browser fires after a tap, but
    // not after a long press, and their mousedown would move focus by itself.
    fireEvent.pointerUp(input, { pointerType: 'touch' });
    expect(input).toHaveFocus();
    expect(screen.getByRole('checkbox', { name: 'Milk' })).not.toBeChecked();
  });

  it('with touch, the input is focused even when the finger lifts over another row', async () => {
    const user = await showList(['Milk', 'Bread']);

    await user.pointer({ keys: '[TouchA>]', target: within(rowOf('Milk')).getByText('Milk') });
    await act(() => vi.advanceTimersByTime(500));
    // Only a `pointerup` (see the test above), on the other row.
    fireEvent.pointerUp(within(rowOf('Bread')).getByText('Bread'), { pointerType: 'touch' });

    expect(screen.getByRole('textbox', { name: 'Edit Milk' })).toHaveFocus();
    expect(screen.getByRole('checkbox', { name: 'Bread' })).not.toBeChecked();
  });

  it('after F2, leaving the input for another control saves and keeps focus there', async () => {
    const user = await showList(['Milk']);

    screen.getByRole('checkbox', { name: 'Milk' }).focus();
    await user.keyboard('{F2} 2%');
    await user.click(screen.getByLabelText('Item name'));

    expect(itemNames()).toEqual(['Milk 2%']);
    expect(screen.getByLabelText('Item name')).toHaveFocus();
  });

  it('F2 on a focused checkbox edits the name; focus goes back to the checkbox after', async () => {
    const user = await showList(['Milk']);
    const checkbox = screen.getByRole('checkbox', { name: 'Milk' });
    expect(checkbox).toHaveAccessibleDescription('Long press, or press F2, to edit the name.');

    checkbox.focus();
    await user.keyboard('{F2}');
    const input = screen.getByRole('textbox', { name: 'Edit Milk' });
    expect(input).toHaveFocus();
    await user.keyboard(' 2%{Enter}');

    expect(itemNames()).toEqual(['Milk 2%']);
    expect(screen.getByRole('checkbox', { name: 'Milk 2%' })).toHaveFocus();

    await user.keyboard('{F2}{Escape}');
    expect(screen.getByRole('checkbox', { name: 'Milk 2%' })).toHaveFocus();
    expect(screen.getByRole('checkbox', { name: 'Milk 2%' })).not.toBeChecked();
  });
});

describe('ListView: suggestions while adding (R18)', () => {
  const PREVIOUS_ID = '2026-11-27';

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 18, 0));
  });
  afterEach(() => vi.useRealTimers());

  const optionNames = () => screen.queryAllByRole('option').map((option) => option.textContent);

  it('suggests names from another list and adds a tapped one at the top', async () => {
    await seedLists({ [PREVIOUS_ID]: ['Mleko', 'Masło', 'Chleb'], [LIST_ID]: ['Jajka'] });
    const user = userEvent.setup();
    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);
    await screen.findByRole('checkbox', { name: 'Jajka' });
    const input = screen.getByRole('combobox', { name: 'Item name' });

    await user.type(input, 'm');
    expect(optionNames()).toEqual(['Mleko', 'Masło']);

    await user.click(screen.getByRole('option', { name: 'Masło' }));

    expect(itemNames()).toEqual(['Masło', 'Jajka']);
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('matches without accents, at the start of any word', async () => {
    await seedLists({ [PREVIOUS_ID]: ['Ser żółty', 'Łosoś'], [LIST_ID]: [] });
    const user = userEvent.setup();
    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);
    const input = screen.getByLabelText('Item name');

    await user.type(input, 'zol');
    expect(await screen.findByRole('option', { name: 'Ser żółty' })).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, 'los');
    expect(optionNames()).toEqual(['Łosoś']);
  });

  it("doesn't suggest a name already on the list, even checked or in other casing", async () => {
    await seedLists({
      [PREVIOUS_ID]: ['Mleko', 'Masło', 'Miód'],
      [LIST_ID]: [' mleko', { name: 'MIÓD', checked: true }],
    });
    const user = userEvent.setup();
    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);
    await screen.findByRole('checkbox', { name: 'mleko' });

    await user.type(screen.getByLabelText('Item name'), 'm');

    expect(optionNames()).toEqual(['Masło']);
  });

  it('ArrowDown + Enter adds the active suggestion; Enter alone adds the typed text', async () => {
    await seedLists({ [PREVIOUS_ID]: ['Mleko'], [LIST_ID]: [] });
    const user = userEvent.setup();
    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);
    const input = screen.getByLabelText('Item name');

    await user.type(input, 'ml{ArrowDown}{Enter}');
    expect(await screen.findByRole('checkbox', { name: 'Mleko' })).toBeInTheDocument();

    await user.type(input, 'Ml{Enter}');
    expect(await screen.findByRole('checkbox', { name: 'Ml' })).toBeInTheDocument();
    expect(itemNames()).toEqual(['Ml', 'Mleko']);
  });

  it('Escape closes the suggestions and keeps the text', async () => {
    await seedLists({ [PREVIOUS_ID]: ['Mleko'], [LIST_ID]: [] });
    const user = userEvent.setup();
    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);
    const input = screen.getByLabelText('Item name');

    await user.type(input, 'ml');
    expect(optionNames()).toEqual(['Mleko']);
    await user.keyboard('{Escape}');

    expect(optionNames()).toEqual([]);
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).toHaveValue('ml');
  });

  it('works on a previous list, leaving out names on that list', async () => {
    // Seeded oldest first, a minute apart: the fake clock doesn't move by itself, and suggestions
    // are ordered by `createdAt`.
    await seedLists({ '2026-11-20': ['Mleko', 'Masło'], [PREVIOUS_ID]: ['Masło'] });
    vi.advanceTimersByTime(60_000);
    await seedLists({ [LIST_ID]: ['Mąka'] });
    const user = userEvent.setup();
    render(<ListView listId={PREVIOUS_ID} currentListId={LIST_ID} />);
    await screen.findByRole('checkbox', { name: 'Masło' });

    await user.type(screen.getByLabelText('Item name'), 'm');
    // "Mąka" is on the current list, not on this one, so it's suggested here.
    expect(optionNames()).toEqual(['Mąka', 'Mleko']);

    await user.click(screen.getByRole('option', { name: 'Mleko' }));
    expect(itemNames()[0]).toContain('Mleko');
  });

  it('with no history, suggests nothing and adds as before', async () => {
    const user = userEvent.setup();
    render(<ListView listId={LIST_ID} currentListId={LIST_ID} />);
    const input = screen.getByLabelText('Item name');

    await user.type(input, 'Milk');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(optionNames()).toEqual([]);

    await user.keyboard('{Enter}');
    expect(await screen.findByRole('checkbox', { name: 'Milk' })).toBeInTheDocument();
  });
});
