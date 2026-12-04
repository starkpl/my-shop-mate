import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { itemsCollection, listsCollection } from '../../data/collections';
import { renderRoute } from '../../test/renderRoute';
import { seedLists } from '../../test/seed';
import { setViewportWidth } from '../../test/viewport';

// Lets a test hold `replaceAllData` until it says so, to see the dialog while the import runs.
const importGate = vi.hoisted(() => ({ wait: Promise.resolve() }));
vi.mock('../../data/backup', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../data/backup')>();
  return {
    ...actual,
    replaceAllData: async (...args: Parameters<typeof actual.replaceAllData>) => {
      await importGate.wait;
      return actual.replaceAllData(...args);
    },
  };
});

const listIds = () => listsCollection.toArray.map((list) => list.id).sort();
const itemNames = () => itemsCollection.toArray.map((item) => item.name).sort();

/** Everything that's stored, to check that nothing changed. */
const storedData = () => [localStorage.getItem('msm:lists'), localStorage.getItem('msm:items')];

/** A valid export file with one list of two items. */
const exportFile = (overrides: Record<string, unknown> = {}) => ({
  app: 'myshopmate',
  schemaVersion: 1,
  exportedAt: '2026-12-05T10:00:00.000Z',
  lists: [{ id: '2026-10-10', createdAt: '2026-10-10T08:00:00.000Z' }],
  items: [
    {
      id: 'i1',
      listId: '2026-10-10',
      name: 'Imported milk',
      checked: false,
      createdAt: '2026-10-10T09:00:00.000Z',
      sortKey: 1,
    },
    {
      id: 'i2',
      listId: '2026-10-10',
      name: 'Imported tea',
      checked: true,
      createdAt: '2026-10-10T09:01:00.000Z',
      sortKey: 0,
    },
  ],
  ...overrides,
});

const jsonFile = (content: unknown, name = 'myshopmate-2026-12-05.json') =>
  new File([typeof content === 'string' ? content : JSON.stringify(content)], name, {
    type: 'application/json',
  });

const dataSection = async () => within(await screen.findByRole('region', { name: 'Data' }));

/** Picks a file with the Import button's file input. */
async function pickFile(user: ReturnType<typeof userEvent.setup>, file: File) {
  const section = await dataSection();
  await user.upload(section.getByLabelText('Import file'), file);
}

