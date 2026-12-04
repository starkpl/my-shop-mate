---
name: new-slice
description: Turn a short brief into a new roadmap slice. Asks about real choices, writes the GitHub issue (slice template) and the matching docs (requirement, roadmap, decision) in a docs PR. Usage /new-slice <short brief of the feature>.
argument-hint: <short slice brief>
disable-model-invocation: true
---

# New slice: $ARGUMENTS

Turn the owner's brief into a slice that a coding agent can pick up with `/work-issue` and finish without guessing. The output is:

1. a GitHub issue that follows the slice template, and
2. a docs PR that records the requirement, the roadmap entry and any decision.

[AGENTS.md](../../../AGENTS.md) is binding: re-read it now.

If `$ARGUMENTS` is empty, ask for the brief and stop.

## Phase 1: Understand the brief and the current state

1. Read `docs/product.md`, `docs/roadmap.md`, `docs/architecture.md`, `docs/decisions.md` and `docs/design.md`. The brief must fit what's already decided. If it contradicts a requirement or decision, say so in Phase 2 instead of silently overriding it.
2. Check what's built: `gh issue list --state all --limit 50` and the roadmap statuses. Look at the code the slice would touch (`src/routes`, `src/components`, `src/data`, `src/lib`), so the issue names real files and patterns, not assumed ones.
3. Read the open issues' bodies and comments where the new slice might overlap or depend on them.
4. Work out:
   - **Size:** if this is more than one thin, end-to-end, reviewable slice, propose splitting it into several slices (each with its own "Done when").
   - **Dependencies:** which issues must be merged first, and which open slices it conflicts with (same screens or files).
   - **Placement:** the next slice number (the highest in the roadmap table + 1), and when it can run.
   - **Requirement:** whether it's a new R-number (behaviour) or N-number (non-functional), or a change to an existing one. New ids are the highest existing + 1, under a fitting heading in product.md (add a `###` heading if none fits).
   - **Design:** whether the design canvas covers it. If it doesn't, the issue must say how to build without an artboard (from the tokens and existing components) and that visual choices should be listed for a later artboard.

## Phase 2: Settle the open choices with the owner

List the choices a coding agent would otherwise have to guess: behaviour in edge cases, placement in the UI, breakpoints and sizes, what's in and out of scope, interaction with existing features (shopping mode, themes, offline, mobile vs desktop).

- For each one, decide a sensible default yourself, in line with the docs (minimal UI, mobile-first, no overengineering).
- Ask the owner with AskUserQuestion **only** about choices that really change the result, at most 4 questions, each with your recommendation first. Settle everything else yourself and list those defaults in the final report, so the owner can change them with a comment on the issue.
- If the brief conflicts with the docs, asking about it is mandatory.

## Phase 3: Write the issue

Write the body in your scratchpad, following [.github/ISSUE_TEMPLATE/slice.md](../../../.github/ISSUE_TEMPLATE/slice.md) section by section:

- **Goal:** one or two sentences from the owner's point of view.
- **Context:**
  - The roadmap slice number.
  - The requirement and decision ids.
  - Links to the relevant docs sections, as full `https://github.com/starkpl/my-shop-mate/blob/main/...` URLs.
  - **Depends on:** issue numbers. Add a note that the docs land in a separate docs PR first.
- **Scope:** concrete files, routes, components, data, states and copy. Settle the small choices here. Name the existing components to reuse or extract, so the agent doesn't duplicate code.
- **Out of scope:** what's deliberately left out, including tempting neighbours.
- **Acceptance criteria:** each one verifiable by a test, the build output, or a `run-app` browser check at the right viewport(s) in both themes. Always include `npm run check` / `npm run build`, docs updated, and the roadmap status set to Done.
- **Owner checks:** what only the owner can verify (phone, deployed site, visual taste).
- **Notes for the implementer:** pitfalls, library hints (versions are newer than training data: check the installed docs), the design situation, and a reminder of the follow-up rules in AGENTS.md.

Create the issue: `gh issue create --title "Slice <n>: <title>" --label slice --body-file <file>`. Note the issue number. Because PRs share the counter, it usually differs from the slice number.

## Phase 4: Docs PR

`main` is protected (PR + green `check`), so the docs go through a PR.

1. **Don't disturb the owner's checkout.** It may be on another agent's branch. If the working tree isn't clean, or isn't on `main`, create a worktree instead of switching branches: `git fetch origin && git worktree add -b docs/slice-<n>-<slug> <scratchpad>/wt-slice-<n> origin/main`, and work there. Otherwise, `git switch main && git pull --ff-only && git switch -c docs/slice-<n>-<slug>`.
2. Update the docs, keeping each file's style:
   - `docs/product.md`: the new or changed requirement. Adjust Goals or Future ideas if the brief affects them.
   - `docs/roadmap.md`: a table row `| [<n>](…/issues/<issue>) | <title> | <req ids> | Not started |`, plus a `## <n>. <title>` section before "Later" (a link to the issue, when it can run, bullets, **Done when:**). If the slice moves an item from "Later", remove it there.
   - `docs/architecture.md`: only if the slice settles an architectural point (routes, data, layout rules).
   - `docs/design.md`: a note if the canvas doesn't cover the slice.
   - `docs/decisions.md`: a new `D-<next>` entry (Decision / Why / Consequences / Alternatives considered) if the slice settles a real choice, which it usually does.
3. Run `npx prettier --write` on the changed files, then `npm run format:check`.
4. Commit (`docs: add <title> requirement (<ids>) and slice <n>`, with the attribution trailer), push, then `gh pr create --base main` with a short body: a summary per file, how it was verified, the issue link, and the PR attribution footer.
5. Wait for `gh pr checks <pr> --watch`. Never merge it; the owner does.
6. If you used a worktree, remove it after pushing: `git worktree remove <path>`. The branch stays on origin.

## Phase 5: Report

End with a short report:

- The issue link and the docs PR link (CI status), and a reminder to merge the docs PR before running `/work-issue <issue>`.
- Slice number vs issue number, dependencies, and when it can run relative to open slices.
- The defaults you settled without asking. Each one can be changed with a comment on the issue, since comments override the body.
- Whether a design artboard would help before implementation.
