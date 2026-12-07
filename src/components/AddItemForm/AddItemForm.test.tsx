import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AddItemForm } from './AddItemForm';

const HISTORY = ['Mleko', 'Masło', 'Ser żółty'];

/** Renders the form with a simple prefix search over `HISTORY`. */
function renderForm(suggestFor?: (query: string) => string[]) {
  const onAdd = vi.fn();
  render(
    <AddItemForm
      onAdd={onAdd}
      variant="primary"
      placeholder="Add an item…"
      suggestFor={suggestFor}
    />,
  );
  return { onAdd, input: screen.getByLabelText('Item name') };
}

const prefixSearch = (query: string) =>
  HISTORY.filter((name) => name.toLowerCase().startsWith(query.trim().toLowerCase()));

const optionNames = () => screen.getAllByRole('option').map((option) => option.textContent);

describe('AddItemForm', () => {
  it('without suggestFor, is a plain input that adds the trimmed text', async () => {
    const user = userEvent.setup();
    const { onAdd, input } = renderForm();

    expect(input).not.toHaveAttribute('role');
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByRole('listbox', { hidden: true })).not.toBeInTheDocument();

    await user.type(input, '  Milk {Enter}');
    expect(onAdd).toHaveBeenCalledWith('Milk');
    expect(input).toHaveValue('');
  });

  it('is a collapsed combobox until something matches', async () => {
    const user = userEvent.setup();
    renderForm(prefixSearch);
    const combobox = screen.getByRole('combobox', { name: 'Item name' });

    expect(combobox).toHaveAttribute('aria-autocomplete', 'list');
    expect(combobox).toHaveAttribute('aria-expanded', 'false');
    // The (hidden) listbox exists, so `aria-controls` points at a real element.
    const listbox = document.getElementById(combobox.getAttribute('aria-controls') ?? '');
    expect(listbox).toHaveRole('listbox');
    expect(listbox).not.toBeVisible();

    await user.type(combobox, 'x');
    expect(combobox).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
  });

  it('shows matching suggestions while typing', async () => {
    const user = userEvent.setup();
    const { input } = renderForm(prefixSearch);

    await user.type(input, 'm');

    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('listbox', { name: 'Suggestions' })).toBeVisible();
    expect(optionNames()).toEqual(['Mleko', 'Masło']);
    for (const option of screen.getAllByRole('option')) {
      expect(option).toHaveAttribute('aria-selected', 'false');
    }
    expect(input).not.toHaveAttribute('aria-activedescendant');

    await user.type(input, 'l');
    expect(optionNames()).toEqual(['Mleko']);
  });

  it('closes when the input is cleared', async () => {
    const user = userEvent.setup();
    const { input } = renderForm(prefixSearch);

    await user.type(input, 'm');
    await user.clear(input);

    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
  });

  it('tapping a suggestion adds it, clears the input, closes the list and keeps focus', async () => {
    const user = userEvent.setup();
    const { onAdd, input } = renderForm(prefixSearch);

    await user.type(input, 'ma');
    await user.click(screen.getByRole('option', { name: 'Masło' }));

    expect(onAdd).toHaveBeenCalledExactlyOnceWith('Masło');
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('Enter with no active option adds exactly what was typed', async () => {
    const user = userEvent.setup();
    const { onAdd, input } = renderForm(prefixSearch);

    await user.type(input, 'Ml{Enter}');

    expect(onAdd).toHaveBeenCalledExactlyOnceWith('Ml');
    expect(input).toHaveValue('');
  });

  it('the arrow keys move the active option, wrapping, and Enter adds it', async () => {
    const user = userEvent.setup();
    const { onAdd, input } = renderForm(prefixSearch);

    await user.type(input, 'm');
    await user.keyboard('{ArrowDown}');
    const [mleko, maslo] = screen.getAllByRole('option');
    expect(mleko).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', mleko?.id);

    await user.keyboard('{ArrowDown}');
    expect(maslo).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', maslo?.id);

    await user.keyboard('{ArrowDown}');
    expect(mleko).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowUp}{Enter}');
    expect(onAdd).toHaveBeenCalledExactlyOnceWith('Masło');
    expect(input).toHaveValue('');
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('typing again drops the active option', async () => {
    const user = userEvent.setup();
    const { onAdd, input } = renderForm(prefixSearch);

    await user.type(input, 'm{ArrowDown}l');
    expect(input).not.toHaveAttribute('aria-activedescendant');

    await user.keyboard('{Enter}');
    expect(onAdd).toHaveBeenCalledWith('ml');
  });

  it('Escape closes the list without clearing the input; typing opens it again', async () => {
    const user = userEvent.setup();
    const { onAdd, input } = renderForm(prefixSearch);

    await user.type(input, 'm{ArrowDown}{Escape}');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).toHaveValue('m');

    // With the list closed, Enter adds the typed text.
    await user.keyboard('{Enter}');
    expect(onAdd).toHaveBeenCalledWith('m');

    await user.type(input, 'ma');
    expect(input).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes when focus leaves the input', async () => {
    const user = userEvent.setup();
    const { input } = renderForm(prefixSearch);

    await user.type(input, 'm');
    await user.tab();

    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
  });
});
