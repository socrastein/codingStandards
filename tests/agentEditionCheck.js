import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

/** The marker the agent edition carries: the commit of codingStandards.md it was last edited from. */
const sourceCommitPattern = /as of commit ([0-9a-f]{40})\b/;

/**
 * Runs git in a folder.
 * @returns {number} git's exit code
 * @throws {Error} when git cannot start or times out (the check could not run)
 */
function gitExitCode(/** @type {string} */ folder, /** @type {string[]} */ args) {
  // An exported GIT_DIR (some hooks set it) would send git to another repo, so these three are removed.
  const { GIT_DIR, GIT_INDEX_FILE, GIT_WORK_TREE, ...env } = process.env;
  const result = spawnSync("git", args, { cwd: folder, encoding: "utf8", timeout: 20_000, env });
  if (result.status === null)
    throw new Error(`git ${args.join(" ")} could not run: ${result.error?.message ?? "no exit status"}`);
  return result.status;
}

/**
 * Checks that the agent edition in a folder is as new as the full text there.
 * @param {string} folder the folder holding codingStandards.md and codingStandards.agent.md, inside a git repo
 * @returns {string | undefined} what is wrong, in words that say what to do, or undefined when the edition is current
 * @throws {Error} when git cannot run (that is neither current nor stale)
 */
export function agentEditionProblem(folder) {
  const agentEdition = readFileSync(path.join(folder, "codingStandards.agent.md"), "utf8");
  const recorded = sourceCommitPattern.exec(agentEdition)?.[1];
  if (recorded === undefined) {
    return "codingStandards.agent.md has no source marker. Expected a comment: <!-- Edited by hand from codingStandards.md as of commit <40-character hash>. -->";
  }
  if (gitExitCode(folder, ["rev-parse", "--git-dir"]) !== 0)
    throw new Error(`${folder} is not inside a git repo, so the check cannot run`);
  // Any nonzero exit (128 for an unknown hash) means the commit is not there.
  if (gitExitCode(folder, ["cat-file", "-e", `${recorded}^{commit}`]) !== 0) {
    return `The commit ${recorded} named in codingStandards.agent.md is not in this repo's history. Record a commit that is.`;
  }
  // `git diff --quiet` exits 0 for no difference, 1 for a difference, and above 1 when git fails.
  const diffExit = gitExitCode(folder, ["diff", "--quiet", recorded, "--", "codingStandards.md"]);
  if (diffExit === 0) return undefined;
  if (diffExit > 1) throw new Error(`git diff ${recorded} -- codingStandards.md failed with exit code ${diffExit}`);
  return [
    `codingStandards.md has changed since commit ${recorded}, so codingStandards.agent.md may be stale.`,
    `See what changed: git diff ${recorded} -- codingStandards.md`,
    "Then follow the update checklist in README.md and record the new commit in the agent edition's first comment.",
  ].join("\n");
}
