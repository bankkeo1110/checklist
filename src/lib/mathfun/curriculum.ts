import { LESSONS_HK1 } from './curriculum-hk1';
import { LESSONS_HK2 } from './curriculum-hk2';
import { LESSON_DOI_DON_VI_NHAM, LESSON_HON_SO, LESSON_NHAN_CHIA_NHAM, LESSON_SO_TU_NHIEN } from './curriculum-kn';
import { THINK_SHARE, TU_DUY } from './curriculum-tuduy';
import { EXAM_LEVEL, EXAM_SHARE } from './curriculum-exam';
import { pick, type Lesson } from './qutil';
import { THEORY } from './theory';

/**
 * Topics the Kết nối tri thức book teaches in the other semester than the older curriculum files
 * say: circles close HK1 (Chủ đề 5), ratios and percentages open HK2 (Chủ đề 7).
 */
const KNTT_SEMESTER: Record<string, 1 | 2> = { 'hk2-hinh-tron': 1, 'hk1-ti-so-phan-tram': 2 };

/**
 * Every lesson mixes three levels, like a real test: ~40% basic drill (nhận biết), ~35% exam-level
 * items (EXAM_LEVEL, mostly typed answers) and ~25% multi-step tư duy word problems.
 */
export const LESSONS: Lesson[] = [LESSON_SO_TU_NHIEN, LESSON_HON_SO, LESSON_NHAN_CHIA_NHAM, LESSON_DOI_DON_VI_NHAM, ...LESSONS_HK1, ...LESSONS_HK2].map((l) => {
  const think = TU_DUY[l.id] ?? [], exam = EXAM_LEVEL[l.id] ?? [];
  return {
    ...l,
    ...THEORY[l.id],
    semester: KNTT_SEMESTER[l.id] ?? l.semester,
    gen: () => {
      const r = Math.random();
      if (r < THINK_SHARE && think.length) {
        const [kind, gen] = pick(think);
        return { ...gen(), kind };
      }
      if (r < THINK_SHARE + EXAM_SHARE && exam.length) {
        const [kind, gen, typed] = pick(exam);
        return { ...gen(), kind, typed: !!typed };
      }
      return l.gen();
    },
  };
});
