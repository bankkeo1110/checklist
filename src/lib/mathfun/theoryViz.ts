// Pure helpers for the theory pictures (components/mathfun/TheoryViz.tsx), kept apart so scripts can import them.

export const VIZ_TYPES = ["place", "frac", "mixed", "round", "ladder", "shift", "chips", "shape", "grid100", "parts", "motion", "cubes", "piechart", "bars", "bag", "column", "percentbar"] as const;

/** `[[...]]` on its own line → the spec inside, else null. */
export const vizSpec = (line: string) => line.trim().match(/^\[\[(.+)\]\]$/)?.[1] ?? null;

export function shiftResult(n: string, steps: number) {
  const [ip, dp = ""] = n.split(",");
  const digits = (ip + dp).split("");
  let comma = ip.length + steps;
  const added: number[] = [];
  while (comma > digits.length) { digits.push("0"); added.push(digits.length - 1); }
  let front = 0;
  while (comma < 1) { digits.unshift("0"); comma++; front++; }
  const shiftedAdded = added.map((i) => i + front).concat(Array.from({ length: front }, (_, i) => i));
  const from = ip.length + front;
  const dPart = digits.slice(comma).join("").replace(/0+$/, "");
  const iPart = digits.slice(0, comma).join("").replace(/^0+(?=\d)/, "") || "0";
  return { digits, comma, from, added: shiftedAdded, text: dPart ? `${iPart},${dPart}` : iPart };
}
