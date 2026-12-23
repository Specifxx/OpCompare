import type { CSSProperties } from "react";

// A table on a phone (.pt in globals.css): two lines a row instead of a table wider than the screen, whose price stood off its right
// edge. The rows are the same HTML at every width; only the <table> says how a phone lays them out.

/**
 * `head`: the column names, in order. `main`: the column (1 = the first) whose number stands beside the row's name on a phone, or
 * "each" where every column counts the same (a price for each market). The other cells stand under the name, after their column's
 * name; `null` is a column whose cells need none ("Super Rare"). The name is the first column, or the second where the first is the
 * row's place in a list (`numbered`) or is itself the number (`main` 1: a release date).
 */
export function phoneTable(head: readonly (string | null)[], main: number | "each", numbered = false): { className: string; style: CSSProperties } {
  const style: Record<string, string | number> = main === "each" ? { "--n": Math.min(head.length - 1, 3) } : {};
  const name = numbered || main === 1 ? 2 : 1;
  head.forEach((h, i) => {
    if (h && i + 1 > name && i + 1 !== main) style[`--l${i + 1}`] = JSON.stringify(`${h} `);
  });
  return { className: `pt pt-${main === "each" ? "each" : `m${main}`}${numbered ? " pt-n" : ""}`, style: style as CSSProperties };
}
