# Product

## Background

I keep my weekly grocery list in a notes app on my phone. During the week I add things I need; in the shop I go through the list and tick off what's in the basket. Sometimes I scroll down through previous shopping trips to remind myself of things I bought before and might need again.

## Problems with the current approach

1. **No offline access.** The notes app needs a connection to start. Deep inside a shop there is often no signal, and the list won't open.
2. **Everything is on one page.** All shopping trips live in a single long note. I want to start a fresh list easily and still reach the old ones.
3. **Re-adding items is tedious.** When I see something on an old list that I need again, I have to retype it at the top of the current list. I want a one-tap "copy to current list".

## Goals

- Works fully offline, including starting the app with no network.
- Mobile-first, used one-handed in a shop. On a desktop browser it should also be comfortable to plan the week's shopping (R13).
- Very simple, minimalistic UI: the list and its items are the most important part and must be easy to read.
- Personal use only: a single user, no accounts, no backend.
- The UI is in English. Item names are typed in English or Polish, so Polish letters (ą, ć, ę, ł, ń, ó, ś, ź, ż) must display correctly, offline too.

## Glossary

| Term              | Meaning                                                                      |
| ----------------- | ---------------------------------------------------------------------------- |
| **List**          | One shopping trip's list, identified by its date (`YYYY-MM-DD`, local time). |
| **Current list**  | The newest list, i.e. the one with the latest date.                          |
| **Previous list** | Any list that is not the current list.                                       |
| **Item**          | One product on a list, e.g. "milk". It has a name and a checked state.       |
| **Checked**       | The item is already in the basket.                                           |

## Requirements

### Lists

- **R1 — Create a new list.** One tap creates a list for today's date. A list has no name; the date is its identifier.
- **R2 — One list per date.** If a list for today already exists, "new list" does not create anything; it just navigates to today's list. Multiple lists on the same date are not supported.
- **R3 — Current list = newest.** The app opens on the current list. If no list exists yet, it shows an empty state with a "new list" action.
- **R4 — Move between lists.** It's easy to move between the current list and previous lists (e.g. a history view listing all lists, newest first).
- **R5 — Previous lists are editable.** For now, previous lists support every action the current list does. (Making them read-only may come later.)
- **R17 — An unstarted list moves to today.** When the app starts or comes back to the front, if the current list's date is before today and none of its items is ticked, the list moves to today's date, with all its items in the same order. Ticking anything marks the trip as started, so the list keeps its date; if every tick is undone, it can move again. Previous lists never move. It isn't real-time: a list doesn't change date while the app is open across midnight. A link to the old date opens the moved list.

### Items

