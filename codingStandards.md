# Coding Standards

Every project. A project's CLAUDE.md adds specifics only (commands, layers, abbreviations). `exemplars.md` shows these
rules on real code: for an unclear rule, read the exemplars.

## The goal

**Code that reads like prose to Matt, coming back in six months.** He reads a function top to bottom and knows what it
does and why, opening nothing else. Clear beats short.

**Reader: Matt in six months.** Fluent in JS/TS, Vue, Node, SQL, Python; knows the business; has forgotten this code's
decisions. Write for that reader, no lower. Explain what he doesn't know (decisions, business rules, outside knowledge,
surprises), never what he does (language, stdlib, idioms, what names say).

Conflicts: earlier wins: (1) reads like prose, (2) explicit, (3) small functions, (4) DRY only when obviously right, (5)
performance only where measured to matter.

## The readability test

**Read a body top to bottom, skipping every call.** Opening a callee, or stopping to work out an expression: steps not
named at the right level. Catches, among others:

- Nested calls doing real work: `if (isWithin(toPounds(weight, isMetric), RANGE))` becomes
  `const weightInPounds = toPounds(weight, isMetric)`, then `if (isWithin(weightInPounds, RANGE))`. Short obvious chains
  are fine.
- A `case` doing more than one short thing (a value or one call): make it a named handler.
- A `map`/`filter` callback that mutates outside state: use `for…of`, state named and commented.
- A condition whose meaning isn't plain: short comment on its `if`, or a name if used more than once. A name must be
  true in its context: `isTeen` for 11 to 13 is wrong, because 14 is a teen too.
- Cleverness (a `reduce` picking a winner, chained ternaries, a regex doing three jobs, a `??` lookup object where a
  small `switch` reads plainer): write the plain version.
- Raw detail in an orchestrating body (math, string work, `user.address.city`, iteration): move to a named helper below,
  when the name says more than the code.

## Functions

- One thing at one level of abstraction. Split into pieces whose names say more than their code; a short sequence
  reading straight through stays together.
- And/or test: a description needing "and" or "or" gets split. Question test: ask it a question named after it; "what is
  your tire?" means the tire belongs elsewhere.
- No pass-through middlemen: a "call" that is raw code in disguise (`db.query(...)`) is not a named step.
- Deep, not shallow: small interface for much done. Early returns over nested `if`s.

## Naming

- Spelled out, saying what a thing is or does (`createExerciseDefinition`, not `createDef`). Abbreviations: `id` and the
  project's whitelist, one word at a time.
- No single letters except trivial loop counters. One name per concept per project.
- Booleans are predicates (`isLoadPR`, `hasFailed`, `canAdd`). Exported names together describe the module's
  responsibilities.
- A name says what kind of thing it is (`isMarkedGapSlot`, not `isMarkedGap`) and stays true for every value it can
  hold.

## Comments and JSDoc

- Comment the what and why of each non-trivial step and decision, especially surprising ones, including why the
  alternative wasn't taken. Never narrate syntax.
