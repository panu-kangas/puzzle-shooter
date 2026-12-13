# Agent Pipeline Plan

A GitHub-native pipeline that turns a feature idea written as a GitHub issue into a
reviewed, small, well-documented pull request, with one AI agent writing the code and one
reviewing it. It's designed to run on a **Claude Pro** subscription and the **GitHub Free** tier.

**Where it lives:** inside this game repo for now. It gets built and debugged in one place. When a second
game starts, the general parts move out into a shared repo with a reusable workflow (milestone M7 in section 8).

```
You open an issue ──► Queue ──► Main agent: plan ──► unclear? ──► asks in issue ──► you answer ─┐
                        ▲                 │                                                  │
                        │                 ▼ clear                                            │
                        │     Main agent: implement + tests ◄────────────────────────────────┘
                        │                 │
                        │                 ▼
                        │     Reviewer subagent (fresh context) ──► fixes (max 2 rounds)
                        │                 │
                        │                 ▼
                        │     Small PR with clear description + manual test checklist
                        │                 │
                        │                 ▼
                        │     You review ──► change requests ──► agent fixes on the PR
                        │                 │
                        └──── PR merged ◄─┘  (next queued issue starts automatically)
```

---

## 1. Decisions so far

| Topic | Decision |
|---|---|
| Task manager | GitHub Issues **in the game repo itself** (one game at a time). |
| Trigger | GitHub Actions + `anthropics/claude-code-action`, authenticated with a Pro OAuth token. |
| Agents | One **main agent** (plans, implements, tests, opens PR) + one **reviewer subagent**. More can be added later as single files. |
| Concurrency | **Exactly one feature in flight.** Other issues wait in a FIFO queue. The next one starts only when the current PR is merged or closed, so there's no rebasing. |
| Plan approval | **None.** The agent plans and goes straight to implementation, but it **must ask** in the issue when something is genuinely unclear, and it waits for your answer. |
| Your review point | The PR. Your review comments on the PR trigger the agent to make fixes. |
| Notifications | GitHub notifications only (mobile app). |
| Timing | Start immediately when a ticket is ready. No night-only scheduling. |
| Location | **Inside the game repo** for now: workflow, general agent instructions and reviewer live next to the game's own `CLAUDE.md`. General and game-specific parts stay in separate files so they can be extracted into a shared repo when a second game starts. |
| Testing | Automated tests where reasonable, and a **manual test checklist** in every PR for things you check by playing. Not everything has to be testable. |

---

## 2. How it works

### Runs have no memory, so the issue is the memory

Each workflow run starts on a fresh machine and Claude remembers nothing from earlier runs.
On every run, `claude-code-action` gives the agent the **issue body and the whole comment thread**,
and the agent re-reads repo files as needed.

To keep that cheap and unambiguous, the agent maintains **one "living plan" comment** per issue and
edits it in place instead of posting new ones:

```markdown
<!-- agent-plan -->
## 🤖 Plan
**Goal:** …one sentence…
**Approach:** …short…
**Decisions / answers so far:** …(your answers, summarised)…
**Out of scope:** …
**Progress**
- [x] Plan
- [x] Implement core logic + tests
- [ ] Review
- [ ] PR
**Branch:** `agent/12-escort-route-preview`
```

The instructions tell the agent to treat this comment as the source of truth and to skim older
discussion only when needed. That keeps long threads from inflating every run, and it means
a run that stops halfway (timeout, usage limit) can resume from the checklist and the pushed branch.

### The `GITHUB_TOKEN` catch

Each workflow run gets an automatic `GITHUB_TOKEN`. **Anything done with that token (adding a label,
commenting, pushing, opening a PR) doesn't trigger other workflows.** GitHub blocks it to prevent
infinite loops. In practice:

- If the agent opened a PR with `GITHUB_TOKEN`, **your CI tests wouldn't run on that PR.**
- If the agent added a label to say "start the next step," **nothing would start.**

The design avoids this in two ways:

1. **Every step that starts work is caused by you**: opening an issue, commenting, reviewing,
   merging. The agent never needs to trigger a workflow to hand off to itself. Planning, implementing and
   reviewing happen inside **one run**, and "start the next queued issue" runs as part of the same
   workflow run your merge started.
2. **The agent acts on GitHub with a GitHub App token**, not `GITHUB_TOKEN`. That way PRs it opens run CI
   normally. Create a personal GitHub App once (free, 5 minutes) and mint tokens with
   `actions/create-github-app-token`.