- **R6 — Add an item.** A text input adds an item to the list being viewed. New items appear at the **top** of the list. Empty or whitespace-only names are ignored. Names are trimmed before saving.
- **R7 — Tick an item.** Tapping an item toggles checked/unchecked, like a TODO list. Checked items are visibly distinct (e.g. struck through) and stay in place. A long press doesn't tick: it edits the item (R15).
- **R8 — Delete an item.** Each item can be deleted.
- **R9 — Copy an item to the current list.** On a previous list, every item has a **visible** copy button (no hover, since this is a touch-first app). Copying adds a new, unchecked item with the same name to the current list.
- **R10 — No duplicates when copying.** If the current list already contains an item with the same name, the copy does nothing and the UI shows that the item is already there (e.g. the copy button shows a "done" state). Names match when they are equal **after trimming whitespace and ignoring case** (`" Milk"` equals `"milk"`). Checked and unchecked items both count as already there.
- **R14 — Reorder items.** In the normal list view (current and previous lists), each item has a drag handle. Dragging an item by its handle moves it to a new position, and the order is saved. Dragging starts only from the handle, so scrolling and tap-to-tick work as before. It also works with the keyboard and announces moves to screen readers. New and copied items still go to the top (R6, R9). Shopping mode shows this order but has no handles.
- **R15 — Edit an item.** In the normal list view (current and previous lists), a long press on an item opens its name for editing in place. Moving the finger to scroll cancels the press, and a short tap still ticks (R7). With the keyboard, F2 on the item's checkbox does the same. Enter or tapping elsewhere saves the name, trimmed (R6); Escape cancels. An empty name keeps the old one (deleting is R8's job). The item keeps its place in the list and its checked state. Duplicates aren't checked when editing (R10 is only about copying). Shopping mode has no editing.
- **R18 — Suggestions while adding.** While I type in a list's add-item input (current or previous list), up to 5 suggestions appear below it: names of items on any list that aren't already on this list (R10's rule: trimmed, case ignored, checked items count). A suggestion matches when the typed text, trimmed, is the start of any word of the name, ignoring case and Polish accents (`zol` finds "Ser żółty"). Each name is suggested once, with the casing it had most recently, and the most recently added come first. Tapping a suggestion adds it straight away at the top (R6), clears the input and keeps the keyboard open. Enter or + still adds exactly what was typed, unless a suggestion was picked with the arrow keys. The suggestions close when the input is empty, on Escape and when the input loses focus.

### Shopping mode

- **R11 — Focused shopping mode.** The **current list** can be opened in a shopping mode for use in the shop. Previous lists have no shopping mode. It shows only the list's date, the items and how many are ticked ("2 of 6 in the basket"). Tapping an item toggles it, as in R7. There are no controls to add, delete or copy items. Rows and text are the same size as in the normal view, so as many items fit on the screen. When every item is checked, the screen says so. Unticked items come first and ticked items follow, below a small "In the basket · N" label. Each group keeps the list's order (R14). A freshly ticked item stays in place, struck through, for about a second, then slides down with a short animation (instant when the system asks for reduced motion). Ticking several items quickly moves them together, 1 s after the last tick. Unticking an item in the bottom group puts it straight back in its original place. The normal list view is unaffected: there, checked items stay in place (R7).
- **R12 — Entering and leaving.** The current list's view has a "Start shopping" button (previous lists don't). Shopping mode has a "Done" button that goes back to the normal list view. Shopping mode has its own URL, so a reload keeps you in it and the browser's back button leaves it.

### Desktop

- **R13 — Desktop layout.** On a wide screen (a desktop or laptop browser), the app shows all lists in a sidebar on the left and the selected list next to it, so switching lists is one click with no trip to the All lists screen. The sidebar has the "New list" action, marks the selected and the current list, and holds the Appearance switch. The app sits in a centred column of comfortable width, not the full screen width. Shopping mode stays a focused, full view without the sidebar. On a phone nothing changes.

### Data

- **R16 — Export and import.** The All lists screen (the sidebar on a wide screen, R13) has a "Data" section below Appearance with **Export** and **Import**. Export downloads one JSON file, `myshopmate-YYYY-MM-DD.json` (today's local date), with every list and item, including the order (R14). Import picks such a file, checks it, then asks for confirmation ("This replaces all lists on this device", with the file's list and item counts). Confirming **replaces** all lists and items on the device with the file's; it doesn't merge. Cancelling, or a file that isn't a valid export (not JSON, another app's file, a different `schemaVersion`, an item whose list isn't in the file…), changes nothing, and an invalid file shows why. The theme setting isn't part of the file. Nothing is sent anywhere (N3).

### Non-functional

- **N1 — Offline.** After the first visit the app loads and works with no network.
- **N2 — Installable.** It can be added to the phone's home screen (PWA). This also helps stop the browser from deleting stored data.
- **N3 — Local data.** All data stays in the browser. Nothing is sent anywhere.
- **N4 — Readable.** Large tap targets, good contrast, a comfortable font size on a phone.
- **N5 — Dark and light themes.** The app has a dark theme and a light theme. **Dark is the default** on first launch, whatever the phone's system setting. An "Appearance" switch (Dark / Light) on the All lists screen (in the sidebar on a wide screen, R13) changes the theme straight away, and the choice is remembered on the device. The app never flashes the wrong theme while starting.

## Future ideas (not in scope now)

- Automatic export to Google Drive and import from it. One-way only, no two-way sync.
- Read-only previous lists.
- Deleting whole lists.
- Duplicate detection while typing a new item (not only when copying).
- Keep the screen awake while shopping mode is open (Screen Wake Lock API).
