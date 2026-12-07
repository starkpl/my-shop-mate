# Design

The visual design lives in a **Claude Design canvas** (an artifact on claude.ai), not in this repo.

- **Canvas:** https://claude.ai/artifact/VSEAMmGTdLTcwcyrFRZHQz
- **Artifact slug:** `e6459673-46eb-40a8-b26d-526fb2e7ce2f`
- **Status:** approved by the owner (2026-12-04). Build the UI from it. Later changes to the canvas will be noted here.
- **Desktop:** the canvas has mobile artboards only. Slice 9 (R13) built the desktop layout from the tokens and existing components: a 300 px sidebar on `--color-surface` with `--color-border` edges, the selected list filled with `--color-accent-soft` / `--color-on-accent-soft`, the current list marked with the same "Current" badge as All lists, and the Appearance switch at the bottom (wrapped below its label). A desktop artboard may be added afterwards from what was built.
- **Shopping mode rows** were made the same size as the normal view's on 2026-12-04 (D-26), in code and on the Shopping artboard: 56 px rows, 17 px text at weight 400, a 24 px checkbox, and a 16 px card with 16 px side margins.
- **Shopping mode divider:** the "In the basket · N" label between unticked and ticked items (R11, slice 10) isn't on the Shopping artboard. As built: a row inside the list card, 13 px / 600 uppercase with 0.06em letter-spacing in `--color-text-muted` (the eyebrow style), 16 px side padding (lined up with the checkboxes), with `--color-divider` lines above and below. The canvas may be updated afterwards.
- **Drag handle:** the reorder handle (R14, slice 11) isn't on the canvas. As built: a six-dot grip icon (20 px, `--color-text-checked`, like the other icon buttons) in a 44 × 56 px button between the name (or Copy / "On list") and delete, with a `grab` cursor. The row being dragged gets a `--color-surface` background and a 2 px inset `--color-accent` outline (inset, because the list card clips its rows), and the other rows slide out of its way (no animation with reduced motion). The canvas may be updated afterwards.
- **Appearance switch** (N5, slice 6) is built as on the History artboard: a segmented control at the bottom of the screen (after the last list on a long one), the selected segment in `--color-inverse` / `--color-on-inverse`. It's also shown when there are no lists.
- **Data section:** the Export / Import section (R16, slice 8) isn't on the canvas. As built: below the Appearance switch, in the same layout (the "Data" label at 15 px / 600 in `--color-text-muted` on the left, the buttons on the right; on a wide screen, in the sidebar, the buttons wrap below the label). Export and Import are outline buttons like the header's "New list" (44 px, 1.5 px `--color-text` border, `--radius-small`, 15 px / 600, an 18 px arrow icon). Below them, a result line at 15 px: success in `--color-text-muted`, and an error in `--color-text` with a 3 px `--color-accent` bar on its left (there's no error colour token). The confirmation is a native `<dialog>`: a card at most 360 px wide, 24 px padding, `--color-surface`, a `--color-border` border, `--radius-card`, a 22 px heading, the text in `--color-text-muted`, and Cancel (outline) and Replace (accent, filled) on the right. The backdrop is `--color-bg` at 80 %. The canvas may be updated afterwards.
- **Editing an item:** editing in place (R15, slice 12) isn't on the canvas. As built: the checkbox stays where it is, and the name is replaced by an input that runs from 8 px after the checkbox to 12 px before the row's right edge (Copy / "On list", the handle and delete are hidden while editing, so at 375 px the input is about 280 px wide). The input has `AddItemForm`'s look at a smaller height: 44 px tall in the 56 px row, 12 px side padding, a 1.5 px `--color-border-input` border, `--radius-input` (14 px), a `--color-surface` background, `--color-text` and the name's 17 px. Focused, it gets the global accent focus ring. The row's height doesn't change. The label has `user-select: none` and `-webkit-touch-callout: none`, so a long press doesn't select the name. The canvas may be updated afterwards.
- **Suggestions:** the autocomplete card under the add-item input (R18, slice 14) isn't on the canvas. As built: a card directly under the input (6 px gap), exactly the input's width (the + button stays clear), positioned absolutely so it overlays the summary line and the list instead of pushing them down (`z-index: 10`). The card is `--color-surface` with a 1 px `--color-border` edge and `--radius-card` (16 px), no shadow (there's no shadow token). Rows are at least 48 px tall with 12 px / 16 px padding, the name's 17 px Inter at weight 400 in `--color-text` (a long name wraps), with 1 px `--color-divider` lines between rows. The option picked with the arrow keys is filled with `--color-accent-soft` / `--color-on-accent-soft`, like "On list". The matched word start isn't bold (kept simple). The same in both themes and on the desktop pane. In the dark theme the card has the same surface as the list card under it, so its border is what separates them. The canvas may be updated afterwards.

[product.md](product.md) is the source of truth for **behaviour**. The canvas is the source of truth for **look and layout**. If they disagree, product.md wins: flag the mismatch instead of copying it into code.

## Screens on the canvas

| Artboard file              | Screen                                                             | Route                       |
| -------------------------- | ------------------------------------------------------------------ | --------------------------- |
| `project/Main.dc.html`     | Current list, with the "Start shopping" button (interactive)       | `/lists/$listId` (current)  |
| `project/Previous.dc.html` | Previous list with Copy / "On list" buttons (interactive)          | `/lists/$listId` (previous) |
| `project/History.dc.html`  | All lists, newest first, with the Appearance (Dark / Light) switch | `/lists`                    |
| `project/Empty.dc.html`    | No lists yet                                                       | `/` with no data            |
| `project/Shopping.dc.html` | Shopping mode: tick only, progress bar (interactive)               | `/lists/$listId/shop`       |

The canvas has two **pages**: **Dark (default)** and **Light**. Each screen is one file with a `theme` prop (`dark` by default), mirroring how a component in code reads CSS variables. The Light page holds thin wrappers (`MainLight.dc.html`, `PreviousLight.dc.html`, …) that import the same screen with `theme="light"`. Edit a screen once and both pages update. Each screen file has a `THEMES` object that must match the token table below.

`project/canvas.json` is the index: it lists every artboard, its page and its position.

### Differences in code

Where the code deliberately differs from the canvas:

- **"Today" label.** The Main screen's eyebrow reads "Current list · Today" and the Previous screen's link to the current list reads "Today". The current list is the newest one, which isn't always today's (R3), and a "Today" label went stale when the installed app stayed open overnight (PR #10). The code shows "Current list" and "Current" instead.
- **Copy / "On list" button height.** The Previous screen draws them 40 px tall. The code makes them 44 px, the minimum touch target (N4).
- **Hint under the add form on a previous list.** The Previous screen shows "Tap Copy to add an item to today's list." The code keeps the same "x of y in the basket" line as the current list (it would also say "today", see above).
- **"Start shopping" position.** The Main screen pins it to the bottom of a fixed-height phone. In code it sits at the bottom of a short list and stays in view (`position: sticky`) while a long list scrolls under it.
- **Shopping mode empty state** isn't on the canvas. An empty list shows a short muted line under the header ("Nothing on this list yet. Tap Done and add some items first.") with no progress bar.
- **App icon** isn't on the canvas. A placeholder: an accent check mark on a dark tile (`public/favicon.svg`, the dark `--color-bg` and `--color-accent`). The PNGs are rendered from it with `npm run icons`.
- **Not-found and error screens** aren't on the canvas. They reuse the Empty screen's centred layout, without the icon.

## Design tokens

These are kept here so sessions that can't open the canvas can still build the UI. When the canvas changes, update this table and `src/styles/tokens.css`. **Dark is the default theme** (N5, D-17).

| Token                    | Dark (default) | Light     | Use                                                               |
| ------------------------ | -------------- | --------- | ----------------------------------------------------------------- |
| `--color-bg`             | `#121413`      | `#F6F6F2` | App background                                                    |
| `--color-surface`        | `#1B1E1C`      | `#FFFFFF` | List card, inputs, segmented control                              |
| `--color-text`           | `#ECEEEA`      | `#1B1F1D` | Primary text, outlined buttons                                    |
| `--color-text-muted`     | `#A6ABA6`      | `#5C615D` | Secondary text (counts, hints, section labels)                    |
| `--color-text-checked`   | `#8C928C`      | `#6B706C` | Checked item (with line-through), icon buttons, chevrons          |
| `--color-accent`         | `#4CC38A`      | `#1F7A4D` | Primary buttons, Copy button, checkbox `accent-color`, focus ring |
| `--color-on-accent`      | `#0D1A12`      | `#FFFFFF` | Text/icons on accent                                              |
| `--color-accent-soft`    | `#183B29`      | `#E3F1E8` | "On list" state, empty-state icon, all-done banner                |
| `--color-on-accent-soft` | `#9BE3BD`      | `#165C3A` | Text/icons on accent-soft                                         |
| `--color-inverse`        | `#ECEEEA`      | `#1B1F1D` | "Start shopping" button, selected segment                         |
| `--color-on-inverse`     | `#121413`      | `#FFFFFF` | Text on inverse                                                   |
| `--color-border`         | `#2A2E2B`      | `#E4E5E0` | Card borders                                                      |
| `--color-border-input`   | `#3D433F`      | `#C9CCC6` | Input borders                                                     |
| `--color-divider`        | `#252926`      | `#EEEFEA` | Lines between items                                               |
| `--color-track`          | `#2E332F`      | `#DFE1DB` | Progress bar track                                                |

The dark accent is a lighter green than the light one, so it keeps enough contrast on a dark background. Text pairs meet WCAG AA (4.5:1).

| Other   | Value                                                                                                            |
| ------- | ---------------------------------------------------------------------------------------------------------------- |
| Fonts   | Inter (body, 17 px, also in shopping mode), Space Grotesk (headings, 28 px). Self-hosted for offline use.        |
| Weights | Inter 400 (body), 500, 600 (buttons, labels, counts); Space Grotesk 500, 700 (headings). Only these are bundled. |
| Radii   | 16 px cards, 14 px inputs and primary buttons, 10–12 px small buttons                                            |
| Targets | Item rows 56 px (also in shopping mode), buttons ≥ 44 px (N4)                                                    |

## Working with the canvas (agents)

Agents reach the canvas through the **claude-artifacts** MCP connector. It works only in sessions signed in as the owner, or as someone the owner has shared the canvas with. If you can't reach it, use the token table above and ask the owner rather than guessing.

- **Read:** `list_files` / `read_file` with the slug above (start with `project/canvas.json`, then the `.dc.html` artboards).
- **Contribute:** add or change artboards in place. Don't create a new canvas. Republish with the current `base_version`. Keep the other artboards and the owner's edits. Add a new screen as a new artboard (a new `boards` entry in `canvas.json`). Don't remove or move artboards the owner placed.
- **Design changes vs code:** a design change isn't done in code until `src/styles/` and the token table above match it. Note design follow-ups in the PR description.
- Changing the canvas isn't part of a normal coding issue. Change it only when the issue or the owner asks.
