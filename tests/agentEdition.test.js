import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { agentEditionProblem } from "./agentEditionCheck.js";

/** The repo root, where the real agent edition and full text sit. */
const repoRoot = fileURLToPath(new URL("..", import.meta.url));

/** Temp repos made by the tests, removed after each. */
/** @type {string[]} */
const tempFolders = [];

afterEach(() => {
  for (const folder of tempFolders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

/**
 * A temp git repo with a committed full text, and an agent edition whose text the given function makes.
 * @param {(commit: string) => string} markerFor the agent edition's text, given the full text's commit
 * @returns {string} the repo folder
 */
function makeRepo(markerFor) {
  const folder = mkdtempSync(path.join(tmpdir(), "agent-edition-"));
  tempFolders.push(folder);
  // An exported GIT_DIR would send these commands into another repo, so it is removed.
  const { GIT_DIR, GIT_INDEX_FILE, GIT_WORK_TREE, ...env } = process.env;
  const git = (/** @type {string[]} */ ...args) => execFileSync("git", args, { cwd: folder, encoding: "utf8", env }).trim();
  git("init", "-q");
  writeFileSync(path.join(folder, "codingStandards.md"), "Full text.\n");
  git("add", "codingStandards.md");
  git("-c", "user.name=test", "-c", "user.email=test@example.com", "commit", "-q", "-m", "Full text");
  writeFileSync(path.join(folder, "codingStandards.agent.md"), markerFor(git("rev-parse", "HEAD")));
  return folder;
}

const recordsCommit = (/** @type {string} */ commit) => `<!-- Edited by hand as of commit ${commit}. -->\nShort.\n`;

describe("agentEditionProblem", () => {
  it("finds nothing wrong when the full text is as it was at the recorded commit", () => {
    expect(agentEditionProblem(makeRepo(recordsCommit))).toBeUndefined();
  });

  it("says the edition may be stale, naming the diff to read, when the full text changed in a commit", () => {
    const folder = makeRepo(recordsCommit);
    writeFileSync(path.join(folder, "codingStandards.md"), "Full text, changed.\n");
    const problem = agentEditionProblem(folder);
    expect(problem).toContain("may be stale");
    expect(problem).toContain("git diff");
  });

  it("says the same for a change not yet committed", () => {
    const folder = makeRepo(recordsCommit);
    writeFileSync(path.join(folder, "codingStandards.md"), "Not committed yet.\n");
    expect(agentEditionProblem(folder)).toContain("may be stale");
  });

  it("says the marker is missing, with the expected form", () => {
    expect(agentEditionProblem(makeRepo(() => "Short.\n"))).toContain("no source marker");
  });

  it("says a recorded commit that is not in the history is not there, not that the text is stale", () => {
    const problem = agentEditionProblem(makeRepo(() => recordsCommit("0".repeat(40))));
    expect(problem).toContain("not in this repo's history");
    expect(problem).not.toContain("stale");
  });
});

describe("agentEditionProblem when the check cannot run", () => {
  it("throws, rather than calling the edition stale, when the folder is not in a git repo", () => {
    const folder = mkdtempSync(path.join(tmpdir(), "agent-edition-nogit-"));
    tempFolders.push(folder);
    writeFileSync(path.join(folder, "codingStandards.agent.md"), recordsCommit("1".repeat(40)));
    expect(() => agentEditionProblem(folder)).toThrow("cannot run");
  });

  it("throws when git cannot be started", () => {
    const folder = makeRepo(recordsCommit);
    const savedPath = process.env.PATH;
    process.env.PATH = "";
    try {
      expect(() => agentEditionProblem(folder)).toThrow("could not run");
    } finally {
      process.env.PATH = savedPath;
    }
  });
});

describe("the real agent edition", () => {
  it("is as new as the real codingStandards.md, committed or not", () => {
    expect(agentEditionProblem(repoRoot)).toBeUndefined();
  });
});
