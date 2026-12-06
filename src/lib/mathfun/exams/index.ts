import type { Exam } from "./types";
import { toan4Ck1De1 } from "./toan4-ck1-de1";
import { toan4Ck1De2 } from "./toan4-ck1-de2";
import { toan4Ck1De3 } from "./toan4-ck1-de3";
import { TOAN5_CK1, paper } from "./toan5-hk1";

export const EXAMS: Exam[] = [...TOAN5_CK1, toan4Ck1De1, toan4Ck1De2, toan4Ck1De3];

const variants = new Map<string, Exam>();

/** A paper as served for one lần làm: variant 0 is the paper itself, later variants (lớp 5 HK1 only) change the numbers. */
export function getExam(id: string, variant = 0): Exam | undefined {
  const m = id.match(/^toan5-ck1-de(\d+)$/);
  if (!variant || !m || !EXAMS.some((e) => e.id === id)) return EXAMS.find((e) => e.id === id);
  const key = `${id}#${variant}`;
  if (!variants.has(key)) variants.set(key, paper(Number(m[1]), variant));
  return variants.get(key);
}

export * from "./types";
