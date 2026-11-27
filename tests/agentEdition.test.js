import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** The repo root: the agent edition and the full text sit there, and git commands run there. */
const repoRoot = `${fileURLToPath(new URL("..", import.meta.url))}`;

/** The marker line the agent edition carries: the commit of codingStandards.md it was last edited from. */
const sourceCommitPattern = /as of commit ([0-9a-f]{40})\b/;

/**
 * The recorded source commit.
 * @returns {string} the full commit hash
 * @throws {Error} naming the expected marker, when the agent edition has none
 */
function readRecordedCommit() {
  const agentEdition = readFileSync(`${repoRoot}codingStandards.agent.md`, "utf8");
  const commit = sourceCommitPattern.exec(agentEdition)?.[1];
  if (commit === undefined) {
    throw new Error(
      "codingStandards.agent.md has no source marker. Expected a comment: <!-- Edited by hand from codingStandards.md as of commit <40-character hash>. -->",
    );
  }
  return commit;
}

/**
 * Runs git in the repo root.
 * @returns {number} git's exit status
 * @throws {Error} when git cannot start or times out (the check could not run)
 */
function gitStatus(/** @type {string[]} */ args) {
  const result = spawnSync("git", args, { cwd: repoRoot, encoding: "utf8", timeout: 20_000 });
  if (result.status === null)
    throw new Error(`git ${args.join(" ")} could not run: ${result.error?.message ?? "no exit status"}`);
  return result.status;
}

describe("the agent edition of the standards", () => {
  it("records the full commit of codingStandards.md it was edited from", () => {
    expect(readRecordedCommit()).toMatch(/^[0-9a-f]{40}$/);
  });

  it("names a commit that exists in this repo", () => {
    const recorded = readRecordedCommit();
    // Any nonzero status (128 for an unknown hash) means the commit is not there.
    expect(gitStatus(["cat-file", "-e", `${recorded}^{commit}`]), `commit ${recorded} is not in this repo's history`).toBe(0);
  });

  it("is as new as codingStandards.md, committed or not", () => {
    const recorded = readRecordedCommit();
    // `git diff --quiet` exits 1 when the file differs from the recorded commit's copy, and above 1 when git fails.
    const status = gitStatus(["diff", "--quiet", recorded, "--", "codingStandards.md"]);
    expect(
      status,
      [
        `codingStandards.md differs from its copy at commit ${recorded} (or git failed), so codingStandards.agent.md may be stale.`,
        `See what changed: git diff ${recorded} -- codingStandards.md`,
        "Then follow the update checklist in README.md and record the new commit in the agent edition's first comment.",
      ].join("\n"),
    ).toBe(0);
  });
});