describe('Data section: export and import (R16)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 5, 10, 0));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('sits on All lists, below Appearance, with Export and Import buttons', async () => {
    renderRoute('/lists');

    const section = await dataSection();
    expect(section.getByRole('button', { name: 'Export' })).toBeInTheDocument();
    expect(section.getByRole('button', { name: 'Import' })).toBeInTheDocument();
    const appearance = screen.getByRole('region', { name: 'Appearance' });
    const data = screen.getByRole('region', { name: 'Data' });
    expect(appearance.compareDocumentPosition(data)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('Export downloads a file with every list and item', async () => {
    const user = userEvent.setup();
    let blob: Blob | undefined;
    vi.spyOn(URL, 'createObjectURL').mockImplementation((object) => {
      blob = object as Blob;
      return 'blob:export';
    });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await seedLists({ '2026-12-04': ['Milk', { name: 'Tea', checked: true }], '2026-11-28': [] });
    renderRoute('/lists');

    await user.click((await dataSection()).getByRole('button', { name: 'Export' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Exported 2 lists and 2 items.');
    expect(click).toHaveBeenCalledOnce();
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe('myshopmate-2026-12-05.json');
    expect(link.href).toBe('blob:export');
    const file = JSON.parse((await blob?.text()) ?? '');
    expect(file).toMatchObject({ app: 'myshopmate', schemaVersion: 1 });
    expect(file.lists.map((list: { id: string }) => list.id)).toEqual(['2026-12-04', '2026-11-28']);
    expect(file.items.map((item: { name: string }) => item.name).sort()).toEqual(['Milk', 'Tea']);
  });

  it('Import asks for confirmation, then replaces all data', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': ['Old milk'] });
    renderRoute('/lists');

    await pickFile(user, jsonFile(exportFile()));

    const dialog = await screen.findByRole('dialog', { name: 'Replace all lists?' });
    expect(dialog).toHaveAccessibleDescription(
      'This replaces all lists on this device with the 1 list and 2 items in myshopmate-2026-12-05.json. It can’t be undone.',
    );
    // Rendered outside the section (a portal), so a hidden wrapper can't hide an open dialog.
    expect(screen.getByRole('region', { name: 'Data' })).not.toContainElement(dialog);
    // Nothing changes before the user confirms.
    expect(listIds()).toEqual(['2026-12-04']);
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();

    await user.click(within(dialog).getByRole('button', { name: 'Replace' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Imported 1 list and 2 items.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(listIds()).toEqual(['2026-10-10']);
    expect(itemNames()).toEqual(['Imported milk', 'Imported tea']);
    expect(await screen.findByRole('link', { name: /Sat 10 Oct/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Fri 4 Dec/ })).not.toBeInTheDocument();
  });

  it('while the import runs, the dialog stays open and its buttons are locked', async () => {
    const user = userEvent.setup();
    let release = () => {};
    importGate.wait = new Promise((resolve) => (release = resolve));
    renderRoute('/lists');

    await pickFile(user, jsonFile(exportFile()));
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Replace' }));

    expect(dialog.getByRole('button', { name: 'Replace' })).toBeDisabled();
    expect(dialog.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    // Escape fires `cancel` on a modal dialog; it's refused while importing.
    const escape = new Event('cancel', { cancelable: true });
    fireEvent(screen.getByRole('dialog'), escape);
    expect(escape.defaultPrevented).toBe(true);

    release();

    expect(await screen.findByRole('status')).toHaveTextContent('Imported 1 list and 2 items.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    importGate.wait = Promise.resolve();
  });

  it('cancelling the confirmation changes nothing', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': ['Old milk'] });
    const before = storedData();
    renderRoute('/lists');

    await pickFile(user, jsonFile(exportFile()));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(storedData()).toEqual(before);
    expect(listIds()).toEqual(['2026-12-04']);
    expect(itemNames()).toEqual(['Old milk']);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('closing the dialog another way (Escape) changes nothing', async () => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': ['Old milk'] });
    const before = storedData();
    renderRoute('/lists');

    await pickFile(user, jsonFile(exportFile()));
    const dialog = await screen.findByRole('dialog');
    // The browser closes a modal dialog on Escape and fires `close`.
    (dialog as HTMLDialogElement).close();

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(storedData()).toEqual(before);
  });

  it.each([
    ['a file that is not JSON', '{ "app": ', "This file isn't valid JSON."],
    ['another app’s file', { app: 'notes', lists: [] }, "This isn't a MyShopMate export file."],
    [
      'a wrong schemaVersion',
      exportFile({ schemaVersion: 2 }),
      'This file comes from a different version of MyShopMate and can’t be imported.',
    ],
    [
      'a dangling listId',
      exportFile({
        lists: [{ id: '2026-10-11', createdAt: '2026-10-11T08:00:00.000Z' }],
      }),
      "Item 1 belongs to a list that isn't in the file.",
    ],
  ])('%s shows an error and changes nothing', async (_, content, reason) => {
    const user = userEvent.setup();
    await seedLists({ '2026-12-04': ['Old milk'] });
    const before = storedData();
    renderRoute('/lists');

    await pickFile(user, jsonFile(content, 'backup.json'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      `Can’t import backup.json. ${reason} Nothing was changed.`,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(storedData()).toEqual(before);
  });

  it('a new pick replaces an old error', async () => {
    const user = userEvent.setup();
    renderRoute('/lists');

    await pickFile(user, jsonFile('nope'));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await pickFile(user, jsonFile(exportFile()));

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('works on an empty device: the imported lists appear', async () => {
    const user = userEvent.setup();
    renderRoute('/lists');

    await pickFile(user, jsonFile(exportFile()));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Replace' }),
    );

    expect(await screen.findByRole('link', { name: /Sat 10 Oct/ })).toBeInTheDocument();
    expect(listIds()).toEqual(['2026-10-10']);
  });

  describe('on a wide screen', () => {
    beforeEach(() => setViewportWidth(1280));

    it('is in the sidebar, once, and an import opens All lists', async () => {
      const user = userEvent.setup();
      await seedLists({ '2026-12-04': ['Old milk'] });
      const { router } = renderRoute('/lists/2026-12-04');
      const sidebar = within(await screen.findByRole('complementary', { name: 'Lists' }));

      expect(screen.getAllByRole('region', { name: 'Data' })).toHaveLength(1);
      await user.upload(
        within(sidebar.getByRole('region', { name: 'Data' })).getByLabelText('Import file'),
        jsonFile(exportFile()),
      );
      await user.click(
        within(await screen.findByRole('dialog')).getByRole('button', { name: 'Replace' }),
      );

      await waitFor(() => expect(router.state.location.pathname).toBe('/lists'));
      expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Pick a list');
      expect(sidebar.getByRole('link', { name: /Sat 10 Oct/ })).toBeInTheDocument();
      expect(sidebar.getByRole('status')).toHaveTextContent('Imported 1 list and 2 items.');
    });
  });
});
