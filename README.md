# codingStandards

How Matt writes code, in every project: the standards themselves, the exemplars that show them, and the tools that check what
a tool can check. Every project's CLAUDE.md, and Matt's global one, point here instead of keeping their own copy.

- `codingStandards.md`: the standards. Matt's global CLAUDE.md imports it, so every Claude Code session on every project loads it.
- `exemplars.md`: the standards shown on real code, before and after, collected from code reviews.
- `measure/`: the function measuring tool for the code review gate (below).
- `documentation/`: outside reference sources (security, architecture, user experience) and faithful condensed maps of
  them, for the standards to cite (none cites them yet). Its `AGENTS.md` says how to read and add to it.

## Measuring functions (the code review gate)

`measure/` measures every function a change touches: lines of code (without blank lines and comments), SonarSource's cognitive
complexity, cyclomatic complexity, nesting depth and parameters, with each value over its threshold marked `!`. It reads
JavaScript, TypeScript and Vue components, and runs from inside any project, with no setup in that project:

```sh
node ~/repos/codingStandards/measure/measure.js                 # the uncommitted work (staged, unstaged and untracked)
node ~/repos/codingStandards/measure/measure.js --base main     # everything the branch changed since it left main
node ~/repos/codingStandards/measure/measure.js src/a.ts        # every function in the named files
node ~/repos/codingStandards/measure/measure.js --all           # every function in every tracked source file
node ~/repos/codingStandards/measure/measure.js --json --all    # the measures as one JSON document, for a tool to read
```

With `--json`, the output is an array with one object per measured function, in the table's order (hardest first). Each object
holds the function's name, its file relative to the repository root, and where it starts and ends (`startLine` and `endLine` are
1-based lines, `startColumn` and `endColumn` 0-based columns, so a tool can match the function it located itself), its measures
(`linesOfCode`, `cognitiveComplexity`, `cyclomaticComplexity`, `nestingDepth`, `parameterCount`, `magicCount`), and `overThreshold`,
the measures that are over their thresholds. An empty array means there was nothing to measure.

The thresholds are in `measure/thresholds.js`: 20 lines, cognitive complexity 10, nesting depth 2, 3 parameters. A value over
one is not automatically wrong, but it is never let through silently: it is refactored, or its size is justified in the commit
proposal. A test file's `describe` callbacks are left out, since they only group tests; the tests inside them are measured.

The `Magic` column counts the bare numbers and bitwise operators in each function, the usual signs of knowledge the code
doesn't explain (a protocol constant, `>>> 0`, a bit mask). It has no threshold: it points the readability pass at the
functions to read most carefully, and a count is fine once each one is named or sourced. It leaves out 0, 1, -1 and 2, array
indexes, default parameter values, numbers named by an object key (`{ radius: 6.2 }`), TypeScript's numeric types and
enums, and test files, whose literal expected values are the specification. Numbers at a module's top level belong to no
function and are not counted. It counts constants, not the bugs they can hide: only reading catches those.

The measures come from ESLint's own rules and `eslint-plugin-sonarjs`, each set to a maximum of 0 so it reports a value for
every function, which `measure/` matches to the function it is about. The project's own ESLint config, if it has one, is not
used. First use on a machine: `npm install` in this repo.

## The agent edition

`codingStandards.agent.md` is the short form of `codingStandards.md` (the rules without the reasoning), for a coding
subagent's system prompt. It is edited by hand, never generated. Its first comment records the commit of
`codingStandards.md` it was edited from, and `tests/agentEdition.test.js` fails when the full text has changed since.

When you change `codingStandards.md`, or the test fails:

1. Read what changed: `git diff <recorded commit> -- codingStandards.md`.
2. Carry each change into the agent edition in its short form, with the same meaning. A rule that was left out on purpose
   stays out; add a rule that is new.
3. Replace the commit in the comment with the commit that holds the full-text change. That commit has to exist first, so
   the full-text commit comes first and fails this test until the next commit (the edition's) records its hash; only the
   second commit is green.
4. Run `npx vitest run tests/agentEdition.test.js`, `npm run typecheck` and `npm run format:check`; show Matt the diff of the edition to approve.

## Planned

Standards that a tool could check, so the prose can drop them (roughly in order of value):

- **Function shape as lint**: the same measures as `measure/`, plus `no-nested-ternary`, as warnings in each project's editor.
- **A switch case is one call**: `no-restricted-syntax`, flagging a `case` whose body is more than a single `return` of a call.
- **No calls nested as arguments**: `no-restricted-syntax`, flagging a call argument that is itself a call with arguments. Only
  approximate (it cannot tell `value.trim()` from real work), so a warning that prompts a look.
- **Booleans read as predicates**: `@typescript-eslint/naming-convention` (`is`, `has`, `can`, `should`).
- **No cryptic abbreviations**: CSpell over identifiers, with the abbreviation whitelist as its dictionary.
- **JSDoc on every export**: `eslint-plugin-jsdoc` (`@param` and `@returns` present; whether they say something stays judgment).
- **TypeScript rules**: `typescript-eslint` (no `any`, explicit return types on exports, `import type`, no `enum`, `!` warned).
- **Dependency direction**: `dependency-cruiser`, for a project with layers (liftingApp's `types ← factories ← validate/derive ← UI`).
- **Dead code**: `knip` (unused exports, files and dependencies).
- **Every public function tested**: Vitest coverage thresholds (approximate: coverage shows code ran, not that its edge cases
  are pinned down).
