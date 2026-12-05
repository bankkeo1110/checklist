// Parent "làm lại từ đầu" for one phần (a lesson or a mock-exam paper): the time it was reset.
// Anything done on that phần before then (badge, exam attempts, device saves) no longer counts.

export type Resets = Record<string, string>; // key → ISO time

export function parseResets(json: string | null | undefined, examResetAt?: Date | string | null): Resets {
  let r: Resets = {};
  try { r = JSON.parse(json ?? '{}') ?? {}; } catch { /* bad json = no resets */ }
  // the first version reset every paper at once
  if (examResetAt) r['toan*'] = new Date(examResetAt).toISOString();
  return r;
}

/** When `key` was last reset (ms), 0 if never. */
export function resetTime(r: Resets, key: string): number {
  const own = r[key] ? Date.parse(r[key]) : 0;
  const all = key.startsWith('toan') && r['toan*'] ? Date.parse(r['toan*']) : 0;
  return Math.max(own, all);
}