- Exported function: JSDoc with `@param` per parameter and `@returns` saying what it means ("undefined when the week has
  no plan"). No empty tags: the JSDoc is the module's contract.
- Private helper: JSDoc only if it adds what the name can't (an example like "Apr 5, 2026", an edge case, the why). A
  JSDoc restating the name is deleted; an unclear phrase is worse than none.
- A fact the name or signature could hold (format, unit, default) moves there (`dateToIsoString`, a default parameter).
  A summary needing "and"/"or" or over two sentences: too much in one function.
- Explain behaviour from outside the code (browser convention, protocol rule), even on one line: `event.button !== 0`
  gets "leave modified and non-left clicks to the browser". Gloss uncommon APIs in a few words (`relatedTarget`: where
  focus goes next), never common ones.
- Accepted and rejected input examples: worth a line.
- No comments about what something is _not_ called, or why.
- Every file starts with a comment: what it is for, how it fits its neighbors.
- A comment that disagrees with its code is a bug.

## Explicit over implicit

- Spelled-out form when the short one needs knowledge the reader lacks. If name and JSDoc don't say what a function
  does, that is a design bug.
- Spell out defaults and edge cases.
- Outside knowledge (protocol value, tuning choice, business rule, idiom like `>>> 0` or bit masks, published algorithm)
  gets a name and a source. A number plain from its line stays a number (`* 60` beside minutes, `% 10` for a last digit,
  `404` next to a response).

## Failing loudly

**A failure nobody sees is worse than a crash; a guard against an impossible failure is complexity for nothing.** When
something goes wrong, the code says so near where it went wrong, in words saying what to do.

- Failures come from: a person's input, files and saved data, the network and other programs, configuration, time
  (timeouts, races). Between your own typed functions, trust the types.
- Check once, at the boundary: refuse bad input where it enters, naming the field and the rule. Don't re-check what the
  boundary or the types guarantee.
- Weigh a guard by likelihood, harm and cost, case by case. Normal use hits it: handle it loudly. Rare but serious
  (client data lost or misattributed, money, sign-in): usually worth a guard, but not automatically; weigh the cost.
  Rare and harmless: write no code.
- Public boundary: hostile input is normal use (bots send NUL bytes, huge bodies, `../`). A public API checks for them.
- Impossible case: the shortest code the type checker accepts (`!`, or `?? x`), never a throw or a test.
- Damaged or older saved data: contain, don't fail. Keep the original, set aside the smallest unreadable part, say so
  once, carry on. (Details wait for the sync design.)
- Never swallow an error: no empty `catch`, no `catch` that logs and carries on as if it worked. Catch what you can
  handle; let the rest travel.
- Anything that waits has a timeout (request, subprocess, lock, poll); reaching it is reported as a failure.
- Silence is not success: a check that could not run says so. A script reports what it did and exits non-zero when it
  did not do it.
- Staying up is not hiding it: a service may log, retry and keep serving, but the failure surfaces where someone will
  look (status field, alert, non-zero exit).
- Prefer designs with fewer ways to fail (Ousterhout: define errors out of existence): fewer cases, each one loud.
- Test the failure paths that can happen: refused input, timeout, missing file, and the message each one gives.

## Duplication

Duplication is far cheaper than the wrong abstraction (Metz).

- Look-alike code serving different purposes stays separate.
- Extract only when obviously one concept: one name fits every caller, and it changes for the same reason. A helper
  needing a parameter that says which caller it serves fails this.
- No abstraction for hypothetical reuse: wait for the second real use.
- Search the repo for an existing helper before writing one.

## Modules and types

- One file, one concern (and/or and question tests). Exports: a small, documented contract.
- Composition over inheritance: plain data, factories, functions. Classes only where a framework requires them.
- Structural code (page frame, routing, head, errors, data fetching, state): find and name the framework's built-in way
  (Nuxt layouts, not a hand-made frame). Build your own only when none fits, and say why.
- A unit knows just enough for its job; dependencies point one way (layers: project CLAUDE.md).

## TypeScript

- No `any` (use `unknown`, then narrow). No `enum` (`as const` arrays and unions).
- Several kinds of a thing: discriminated union (`kind` field, each kind its own exact fields), not optional fields and
  flags. Model: liftingApp's `PlannedExercise`.
- Exported functions declare return types. `import type` for type-only imports.
- `!` only where an invariant guarantees the value; comment why only when the reason isn't visible in the surrounding
  lines.
- No module top-level side effects beyond `const` definitions.
- Plain JavaScript that must run without a build: JSDoc types, checked with `checkJs`, same rules.

## Tests

- Every public function you write or change has tests; `describe`/`it` read as specifications.
- Pin the why and the edge cases, not only the happy path. Refactor only under a passing suite.
- Never delete, skip or weaken a test to make it pass; never special-case code for a test.
- Fake what is dangerous or slow (secrets, root, live firewalls, Docker, network, destructive commands), each fake of
  the real shape. Call the code under test through the entry point its real caller uses (e.g. inside the same
  `if ... | tee` a shell caller wraps it in), never a shortcut into its inside.
- Safety test (refusals, guards, permission checks): shown failing on the code without the fix before it counts.
- Repo tests also pass in real CI (`ci-run`): stand-ins miss differences between Matt's PC and the CI container.
- Test a documented bound at the bound, with input that reaches it; random sampling does not test a bound.
- Tiers: (1) every commit: format, typecheck, the tests the change can affect; (2) while working: the area's browser
  specs; (3) full checks (`npm run ci:full`, `ci-run` with a commit, a rehearsal, a burn-in) only in the night run or
  when Matt asks, never per round or fix. `main` does not move by day; the night run merges the branches Matt marked
  done once the full suite passes on the combined candidate. Full CI runs on the home server with `ci-run` and never
  blocks a push. Commands: project CLAUDE.md.
- Follow-up commit changing only comments or documentation: format and typecheck only. The report names the head the
  full suite ran on (the night candidate's head) and the final head; the diff shows every changed line is a comment line
  (or a documentation file no code reads). A code token, test title, or a string a test or the app matches on is not
  comment-only.

## Formatting

Prettier in every JS/TS/Vue/CSS/JSON/Markdown project. Where missing, set it up: `printWidth` 120,
`proseWrap: "preserve"`, `format` and `format:check` scripts, and the check in the pre-push hook (localCI); never a
GitHub Actions workflow. The one-time reformat is its own commit. Comments and Markdown are hand-wrapped at 120, because
Matt's VS Code wraps at column 120. Other languages: formatter only when Matt asks.

## Writing

- Only the plain hyphen (-) in code, comments, docs and commits; no en or em dashes. Use a colon, comma, parentheses or
  a new sentence.
- Code files are ASCII only (comments, identifiers, config, commit messages): `-`, `->`, `...` for box-drawing lines,
  arrows and ellipsis characters. Non-ASCII only in user-visible text where the content needs it, and in test data that
  tests it.
- Matt's writing is his. Personal prose (blog posts, about page, service descriptions, quotes) is never LLM text: drafts
  are marked placeholders (liftingApp: `placeholderCopy()`, elsewhere an equivalent marker), never unmarked, until he
  rewrites them. Never strip an existing `placeholderCopy()` wrapper (or equivalent marker) without asking.
- Interface text (labels, hints, errors, empty states, how-a-tool-works explanations): written directly.
- Small spelling or grammar fixes to his prose: fine without asking, in text the task already changes; list each in the
  report for him to confirm; raise others there.
- A document visibly saying Claude wrote it (privacy policy): edit directly, never wrap as a placeholder; keep its "Last
  updated" date current.
- Unsure whether text is his prose: ask.
- Labels in Title Case: buttons, menu items, switches, field labels, legends, headings ("Add Client", "Delete Set",
  "Sign In with Google"). Short words (a, and, of, to, with) stay lower case mid-label; a unit in brackets keeps its
  case ("Work (sec)", "Weight (kg)"). Sentence case: hints, errors, confirm questions, tooltips, status lines, drop-down
  or radio choices.
- No trailing ellipsis on buttons or menu items, even ones that open a dialog ("Deload", not "Deload..."). Raise one
  found on an existing button in the report.

## Interface controls

Every project, private tools included.

- On/off settings: switches, never a lone checkbox. Checkboxes choose several from a list (weeks, muscles), each one of
  a set.
- Content on cards, never loose on the page background. A page is a column of cards: each block (prose, form, list,
  table, set of facts) on a card or the library's raised equivalent. Only the page title, one line of intro or status,
  and standalone actions or links go on the background. Sub-sections use the library's layering (inner cards or panels),
  never a heading over loose text. Text cards have padding. Check a screenshot at phone and desktop width: a paragraph,
  list or table touching the background needs a card.
- Search bar: the library's `SearchCard`, as on the Study Catalog. On a card, "Showing 12 of 66 studies" at its top,
  then the bar with a magnifying glass inside, placeholder "Search" (or what it searches: "Search by name, muscle group,
  or movement"), no visible label, an x on its right that clears it.
- Destructive actions ask first, in two colours. A button that starts something that deletes, removes, signs out or
  otherwise ends something: library warning style (orange), opens a confirmation. The confirmation's button: danger
  style (red), the only red on a button. Confirming something harmless (send, copy, apply): primary style. Exception:
  removing an unsaved item inside a form (Cancel would discard it anyway) is one click, still warning style. The label
  carries the meaning; colour is never the only cue.
- Nothing moves when a control appears or changes mode: reserve its space (`visibility: hidden`, not `display: none`);
  measure positions in a test or screenshot, never eyeball them.

## Public-facing sites and apps

Private tools are exempt.

- WCAG 2.2 AA, verified with axe. Theme color tokens, never hard-coded colors; a contrast regression is a bug. Semantic
  HTML; labeled controls; fieldset + legend for groups; errors tied to fields and announced; keyboard + visible focus;
  focus moves on content change; correct autocomplete/inputmode; not color alone; reduced motion; real alt text.
- Usability (Krug, "Don't Make Me Think"): self-evident, scannable, obvious clicks, one main action per page, visible
  navigation, conventions over novelty. Check with the trunk test. Suggest copy cuts; the words stay Matt's.
- Accessibility or usability gaps in UI you touch: flag them, with fixes offered as cleanups.

## Staying in scope

Change only what the task asks. Unneeded fixes or cleanups: raise them in the report, don't make them.

## Review before presenting

Passing tests do not finish code. Before presenting any code change (commit proposal, handoff, final report), do these
in order. A touched function is one this task wrote or changed.

1. Format, typecheck and the affected tests pass (full suite: night run or when Matt asks, per the testing tiers).
2. Measure every touched function: `node ~/repos/codingStandards/measure/measure.js` (see the repo's README.md). Never
   estimate. No Python mode: complexipy plus a small `ast` script, same thresholds. Thresholds: 20 lines of code (no
   blanks or comments), cognitive complexity 10, nesting depth 2, 3 parameters. Over a threshold: not automatically
   wrong, but never silent; refactor it or justify it in the report. A split that makes code harder to read is not the
   fix.
3. Readability pass: read each touched function by the readability test, checking Explicit over implicit and
   Duplication. A clean measure means small, not readable; the `Magic` column (bare numbers, bitwise operators) shows
   where to look first.
4. Refactor to these standards; rerun the affected tests; remeasure.
5. Report: largest measurements and anything over a threshold (with why it stays), readability findings, what was
   refactored and why, open judgment calls.

No code in the change: say so, skip the review.

## Commits

- Imperative subject; body at most two short sentences (what and why). Implementation detail goes in the review report,
  not the commit. Never details of Matt's machines, network or servers.
- Atomic: refactors separate from behavior changes.
- No AI attribution (Co-Authored-By or similar) in commits or pull requests.

## Sources

Ousterhout, _A Philosophy of Software Design_; Fowler, _Refactoring_; Metz, _Practical Object-Oriented Design_ and "The
Wrong Abstraction"; Martin, _Clean Code_; Hunt and Thomas, _The Pragmatic Programmer_; Shore, "Fail Fast"; _The Zen of
Python_.
