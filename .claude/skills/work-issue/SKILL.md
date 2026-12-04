---
name: work-issue
description: Implement one GitHub issue (a roadmap slice) end to end. Reads the issue and project docs, creates a branch, implements with tests, verifies, updates docs and opens a PR. Usage /work-issue <issue-number>.
argument-hint: <issue-number>
disable-model-invocation: true
---

# Work on issue #$ARGUMENTS

You are implementing GitHub issue **#$ARGUMENTS** in this repository from start to an open pull request. Follow the phases in order. [AGENTS.md](../../../AGENTS.md) is binding: re-read it now, even if it's already in context.

If `$ARGUMENTS` is empty or not a number, ask for the issue number and stop.

## Phase 1: Understand

1. Fetch the issue: `gh issue view $ARGUMENTS --json number,title,body,state,labels,comments`.
   - If it doesn't exist or is closed, say so and stop.
   - Read the comments too. The owner may have clarified or changed scope there, and comments override the body.
2. **Dependencies:** for every `#N` on the issue's "Depends on" line, check `gh issue view N --json state`. If any is still open, stop and tell the owner which ones. Don't start on top of unmerged work.
3. Read the docs the issue links to, plus the "Read before you start" list in AGENTS.md: product.md, architecture.md, decisions.md, and design.md for any UI work.
4. **Design** (UI work only): if the claude-artifacts tools are available, read the canvas named in docs/design.md (`project/canvas.json`, then the artboards for this issue's screens, in both themes). If they're not available, work from the token table in design.md. Never change the canvas in this workflow.
5. Look at the existing code that the issue touches, so you follow its patterns.

## Phase 2: Plan and check in

Write a short plan to the owner (5–15 bullets): files to add or change, data and route changes, the tests you'll write, and anything you'll add to the docs.

- **Stop and ask** if the issue conflicts with the docs, an acceptance criterion is ambiguous, or it seems to need a decision not recorded in decisions.md. Use AskUserQuestion with concrete options and your recommendation.
- Otherwise, continue straight to Phase 3 without waiting.

## Phase 3: Branch

1. Make sure the working tree is clean (`git status --porcelain`). If it isn't, stop and ask; never stash or discard the owner's changes.
2. `git switch main && git pull --ff-only`.
3. Branch name `issue/$ARGUMENTS-<short-kebab-slug-from-title>` (as in AGENTS.md). If that branch already exists locally or on origin, switch to it and continue from where it is (check `git log main..HEAD` and any open PR with `gh pr list --head <branch>`), rather than starting over.

## Phase 4: Implement

- Work in small, logical steps. Commit after each one with a Conventional Commit message (`feat:`, `test:`, `fix:`, `docs:`, `chore:`, `ci:`, `refactor:`), ending with the attribution line your instructions specify.
- Follow the code conventions in AGENTS.md: folder roles, `src/data` as the only storage access, pure logic in `src/lib`, tokens only for colours, and accessibility.
- Write tests alongside the code. Each acceptance criterion should map to a test, or to a manual check that you list in the PR.
- Stay inside the issue's scope. Write any follow-up ideas down for the PR; don't implement them.
- Before adding a dependency the issue didn't ask for, ask the owner unless it's clearly justified. If you add one, justify it in the PR.
- When library behaviour is unclear (TanStack DB is a release candidate), check the installed package's types or official docs. Don't guess an API. Installed versions are often newer than your training data (e.g. ESLint 10, Vitest 5, TypeScript 6), so read the package's README or types in `node_modules` before relying on remembered options.
- Small tooling or docs improvements you find while working (a missing script, an unclear doc, a skill fix) go into this slice's PR, listed in the summary. The owner doesn't want separate PRs for them. Feature work outside the issue still goes to Follow-ups.

## Phase 5: Verify

1. Run `npm run check` and `npm run build`. Fix every failure; never skip or weaken a test to make it pass.
2. For UI changes, follow the `run-app` skill (`.claude/skills/run-app/SKILL.md`): run the app and check it with the Playwright MCP at ~375 px in **both themes**. If no browser tool is available, say so in the PR and list what the owner should check.
3. Go through the acceptance criteria one by one and note for each: done (with the test or check), or not done (with the reason).

## Phase 6: Docs

Apply the "Definition of done" in AGENTS.md:

- Update product.md, architecture.md or design.md if behaviour, structure or tokens changed.
- Add a decisions.md entry for any new or changed decision.
- Set this slice's **Status** in docs/roadmap.md to `Done`.
- Update AGENTS.md or the README if commands or setup changed.

Commit the doc changes (`docs: …`).

## Phase 6b: Self-check review

A quick self-check before the PR, to catch obvious problems early. It doesn't replace the independent review the owner runs later in a fresh session (see "Code review" in AGENTS.md).

1. Invoke the `code-review` skill with the arguments `medium --fix`. It reviews the branch's changes and applies fixes to the working tree.
2. Look over what it changed. Revert any fix that goes beyond the issue's scope or contradicts the docs, and note it for the PR instead.
3. Run `npm run check` and `npm run build` again, then commit the fixes (`fix: …` or `refactor: …`).
4. In the PR's "How I verified it" section, list the findings that were fixed and any that were deliberately left alone, with the reason.

## Phase 7: Pull request

1. `git push -u origin <branch>`.
2. Open the PR with `gh pr create --base main --title "<conventional title> (#$ARGUMENTS)" --body-file <file>`. Write the body file in your scratchpad, following [.github/pull_request_template.md](../../../.github/pull_request_template.md):
   - `Closes #$ARGUMENTS`
   - Summary
   - How it was verified, including the acceptance-criteria checklist with every box filled in honestly
   - React notes: explain the React/TanStack patterns used, for an Angular developer learning React
   - Docs
   - Follow-ups
   - The PR attribution footer from your instructions
3. If a PR for the branch already exists, push to it and update its body instead of opening a new one.
4. Wait for CI: `gh pr checks --watch`. If it fails, fix it, push, and check again.
5. **Hand over follow-ups** (see "Follow-ups and later slices" in AGENTS.md):
   - Post each follow-up that belongs to a later slice as a comment on that slice's issue: `gh issue comment <n> --body-file <file>`, starting with `Follow-up from PR #<pr> (slice $ARGUMENTS):`.
   - If this PR changed something a later issue's body still assumes, comment on that issue too, saying what changed.
   - Follow-ups that belong to no slice go into the "Later (unscheduled)" list in `docs/roadmap.md`, committed in this PR.
   - List in the PR's Follow-ups section where each one went.

**Never merge the PR, push to `main`, or close the issue yourself.** The owner reviews and merges.

## Phase 8: Report

End with a short report to the owner:

- PR link and CI status
- Acceptance criteria met or not met
- Anything the owner must check manually (e.g. on the phone)
- Decisions you made that they should review, and suggested follow-ups
