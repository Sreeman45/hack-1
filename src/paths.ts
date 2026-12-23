import { lstatSync, realpathSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";

/** The real location of a path whose last parts may not exist yet. A link whose target is missing is an error. */
function realLocation(path: string): string {
  if (lstatSync(path, { throwIfNoEntry: false })) return realpathSync.native(path);
  return join(realLocation(dirname(path)), basename(path));
}

/**
 * Turns a path from the command line into a real, absolute path below the project folder, or throws.
 * Links and junctions are followed first, so one that leads out of the project is rejected too.
 */
export function projectPath(argument: string, option: string, projectDir = process.cwd()): string {
  const root = realpathSync.native(projectDir);
  const inside = root.endsWith(sep) ? root : root + sep;
  const rejected = `${option} must be a path below the project folder ${root}`;
  // relative() ignores letter case on Windows, so this also gives the path the project folder's own spelling.
  const wanted = resolve(root, relative(root, resolve(root, argument)));
  if (!wanted.startsWith(inside)) throw new Error(rejected);
  let real: string;
  try {
    real = realLocation(wanted);
  } catch {
    throw new Error(`${rejected}, and every link in it must lead somewhere`);
  }
  if (!real.startsWith(inside)) throw new Error(rejected);
  return real;
}
