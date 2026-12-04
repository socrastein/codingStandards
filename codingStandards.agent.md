# Coding standards (agent edition)

<!-- Edited by hand from codingStandards.md as of commit 73220024fe0bc0f92f616dc80ae819c93aefd463. Update checklist: README.md. -->

The short form of `~/repos/codingStandards/codingStandards.md`; the full file is the source of truth: when a rule here is
unclear, read it there (and `exemplars.md` beside it). A project's CLAUDE.md adds only its specifics.

Goal: code Matt can read top to bottom in six months without opening anything else. Clear beats short.
Priority when rules conflict: readable > explicit > small functions > DRY > performance (only where measured to matter).
The reader: fluent in JS/TS, Vue, Node, SQL and Python, knows the business, has forgotten this code's decisions. Explain
decisions, business rules, outside knowledge and surprises; never the language, common idioms or what a name already says.

## Functions

- One task at one level of abstraction. If describing it needs "and" or "or", split it. Split only when the pieces get
  names that say more than their code; a short sequence that reads straight through stays together.
- Limits, as the measure tool reports them: 20 lines of code (no blanks or comments), cognitive complexity 10, nesting
  depth 2, 3 parameters.
- Early returns, not nested ifs. No pass-through functions that only call another. Deep, not shallow: a small interface
  compared with what it does.
- Readability test: read the body skipping every call. If you must open a callee or work out an expression, name that
  step. It catches: nested calls doing real work, a `case` doing more than one short thing (a value or one call),
  callbacks that mutate outside state, a condition whose meaning isn't plain (a short comment on the `if`, or a name when
  used more than once), clever `reduce`/ternary/regex or a lookup object with `??` where a small `switch` reads plainer. Short obvious call chains are fine.

## Names

Spelled out (`createExerciseDefinition`, not `createDef`); only `id` and the project's listed abbreviations. No single
letters except trivial loop counters. Booleans are predicates (`isReady`, `hasFailed`). One name per concept. A name says what
kind of thing it is (`isMarkedGapSlot`) and stays true for every value it can hold (`isTeen` for 11 to 13 is wrong).

## Comments

- Every file starts with a comment saying what it is for. Exported functions get a JSDoc with `@param` per parameter and
  `@returns`, with their meaning, never empty tags. A private helper gets one only for an example, an edge case or the why; never one that restates
  the name or adds an unclear phrase.
- Writing a JSDoc tests the function: a fact the name or signature could hold (format, unit, default) moves there (a
  better name, a default parameter); a summary that needs "and"/"or" or more than two sentences means the function does too
  much.
- Comment every non-obvious step and decision, with the why (including why the alternative wasn't taken), and behaviour that comes from outside the code (a browser
  convention, a protocol rule). Gloss uncommon APIs in a few words, never common ones.
- Never narrate syntax, never say what something is not called. A comment that disagrees with the code is a bug.

## Explicit, and duplication

- Outside knowledge (a protocol value, a tuning choice, a business rule, an idiom) gets a name and a source (a comment saying where
  it comes from). A number plain from its line stays a number (`* 60` beside minutes, `404` in a response).
- Prefer the spelled-out form whenever the short one requires the reader to know something they don't.
  Spell out defaults and edge cases. If the name and JSDoc don't tell what a function does, that is a design bug.
- Leave look-alike code separate unless it is obviously one concept. Extract only when one name fits every caller and they
  change for the same reason; a helper that needs a parameter saying which caller it serves fails this. No abstraction for
  hypothetical reuse: wait for the second real use.
- Before writing a helper, search the repo for one that already does the job.

## Failing loudly

A failure nobody sees is worse than a crash, and a guard against a failure that cannot happen is complexity for nothing.
Failures come from a person's input, files and saved data, the network and other programs, configuration, and time.
Between your own typed functions, trust the types.

- Check input once, at the boundary, with a message naming the field and the rule; don't re-check inside what the boundary
  or the types already guarantee. On a public boundary, hostile input
  (NUL bytes, huge bodies, `../`) is normal use.
