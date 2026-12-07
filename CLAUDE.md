# codingStandards

Matt's coding standards, exemplars and checking tools. `README.md` says what it holds and how the tools are used: read
it first. General workflow: the global CLAUDE.md. Commit and comment style: codingStandards.md. This file: repo-specific
only.

## Commands

- `npm test`: Vitest, single run (`npm run test:watch` to watch). Tests in `tests/`; `tests/measure.test.js` measures
  the fixtures in `tests/fixtures/` with the real ESLint, against counts by hand (in each fixture's header comment).
- `npm run typecheck`: `checkJs` over the tools and tests, from their JSDoc (`tsconfig.json`). Must pass.
- `npm run format`: Prettier on every file; `npm run format:check` only reports. Format before proposing a commit.
- `npm run measure -- <args>`: the measuring tool on this repo (or `node measure/measure.js` from any project).

## Rules that are easy to break

- The tools hold themselves to the standards: measure this repo's own changes before every commit.
- Plain JavaScript typed with JSDoc, like liftingSchoolUI: the tools run straight from this folder with Node, no build.
- Measuring depends on ESLint's wording: it reads each value from a rule's message text, and stops with an error when
  the text no longer holds one (never reads it as 0). After upgrading ESLint or `eslint-plugin-sonarjs`, run the tests:
  fixtures fail if a rule's wording or report location changed.
