# Coding standards (agent edition)

<!-- Edited by hand from codingStandards.md as of commit a66f762b852e842c3a38417dd751279dc873df1c. Update checklist: README.md. -->

Short form of `~/repos/codingStandards/codingStandards.md`. The full file is the source of truth: when a rule is unclear, read it there and `exemplars.md` beside it. A project's CLAUDE.md adds only its specifics.

Goal: code Matt can read top to bottom in six months without opening anything else. Clear beats short.
Priority on conflict: readable > explicit > small functions > DRY > performance (only where measured to matter).
Reader: fluent in JS/TS, Vue, Node, SQL, Python; knows the business; has forgotten this code's decisions. Explain decisions, business rules, outside knowledge, surprises. Never explain the language, common idioms or what a name already says.

## Functions

- One task, one level of abstraction. If describing it needs "and" or "or", split it, but only into pieces whose names say more than their code; a short sequence that reads straight through stays together.
- Limits (measure tool): 20 lines of code (no blanks or comments), cognitive complexity 10, nesting depth 2, 3 parameters.
- Early returns, not nested ifs. No pass-through functions that only call another. Deep, not shallow: small interface relative to what it does.
- Readability test: read the body skipping every call. Must open a callee or work out an expression? Name that step. Catches: nested calls doing real work; a `case` doing more than one short thing (a value or one call); callbacks mutating outside state; a condition whose meaning isn't plain (short comment on the `if`, or a name when used more than once); clever `reduce`/ternary/regex, or a lookup object with `??` where a small `switch` reads plainer. Short obvious call chains are fine.

## Names

Spelled out (`createExerciseDefinition`, not `createDef`); only `id` and the project's listed abbreviations. No single letters except trivial loop counters. Booleans are predicates (`isReady`, `hasFailed`). One name per concept. A name says what kind of thing it is (`isMarkedGapSlot`) and stays true for every value it can hold (`isTeen` for 11 to 13 is wrong).

## Comments