### Only you can trigger it

Every workflow checks that the event came from **you** (`github.event.sender.login == github.repository_owner`).
Without this, if a game repo ever goes public, anyone could open an issue and use your Claude quota
or inject instructions into your agent.

---

## 3. Ticket lifecycle (labels)

| Label | Meaning | Set by |
|---|---|---|
| `queued` | Waiting its turn. The agent comments "Queued at position N." | Agent |
| `agent:working` | The agent is planning, implementing or reviewing. | Agent |
| `agent:question` | The agent asked something and **blocks the pipeline** until you answer. | Agent |
| `agent:pr-open` | PR is open and waiting for your review. Still blocks the queue. | Agent |
| `paused:limit` | Hit the Pro usage limit. Resumes automatically. | Agent |
| `agent:failed` | Something broke (e.g. timeout twice). Needs your attention. | Agent |
| `priority` | *(Optional, you)* Jumps to the front of the queue. | You |
| `no-agent` | *(Optional, you)* Notes or ideas the pipeline should ignore. | You |

**"The pipeline is busy"** means some open issue has `agent:working`, `agent:question`, `agent:pr-open` or `paused:limit`.

**Picking the next ticket:** the oldest open issue labeled `queued`, with `priority` issues first.

**Big features:** if the plan would clearly produce a large PR (rough guide: over ~400 changed
lines excluding tests, or several unrelated areas), the agent **splits it**. It implements part 1 now and
creates follow-up issues ("Part 2/3: …") labeled `queued`, each linking back to the original.

---

## 4. Workflows

All logic lives in one workflow file in this repo, `.github/workflows/agent.yml`, with helper
scripts in `.github/agent/`.

| Event (caused by you) | What happens |
|---|---|
| **Issue opened** | If busy → label `queued` + comment with position. If idle → start the ticket. |
| **Comment on an issue with `agent:question`** | Resume: read your answer, update the living plan, continue (ask again or implement). |
| **PR review submitted / comment on the agent's PR** | Address the feedback on the same branch, push small fix commits, reply to each point. |
| **PR merged or closed** | Clear labels on the linked issue → start the next `queued` issue (same run). |
| **Schedule (every 2 h)** | If an issue has `paused:limit` → resume it. Otherwise do nothing (takes seconds). |
| **Manual (`workflow_dispatch`)** | Kick or retry a specific issue number by hand. |

### Job limits (protect Actions minutes and Pro usage)

| Run type | `timeout-minutes` | `--max-turns` (starting values, tune later) |
|---|---|---|
| Start ticket (plan → implement → review → PR) | 90 | 150 |
| Answer to a question / resume | 90 | 150 |
| PR feedback fixes | 45 | 60 |
| Queue / labels only (no Claude) | 5 | – |

A `concurrency: agent` group (no cancel-in-progress) makes sure two runs never overlap,
even if events fire at the same time.

### Usage-limit handling

1. If Claude Code exits with a usage-limit error, the workflow catches it (a step with `if: failure()`
   that inspects the output).
2. It labels the issue `paused:limit` and comments "Paused: Claude usage limit reached. Will retry automatically."
3. Work done so far is already safe: the agent **pushes after every commit** and keeps the living plan checklist current.
4. The scheduled run picks it up later and continues from the checklist.
5. If the same issue fails for a *non*-limit reason twice → `agent:failed` and stop, so it can't loop and burn usage.

---

## 5. The agents

### Main agent (instructions: `.github/agent/PIPELINE.md`, passed in as the prompt)

**Phase 1 – Understand and plan**
- Read the issue, the living plan (if it exists), the game's `CLAUDE.md`, and the relevant code.
- Write or update the living plan comment: goal, approach, files likely touched, tests to add,
  manual checks, out of scope.
- **Ask when unclear, don't guess on things that matter:** gameplay feel, rules, anything that
  would be expensive to redo. Ask all questions at once, numbered, each with a suggested default
  ("If you don't mind either way, I'll do A"). Then label `agent:question` and stop.
- Small, low-risk ambiguities: pick a sensible option and record it under "Assumptions" in the PR.

**Phase 2 – Implement**
- Branch `agent/<issue-number>-<short-slug>` from latest `main`.
- **Small, focused commits.** Each commit does one logical thing, builds, and passes the tests.
  Commit message: short imperative subject (≤ 60 chars) plus a 1–3 line body explaining *why*.
