---
name: work-issue
description: Implement one GitHub issue (a roadmap slice) end to end. Reads the issue and project docs, creates a branch, implements with tests, verifies, updates docs, has a fresh subagent review the branch and fixes its findings, then opens a PR with comments only on the points that need the owner's decision. Usage /work-issue <issue-number>.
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

## Phase 7: Independent review

A review by a **fresh subagent** that has none of your implementation context, so it doesn't share your assumptions. You fix what the docs, the issue and the conventions already settle. Only findings that need the owner's decision reach the PR as comments (Phase 8).

1. Commit everything. The reviewer reads the committed branch, not your working tree.
2. **Spawn the reviewer** with the Agent tool: `subagent_type: "general-purpose"`, `description: "Review issue $ARGUMENTS"`. **Never `fork`**: a fork inherits this conversation, which defeats the point. Give it only this prompt, with `<branch>` filled in:

   > You are reviewing branch `<branch>` of this repository, which implements GitHub issue #$ARGUMENTS. You haven't seen the implementation discussion; judge the code on its own.
   >
   > 1. Read AGENTS.md, the issue with its comments (`gh issue view $ARGUMENTS --comments`), and the docs it links to (docs/product.md, docs/architecture.md, docs/decisions.md, and docs/design.md for UI work).
   > 2. Invoke the `code-review` skill with the arguments `high <branch>`. Don't pass `--fix` or `--comment`. If the skill isn't available, review `git diff main...<branch>` yourself for bugs, behaviour that differs from product.md, unmet acceptance criteria and broken AGENTS.md conventions.
   > 3. Also check every acceptance criterion in the issue against the code and its tests.
   > 4. Don't edit files, commit, or post anything to GitHub.
   > 5. Your final message is the report, one block per finding:
   >    - `id`: F1, F2, …
   >    - `severity`: Important (a bug, a broken requirement or convention, an unmet criterion) or Nit
   >    - `kind`: **fix**, when the right fix follows from the docs, the issue or the conventions, or is a plain bug fix with one obvious answer. **decision**, when the owner has to choose: behaviour that product.md and the issue don't settle, a conflict between the issue and the docs, a scope change, a new dependency, a visual or UX choice, or a trade-off between several reasonable options.
   >    - `where`: `path:line` (a line in the diff where possible)
   >    - `problem`: what's wrong, with a concrete failure scenario
   >    - for **fix**: the suggested fix. For **decision**: what the code does now, the options, and your recommendation.
   >
   > Report "No findings" if there are none. Leave out findings you aren't confident about.

3. **Triage** each finding:
   - **fix:** apply it. Always for Important; for a Nit when it's cheap and in scope, otherwise make it a follow-up. You may reject a finding only when it contradicts the docs or the issue. Note the reason for the PR.
   - **decision:** don't decide it yourself, and don't use AskUserQuestion: it goes to the PR as a comment in Phase 8. If the docs or the issue actually settle it, treat it as **fix** and cite the doc. If a **fix** finding turns out to need a choice, move it to **decision**.
4. Run `npm run check` and `npm run build`, then commit the fixes (`fix: …` / `refactor: …`).
5. **At most one re-review**, and only if round one had Important findings or the fixes were substantial. Spawn a new reviewer the same way, but limit it to the fix commits (`git diff <commit before the fixes>..HEAD`) and whether they resolve the findings. Triage its findings the same way; anything still open after that goes to a decision comment or a follow-up. There's no third round.

## Phase 8: Pull request

1. `git push -u origin <branch>`.
2. Open the PR with `gh pr create --base main --title "<conventional title> (#$ARGUMENTS)" --body-file <file>`. Write the body file in your scratchpad, following [.github/pull_request_template.md](../../../.github/pull_request_template.md):
   - `Closes #$ARGUMENTS`
   - Summary
   - How it was verified, including the acceptance-criteria checklist with every box filled in honestly
   - **Review:** how many findings the reviewer reported, and one line each: fixed (with the commit), rejected (with the reason), moved to a follow-up, or waiting for the owner's decision (see the comments)
   - React notes: explain the React/TanStack patterns used, for an Angular developer learning React
   - Docs
   - Follow-ups
   - The PR attribution footer from your instructions
3. If a PR for the branch already exists, push to it and update its body instead of opening a new one.
4. **Post the decision findings**, if there are any, as **one** PR review with an inline comment per finding. Use one notification, not one per comment. Write a JSON file in your scratchpad and run `gh api repos/{owner}/{repo}/pulls/<pr>/reviews --method POST --input <file>`:

   ```json
   {
     "commit_id": "<git rev-parse HEAD>",
     "event": "COMMENT",
     "body": "🤖 AI review: <n> point(s) need your decision. Everything else the review found is fixed (see the PR description).",
     "comments": [
       {
         "path": "src/…",
         "line": 42,
         "side": "RIGHT",
         "body": "🤖 AI review: **Needs your decision.** …"
       }
     ]
   }
   ```

   - Each comment follows this shape: the problem in one or two sentences; **Now:** what the PR does; **Options:** a short list, with your recommendation first and marked; then the line _"Reply with your choice, or resolve this thread to keep it as it is now."_
   - The `line` must be a changed line in the PR's diff, or GitHub rejects the review. A finding with no such line (something missing, a file outside the diff) goes into the review's `body` instead.

5. Wait for CI: `gh pr checks --watch`. If it fails, fix it, push, and check again.
6. **Hand over follow-ups** (see "Follow-ups and later slices" in AGENTS.md):
   - Post each follow-up that belongs to a later slice as a comment on that slice's issue: `gh issue comment <n> --body-file <file>`, starting with `Follow-up from PR #<pr> (slice $ARGUMENTS):`.
   - If this PR changed something a later issue's body still assumes, comment on that issue too, saying what changed.
   - Follow-ups that belong to no slice go into the "Later (unscheduled)" list in `docs/roadmap.md`, committed in this PR.
   - List in the PR's Follow-ups section where each one went.

**Never merge the PR, push to `main`, or close the issue yourself.** The owner reviews and merges.

## Phase 9: Report

End with a short report to the owner:

- PR link and CI status
- Acceptance criteria met or not met
- Review: how many findings were fixed, and the decision comments waiting on the PR (one line each)
- Anything the owner must check manually (e.g. on the phone)
- Decisions you made that they should review, and suggested follow-ups
- Next step: reply to or resolve the decision comments, then run `/steward` in this session to apply the answers and see the PR through CI