- Every file starts with a comment saying what it is for. Exported functions: JSDoc with `@param` per parameter and `@returns`, stating their meaning; never empty tags. Private helper: JSDoc only for an example, edge case or the why; never one that restates the name or adds an unclear phrase.
- A JSDoc tests the function: a fact the name or signature could hold (format, unit, default) moves there (better name, default parameter). A summary needing "and"/"or" or more than two sentences: the function does too much.
- Comment every non-obvious step and decision with its why (including why the alternative wasn't taken), and behaviour from outside the code (browser convention, protocol rule). Gloss uncommon APIs in a few words; never common ones.
- Never narrate syntax or say what something is not called. A comment that disagrees with the code is a bug.

## Explicit, and duplication

- Outside knowledge (protocol value, tuning choice, business rule, idiom): name it, and cite its source in a comment. A number plain from its line stays a number (`* 60` beside minutes, `404` in a response).
- Prefer the spelled-out form whenever the short one needs knowledge the reader may lack. Spell out defaults and edge cases. If the name and JSDoc don't tell what a function does: design bug.
- Leave look-alike code separate unless obviously one concept. Extract only when one name fits every caller and they change for the same reason; a helper needing a parameter that says which caller it serves fails this. No abstraction for hypothetical reuse: wait for the second real use.
- Before writing a helper, search the repo for one that already does the job.

## Failing loudly

A silent failure is worse than a crash; a guard against an impossible failure is complexity for nothing. Failures come from a person's input, files and saved data, the network and other programs, configuration, and time. Between your own typed functions, trust the types.

- Check input once, at the boundary, with a message naming the field and rule; don't re-check what the boundary or types already guarantee. Public boundary: hostile input (NUL bytes, huge bodies, `../`) is normal use.
- Weigh a guard by likelihood, harm and cost together, case by case. Normal use can hit it: handle it loudly. Rare but serious (client data, money, sign-in): usually worth a guard, not automatically; weigh its cost. Rare and harmless: no code. Impossible case: shortest form the type checker accepts (`!` or `?? x`), never a throw or a test.
- Damaged or older saved data: keep the original, set aside the smallest unreadable part, say so once, carry on.
- Never swallow an error: no empty `catch`, none that only logs and carries on; catch only what you can handle. Report it where it happens, with what to do. Anything that waits has a time limit; reaching it is reported as a failure. A check that could not run says so. A script reports what it did and exits non-zero when it did not do its job.
- Staying up is not hiding a failure: a service may log, retry and keep serving, but the failure must surface where someone looks (status field, alert, non-zero exit). Test the failure paths that can happen.

## Modules

- A file holds one area (a store, a route group, a component), not one function. Split when describing the file needs "and" or "or" at that level, not before. Exports: a small, documented contract.
- Composition over inheritance: plain data, factories, functions; classes only where a framework requires them.
- A unit knows just enough for its job; dependencies point one way (layers: project CLAUDE.md).
- Structural code (page frame, routing, head, errors, data fetching, state): find and name the framework's built-in way (Nuxt layouts, not a hand-made frame). Build your own only when none fits, and say why.

## TypeScript

No `any` (use `unknown`, then narrow). No `enum`. Several kinds of a thing: discriminated unions, not optional fields and flags. Exported functions declare return types. `import type` for types. `!` only where an invariant guarantees it; comment unless the reason is visible nearby. No top-level side effects.

## Tests

Every public function you write or change: tests that read as specifications. Pin down the why and edge cases, not only the happy path. Test a documented bound at the bound itself, building the input that reaches it (random sampling does not test a bound). Refactor only under a passing suite. Never delete, skip or weaken a test to make it pass; never special-case code for a test.

Fake what is dangerous or slow (secrets, root, live firewalls, Docker, network, destructive commands), with fakes of the real shape. Call code under test through the entry point its real caller uses, never a shortcut into its inside. A safety test counts only once shown failing on the code without the fix. A repo's tests also pass in its real CI environment (`ci-run`).

Tiers: every commit: format, typecheck, affected tests. While working: the area's browser specs. Full checks (`npm run ci:full`, `ci-run` with a commit, a rehearsal, a burn-in): only in the night run or when Matt asks, never per round or fix. `main` does not move by day; the night run merges branches Matt marked done once the full suite passes on the combined candidate.

A later commit changing only comments or documentation: format and typecheck only. The report names the head the full suite ran on (the night candidate's head) and the final head, and the diff shows every changed line is a comment line (or only documentation files no code reads). A code token, test title, or string a test or the app matches on is not comment-only. Full CI runs on the home server with `ci-run`, in the night run or when Matt asks; it never blocks a push.

## Formatting

Prettier in every JS/TS/Vue/CSS/JSON/Markdown project. If missing, set up: `printWidth` 120, `proseWrap: "preserve"`, `format` and `format:check` scripts, the check in the pre-push hook (localCI); never a GitHub Actions workflow. One-time reformat: its own commit. Comments and Markdown hand-wrapped at 120. Other languages: a formatter only when Matt asks.

## Writing

- Plain hyphen (-) only: never en or em dashes, in code, comments, docs or commits.
- Code files ASCII only (comments, identifiers, config, commit messages): `-`, `->`, `...` in place of box-drawing lines, arrows, ellipsis. Non-ASCII only in user-visible text where the content needs it, and in test data that tests it.
- Labels (buttons, menu items, switches, field labels, legends, headings): Title Case ("Add Client"; a, and, of, to, with stay lower case mid-label), except a unit in brackets ("Work (sec)"). Sentence case for hints, errors, confirm questions, tooltips, status lines, and choices inside a drop-down or radio group.
- No trailing ellipsis on buttons or menu items, even dialog openers ("Deload", not "Deload..."). Report any found on an existing button.
- Never write prose that speaks for Matt (blog posts, about page, service descriptions); mark any draft as a placeholder. Interface text (labels, hints, errors, empty states, how-a-tool-works explanations) is written directly. A document that visibly says Claude wrote it (privacy policy): edit directly, never a placeholder; keep its "Last updated" date current. Never strip an existing `placeholderCopy()` wrapper (or equivalent marker) without asking. Unsure whether text is his own prose: ask.
- Small spelling or grammar fixes to his prose: fine without asking in text the task already changes; list each in the report. Raise any others there instead.

## Interface

- On/off settings: switches, never a lone checkbox (checkboxes choose several from a list). Content sits on cards, never loose on the page background; only the page title, one line of intro or status, and standalone actions or links sit on it. Sub-sections in a card use the library's layering (inner cards or panels), never a heading over loose text. A text card has padding. Check a screenshot at phone and desktop width: a paragraph, list or table touching the page background needs a card.
- Search bar: the library's `SearchCard`, on a card. "Showing X of Y things" at its top, then the bar with a magnifying glass, "Search" placeholder (or what it searches), no visible label, an x on the right to clear it.
- Nothing moves when a control appears or changes mode: reserve its space (`visibility: hidden`, not `display: none`); measure positions in a test or screenshot, never eyeball.
- Destructive action: warning style, asks first. Only the confirmation's button is the danger style (confirming something harmless, such as send, copy or apply: primary style). Removing something in an unsaved form: one click (Cancel would discard it anyway), still warning style. The label carries the meaning; colour is never the only cue.
- Public pages (private tools exempt): WCAG 2.2 AA, verified with axe; theme tokens only, never hard-coded colours; a contrast regression is a bug. Semantic HTML, labeled controls, fieldset and legend for groups, errors tied to and announced at fields, keyboard and visible focus, focus moved on content change, correct autocomplete and inputmode, not colour alone, reduced motion, real alt text.
- Public pages: Krug's "Don't Make Me Think"; one main action per page; check with the trunk test. Suggest copy cuts; the words stay Matt's.
- Flag accessibility or usability gaps in public-page UI you touch; offer fixes as cleanups.

## Before presenting any code change, in this order

A touched function is one this task wrote or changed.

1. Format, typecheck and the tests the change can affect pass (full suite: night run or when Matt asks, per the testing tiers).
2. Measure every touched function: `node ~/repos/codingStandards/measure/measure.js <files>`. Never estimate. No Python mode: measure Python with complexipy plus a small `ast` script, same thresholds.
3. Readability pass on each touched function: Explicit over implicit, and Duplication. A clean measure means small, not readable; the `Magic` column (bare numbers, bitwise operators) shows where to look first. Refactor to these rules; rerun the affected tests and remeasure. Never split code into something harder to read to meet a limit.
4. Report: largest measurements; anything over a limit (not automatically wrong, never silent) and why it stays; readability findings; what you refactored and why; open judgment calls.

A change with no code says so and skips the review.

## Staying in scope

Change only what the task asks. Fixes or cleanups it does not need: raise in the report, don't make them.

## Commits

Imperative subject. Body: at most two short sentences (the what and the why); no implementation detail (that goes in the review's report); never details of Matt's machines, network or servers. Refactors separate from behaviour changes. No AI attribution.