- Write automated tests for game logic where it's reasonable. Don't contort code just to test
  visuals or feel; list those under "Manual test checklist" instead.
- Run the full test suite and linter before handing off to review.
- Push after every commit. Tick off the living plan checklist.
- Keep the diff minimal: no drive-by refactors and no reformatting of untouched code. If something
  else needs fixing, note it as a suggested follow-up issue instead.

**Phase 3 – Review**
- Call the **reviewer subagent**. Fix what it finds. **At most 2 review → fix rounds.**
- Anything left unresolved goes into the PR under "Reviewer concerns not addressed" instead of more rounds.

**Phase 4 – Pull request**
- Open the PR using the template below. Link the issue (`Closes #N`). Label the issue `agent:pr-open`.
- Update the game's `CLAUDE.md` only if the feature introduced something future runs must know
  (a new system, a convention). Keep that change in its own commit.

### PR description template (written for fast review)

```markdown
## What
One or two sentences: what the player / game can now do.

## Why
Link to issue + one line on the motivation.

## How
- Bullet per meaningful change, grouped by area (e.g. "Escort AI", "UI").
- Point at the 1–3 places worth reading most carefully.

## Assumptions & decisions
- Things the agent decided on its own that you might want to change.

## Verified by
- Automated: which tests were added/changed, result of the full suite.
- Manual test checklist (for you, in the game):
  - [ ] Start level 1, place a route through the gap, escort reaches the exit.
  - [ ] …

## Reviewer concerns not addressed
- (empty if none)

## Follow-ups
- Suggested future issues, if any (not done in this PR).
```

### Reviewer subagent (`.claude/agents/reviewer.md`)

Starts with **fresh context**. It sees only the issue, the living plan and the diff, so it
doesn't share the main agent's assumptions. It checks, in priority order:

1. **Does the diff do what the issue asked?** Anything missing, or anything extra that wasn't asked for?
2. **Correctness:** bugs, edge cases, broken existing behavior.
3. **Tests:** do they test the actual behavior? **Were any existing tests weakened, skipped or deleted?**
4. **Reviewability:** is the PR small and focused? Are commits clean? Will the description let
   Panu review this quickly?
5. **Fit:** does it follow the game's `CLAUDE.md` conventions?

Output: a short list of findings, each tagged **must-fix** or **suggestion**. The main agent must
address every must-fix. Suggestions are optional. The reviewer **doesn't edit code**.

Model choice: both agents on **Sonnet** by default; configurable per game via workflow inputs.

---

## 6. Repo layout

Pipeline files in this repo, split into **general** (would move to a shared repo later) and
**game-specific** (stays here):

```
puzzle-shooter/
├── .github/
│   ├── workflows/
│   │   ├── agent.yml              ← general: the pipeline workflow (all events in section 4)
│   │   └── ci.yml                 ← game: tests + lint + build + smoke test
│   ├── agent/
│   │   ├── PIPELINE.md            ← general: main-agent instructions (phases above)
│   │   ├── queue.sh               ← general: busy check, next-in-queue, label helpers (gh CLI)
│   │   └── setup-labels.sh        ← general: one-time label creation
│   └── pull_request_template.md   ← general: PR description template
├── .claude/agents/
│   └── reviewer.md                ← general: reviewer subagent definition
├── CLAUDE.md                      ← game-specific notes & instructions
├── docs/PIPELINE_PLAN.md          ← this document
└── …game code…
```

**Keep the general files free of game details.** Anything about this game (commands, architecture,
design rules) belongs in `CLAUDE.md`. That separation is what makes extracting the pipeline later a
copy job instead of a rewrite.

**Why the game-specific file is `CLAUDE.md`:** Claude Code reads it automatically, both in the
pipeline and when you work on the game locally with Claude Code. Your game notes, conventions and
"how to run the tests" commands therefore apply everywhere with no extra wiring. Sections:

- **Game in one paragraph**: pitch and core loop.
- **Tech stack & commands**: how to install, run, test, lint, build.
- **Architecture**: main systems, where game logic vs rendering lives.
- **Conventions**: naming, file layout, testing approach.
- **Design rules**: gameplay decisions that shouldn't be changed without asking.
- **Known gaps / don't touch**.

### Game repo settings