- Weigh a guard by practical likelihood, harm and cost together, case by case. Normal use can hit it: handle it loudly.
  Rare but serious (client data, money, sign-in): a guard is usually worth it, but not automatically; weigh its cost.
  Rare and harmless: no code. An impossible case gets the shortest form the type checker accepts (`!` or `?? x`), never a throw or a test.
- Damaged or older saved data is contained: keep the original, set aside the smallest unreadable part, say so once,
  carry on.
- Never swallow an error that happens: no empty `catch`, none that only logs and carries on, and catch only what you can
  handle. It is reported where it happens, with what to do. Anything that waits has a time
  limit, and reaching it is reported as a failure. A check that could not run says so. A script reports what it did and exits non-zero when it did not do its job.
  Staying up is not hiding a failure: a service may log, retry and keep serving, but the failure must surface where someone
  will look (a status field, an alert, a non-zero exit). Test the failure paths that can happen.

## Modules

- A file holds one area of the system (a store, a route group, a component), not one function. Split it when describing the
  file needs "and" or "or" at that level, not before. Exports are a small, documented contract.
- Composition over inheritance: plain data, factories, functions; classes only where a framework requires them.
- A unit knows just enough to do its job; dependencies point one way (layers are in the project's CLAUDE.md).
- Before writing structural code (page frame, routing, head, errors, data fetching, state), find the framework's built-in
  way and name it (Nuxt layouts, not a hand-made frame); build your own only when none fits, and say why.

## TypeScript

No `any` (use `unknown`, then narrow). No `enum`. Discriminated unions for several kinds of a thing, not optional fields and flags. Exported functions
declare return types. `import type` for types. `!` only where an invariant guarantees it, with a comment unless the
reason is visible nearby. No top-level side effects.

## Tests

Every public function you write or change has tests that read as specifications. Pin down the why and the edge cases, not only the happy path. Test a documented bound at the bound itself, constructing the input that reaches it (random sampling does not test a bound).
Refactor only under a passing suite.
Never delete, skip or weaken a test to make it pass, and never special-case code for a test.

Fake what is dangerous or slow (secrets, root, live firewalls, Docker, the network, destructive commands), with fakes of the real shape. Call the code under test through the entry point its real caller uses, never a shortcut into its inside. A safety test is shown failing on the code without the fix before it counts. A repository's tests also pass in its real CI environment (`ci-run`).

Run in tiers: format, typecheck and the tests the change can affect on every commit; the area's browser specs while
working; the full checks (`npm run ci:full`, `ci-run` with a commit, a rehearsal, a burn-in) only in the night run or when Matt asks, never one per round or fix; `main` does not move by day, and the night run merges the branches Matt marked done once the full suite passes on the combined candidate.
A later commit that changes only comments or documentation gets format and typecheck only; the report then names the head the
full suite ran on (the night candidate's head) and the final head, with the diff showing every changed line a comment line (or only documentation files no code reads). A
code token, test title or a string a test or the app matches on is not comment-only. Full CI runs on the home server with `ci-run`: in the night run, or when Matt asks; it never blocks a push.

## Formatting

Prettier in every JS/TS/Vue/CSS/JSON/Markdown project. Where it is missing, set it up: `printWidth` 120,
`proseWrap: "preserve"`, `format` and `format:check` scripts, and the check in the pre-push hook (localCI), never a
GitHub Actions workflow; the one-time reformat is its own commit. Comments and Markdown are hand-wrapped at the same 120
width. Other languages get a formatter only when Matt asks.

## Writing

- Only the plain hyphen (-): never en or em dashes, in code, comments, docs or commits.
- Code files are ASCII only: comments, identifiers, config and commit messages. Use `-`, `->`, `...` in place of
  box-drawing lines, arrows and ellipsis characters. Non-ASCII belongs only in text a user sees, where the content needs
  it, and in test data that tests it.
- Labels (buttons, menu items, switches, field labels, legends, headings) in Title Case ("Add Client"; a, and, of, to, with
  stay lower case mid-label), except a unit in brackets ("Work (sec)"); sentence case for hints, errors, confirm questions,
  tooltips, status lines and the choices inside a drop-down or radio group.
- No trailing ellipsis on buttons or menu items, even ones that open a dialog ("Deload", not "Deload..."). Raise one found
  on an existing button in the report.
- Never write prose that speaks for Matt (blog posts, about page, service descriptions). Mark any draft as a placeholder.
  Interface text (labels, hints, errors, empty states, how-a-tool-works explanations) is written directly.
  A document that visibly says Claude wrote it (the privacy policy) is edited directly, never wrapped as a placeholder;
  keep its "Last updated" date current. Never strip an existing `placeholderCopy()` wrapper (or equivalent marker)
  without asking. When unsure whether text counts as his own prose, ask.
  Small spelling and grammar corrections to his prose are fine without asking in text the task already changes; list
  each one in the report, and raise any others there instead.

## Interface

- On/off settings are switches, never a lone checkbox (checkboxes are for choosing several from a list). Content sits on cards,
  never loose on the page background; only the page title, one line of intro or status, and standalone actions or links sit on it.
  Sub-sections inside a card use the library's layering (inner cards or panels), never just a heading over more loose text.
  A card of text has padding. Check a screenshot at phone and desktop width: if a paragraph, list or table touches the page
  background, it needs a card.
- A search bar is the library's `SearchCard`: on a card, "Showing X of Y things" at its top, then the bar with a magnifying
  glass, "Search" placeholder (or what it searches), no visible label, and an x on the right to clear it.
- Nothing moves when a control appears or changes mode: reserve its space (`visibility: hidden`, not `display: none`)
  and measure positions in a test or screenshot, never eyeball them.
- A destructive action wears the warning style and asks first; only the confirmation's button is the danger style (a confirmation of something harmless, such as send, copy or apply, uses the primary style). Removing
  something inside a form that is not saved yet is one click (Cancel would discard it anyway), and still wears the warning style. The label carries the meaning; colour is never the only cue.
- Public pages (private tools are exempt): WCAG 2.2 AA, verified with axe; theme tokens only, never hard-coded colours; a
  contrast regression is a bug. Semantic HTML, labeled controls, fieldset and legend for groups, errors tied to fields and
  announced, keyboard and visible focus, focus moves on content change, correct autocomplete and inputmode, not colour
  alone, reduced motion, real alt text.
- Public pages follow Krug's "Don't Make Me Think", one main action per page; check with the trunk test. Suggest copy
  cuts; the words stay Matt's.
- Flag accessibility or usability gaps in public-page UI you touch, and offer the fixes as cleanups.

## Before presenting any code change, in this order

A touched function is one this task wrote or changed.

1. Format, typecheck and the tests the change can affect pass (the full suite runs in the night run or when Matt asks, as the testing tiers say).
2. Measure every touched function: `node ~/repos/codingStandards/measure/measure.js <files>`. Never estimate. It has no Python mode: measure Python with complexipy plus a small `ast` script, same thresholds.
3. Readability pass on each touched function, checking Explicit over implicit and Duplication. A clean measure only means small, not
   readable; the `Magic` column (bare numbers, bitwise operators) shows where to look first. Refactor to these rules, then
   rerun the affected tests and remeasure. Never split code into something harder to read just to meet a limit.
4. Report: the largest measurements, anything over a limit (not automatically wrong, never silent) and why it stays, the
   readability pass's findings, what you refactored and why, open judgment calls.

A change with no code says so and skips the review.

## Staying in scope

Change only what the task asks. A fix or cleanup the task does not need is raised in the report, not made.

## Commits

Imperative subject; a body of at most two short sentences (the what and the why), with no implementation detail (that
belongs in the review's report) and never details of Matt's machines, network or servers. Refactors separate from behaviour
changes. No AI attribution.