- Branch protection on `main`: require PR and passing CI. The agent can never push to `main`.
- Repo secrets: `CLAUDE_CODE_OAUTH_TOKEN`, `PIPELINE_APP_ID`, `PIPELINE_APP_PRIVATE_KEY`.
- The labels from section 3 (created by a one-time setup script).
- A normal CI workflow (tests + lint on PRs). It's separate from the agent workflow and runs on agent PRs thanks to the App token.

---

## 7. Budget expectations

| | Estimate |
|---|---|
| Actions minutes per feature | ~20–35 min (small), ~45–90 min (medium) |
| GitHub Free private-repo allowance | 2,000 Linux min/month ≈ 25–60 features |
| Realistic Pro throughput | ~1 medium feature per 5-hour window, and the weekly cap is the real ceiling |
| Idle cost | The scheduled check takes seconds when nothing is paused |

The Pro usage limit runs out first. The pause/resume mechanism is what makes that acceptable.

---

## 8. Build order

Each milestone is usable on its own. Test it with a throwaway issue before moving on.

**M0 – One-time setup**
- Create a personal GitHub App with Contents, Issues and Pull requests read/write; install it on the game repo.
- Run `claude setup-token`; add the secrets to the game repo.
- Branch protection on `main`; create the labels.
- *Done when:* a hello-world workflow can mint an App token and comment on an issue as the App.

**M1 – Minimal loop:** issue opened → plan → implement → PR.
- `agent.yml` + `PIPELINE.md` (phases 1, 2, 4; no questions, no reviewer yet).
- *Done when:* "Change the window title to X" produces a correct, nicely described PR with CI running on it.

**M2 – Questions:** the agent asks, you answer, it continues.
- Living plan comment, `agent:question` label, resume on your comment.
- *Done when:* a deliberately vague issue gets good questions, and your answer leads to a PR.

**M3 – Reviewer subagent.**
- `.claude/agents/reviewer.md`, max 2 rounds, unresolved concerns listed in the PR.
- *Done when:* a seeded mistake (e.g. a weakened test) is caught by the reviewer.

**M4 – PR feedback loop.**
- Your review comments → fix commits on the same branch + replies.
- *Done when:* "rename this function" in a review results in a small fix commit.

**M5 – Queue.**
- `queued` label, position comments, next ticket on merge/close, `priority`.
- *Done when:* three issues opened back to back are handled one after another as PRs merge.

**M6 – Usage-limit pause/resume and failure handling.**
- `paused:limit`, scheduled resume, `agent:failed` after two real failures.
- *Done when:* a run killed mid-way (simulated) resumes from the checklist without redoing work.

**M7 – Extract to a shared repo** *(only when a second game starts)*
- Move the general files into a shared `agent-pipeline` repo with a reusable workflow (`on: workflow_call`);
  each game keeps a ~30-line caller workflow plus its own `CLAUDE.md`.
- Private reusable workflows need: shared repo → Settings → Actions → General → Access →
  "Accessible from repositories owned by the user". Install the GitHub App on the shared repo too, so
  runs can check out its instruction files.
- **Version tags:** tag the shared repo (`v1`, `v2`, …) and point each game's caller at a tag
  (`…/agent.yml@v1`), so a game stays on a known-good pipeline while the next version is tried out.
- **Templates:** a `templates/` folder with the caller workflow, a starter `CLAUDE.md` (sections above),
  the PR template and `setup-labels.sh`, plus a README checklist for connecting a new game repo.
- *Done when:* both games run the pipeline from the shared repo, and a new game can be connected in under 15 minutes.

---

## 9. Later, when needed

Add these only when PR reviews show a recurring problem (keep a note of what goes wrong):

| Recurring problem | Possible addition |
|---|---|
| Bugs reach you that tests should catch | Separate **tester** subagent that writes tests from the plan only |
| Plans miss the point | Stronger planning instructions; reintroduce optional plan approval for big tickets |
| Code quality drifts | More explicit conventions in the game's `CLAUDE.md` for the reviewer |
| Saves / networking / user input appear | **Security** subagent on tickets touching those areas |
| Waiting on your review idles the pipeline | Let queued tickets get *planned and questioned* ahead of time (still one implementation at a time) |

## 10. Open items

- Exact usage-limit error text to match on, to be confirmed during M6 by checking a real failure.
- Whether the Claude GitHub App's own token is enough instead of a personal GitHub App (fewer setup steps).
  To be checked in M0. A personal App is the fallback and works for sure.
