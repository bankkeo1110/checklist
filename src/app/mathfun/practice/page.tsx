'use client';

import { Suspense, useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { parseVN, sameAnswer } from '@/lib/mathfun/qutil';
import { loadExamScores } from '@/lib/mathfun/examProgress';
import { freshQuestion, TOPICS, TOPIC_CATEGORIES, type Topic, type Question, type Category } from '@/lib/mathfun/questions';
import { shuffle } from '@/lib/mathfun/qutil';
import { addCredit, clearedTopics, hasClearedBefore, markCleared } from '@/lib/mathfun/footballCredit';
import { LESSONS } from '@/lib/mathfun/curriculum';
import { ISLANDS, allIslandsComplete, islandOfLesson, islandProgress, nextLessonId, withLocalClears } from '@/lib/mathfun/islands';
import MathText from '@/components/mathfun/MathText';
import Battle from '@/components/mathfun/Battle';
import {
  TARGET_POINTS, CHALLENGE_TOPIC, RETRY_AFTER, calcScore, isSessionComplete,
  calcAccuracy, getPointsDelta, starsForAccuracy, rewardMinutes, CHALLENGE_BONUS_MIN, tallyByKind, type LogItem,
} from '@/lib/mathfun/practice-logic';

const LEGACY_ORDER: Category[] = ['numbers', 'fractions', 'measurement-geometry', 'problem-solving'];

interface AuthUser { studentId: number; name: string; }
interface BadgeResult { badge: string; isNew: boolean; isUpgrade: boolean; previousBadge: string | null; }
interface Badge { topic: string; badge: string; bestScore: number; }

const BADGE_EMOJI: Record<string, string> = { bronze: '🥉', silver: '🥈', gold: '🥇', perfect: '👑' };
const BADGE_LABEL: Record<string, string> = {
  bronze: 'Huy hiệu Đồng', silver: 'Huy hiệu Bạc', gold: 'Huy hiệu Vàng', perfect: 'Vương miện Hoàn hảo!',
};

// v3: one save per exercise, including the question on screen and the retry queue, so leaving
// mid-fight and coming back picks up exactly where the kid was. Older saves are ignored.
const PROGRESS_KEY = 'mathapp_session_progress_v3';
const PROGRESS_TTL = 14 * 24 * 60 * 60 * 1000;

type Phase = 'setup' | 'theory' | 'playing' | 'result';

interface Stats {
  points: number;
  correctCount: number;
  totalAnswered: number;
  streak: number;
  bestStreak: number;
}

interface SavedProgress extends Stats {
  topic: Topic;
  /** The question on screen, not yet answered — null between an answer and the next question. */
  question: Question | null;
  retry: { q: Question; due: number }[];
  asked: number;
  /** Question texts already asked this session, so a resumed fight doesn't repeat them either. */
  seen?: string[];
  /** Every answer so far, for the end-of-fight stats by dạng toán. */
  log?: LogItem[];
  /** The question on screen is a second try at a missed one. */
  questionIsRetry?: boolean;
  savedAt: number;
}

const ZERO: Stats = { points: 0, correctCount: 0, totalAnswered: 0, streak: 0, bestStreak: 0 };

const CHALLENGE_META = { emoji: '🐲', label: 'Thử thách tổng hợp', color: 'bg-purple-100 border-purple-400 text-purple-800' };

function metaOf(topic: Topic) {
  if (topic === CHALLENGE_TOPIC) return CHALLENGE_META;
  return TOPICS.find((t) => t.id === topic) ?? { emoji: '❓', label: String(topic), color: 'bg-gray-100 border-gray-300 text-gray-700' };
}

/** Who the kid is fighting on this exercise. */
function guardOf(topic: Topic) {
  if (topic === CHALLENGE_TOPIC) return { guard: '🐲', guardName: 'Rồng Thử Thách' };
  const island = islandOfLesson(String(topic));
  return island ? { guard: island.guard, guardName: island.guardName } : { guard: '👾', guardName: 'Quái vật Toán học' };
}

// ── Sound effects via Web Audio API ──────────────────────────────────────────

function playSound(correct: boolean) {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (correct) {
      [523, 659, 784].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = ctx.currentTime + i * 0.12;
        gain.gain.setValueAtTime(0.25, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.start(t);
        osc.stop(t + 0.3);
      });
    } else {
      [380, 260].forEach((startFreq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sawtooth';
        const t = ctx.currentTime + i * 0.25;
        osc.frequency.setValueAtTime(startFreq, t);
        osc.frequency.exponentialRampToValueAtTime(startFreq * 0.55, t + 0.22);
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.start(t);
        osc.stop(t + 0.22);
      });
    }
  } catch { /* audio not supported */ }
}

// ── Session progress persistence ──────────────────────────────────────────────

function readAll(): Record<string, SavedProgress> {
  try {
    const all: Record<string, SavedProgress> = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}');
    for (const [k, v] of Object.entries(all)) {
      if (!v || Date.now() - v.savedAt > PROGRESS_TTL) delete all[k];
      // A học kì 1 fight saved before thể tích was taken out of it still holds m³/dm³/cm³ questions.
      else if (!k.startsWith('hk2-') && /m³|dm³|cm³/.test(JSON.stringify([v.question, v.retry]))) delete all[k];
    }
    return all;
  } catch { return {}; }
}

function writeAll(all: Record<string, SavedProgress>) {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(all)); } catch { /* ignore */ }
}

function saveProgress(p: Omit<SavedProgress, 'savedAt'>) {
  const all = readAll();
  all[String(p.topic)] = { ...p, savedAt: Date.now() };
  writeAll(all);
}

function loadProgress(topic: Topic): SavedProgress | null {
  return readAll()[String(topic)] ?? null;
}

/** Exercises left half-done (at least one answer given), most recent first. */
function listProgress(): SavedProgress[] {
  return Object.values(readAll()).filter((p) => p.totalAnswered > 0).sort((a, b) => b.savedAt - a.savedAt);
}

function clearProgress(topic: Topic) {
  const all = readAll();
  delete all[String(topic)];
  writeAll(all);
}

// ── Component ─────────────────────────────────────────────────────────────────

function PracticeApp() {
  const searchParams = useSearchParams();
  const topicParam = searchParams.get('topic') as Topic | null;

  const [phase, setPhase] = useState<Phase>('setup');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<Topic>(topicParam ?? LESSONS[0].id);

  const lesson = LESSONS.find((l) => l.id === selectedTopic);
  const { guard, guardName } = guardOf(selectedTopic);

  const [question, setQuestion] = useState<Question | null>(null);
  const [isRetry, setIsRetry] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const [points, setPoints] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalAnswered, setTotalAnswered] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [earnedBadge, setEarnedBadge] = useState<BadgeResult | null>(null);
  const [rewardMin, setRewardMin] = useState(0);
  const [creditGranted, setCreditGranted] = useState(true);

  const [hitKey, setHitKey] = useState(0);
  const [hurtKey, setHurtKey] = useState(0);
  const [flash, setFlash] = useState<{ val: string; key: number } | null>(null);
  const flashKey = useRef(0);
  const pendingRef = useRef<{ points: number; correct: number; total: number; streak: number } | null>(null);
  const autoAdvanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Missed questions come back a few questions later instead of being lost.
  const retryRef = useRef<{ q: Question; due: number }[]>([]);
  const askedRef = useRef(0);
  const seenRef = useRef<Set<string>>(new Set());
  const logRef = useRef<LogItem[]>([]);
  const [resultLog, setResultLog] = useState<LogItem[]>([]);
  const [retryLeft, setRetryLeft] = useState(0);

  const [savedList, setSavedList] = useState<SavedProgress[]>([]);
  const [localCleared, setLocalCleared] = useState<string[]>([]);
  // Badges fetched (or no one signed in) — until then the challenge lock can't be judged.
  const [loaded, setLoaded] = useState(false);
  const done = withLocalClears(badges, localCleared);
  const challengeOpen = allIslandsComplete(done);
  const isDone = (id: string) => done.some((b) => b.topic === id);
  // Latest numbers, readable from callbacks so every save writes the current state.
  const statsRef = useRef<Stats>(ZERO);

  useEffect(() => {
    fetch('/api/mathfun/me').then((r) => r.json()).then((d) => {
      const u = d.user ?? null;
      setUser(u);
      if (u) {
        fetch(`/api/mathfun/students/${u.studentId}`).then((r) => r.json())
          .then((data) => {
            const bs: Badge[] = data.badges ?? [];
            setBadges(bs);
            // Any topic the server already has a badge for is cleared — sync it in so a
            // first "Đánh lại" on this device doesn't look like a fresh clear.
            bs.forEach((b) => markCleared(b.topic));
            setLocalCleared(clearedTopics());
          })
          .catch(() => { /* badges are decoration; the exercise works without them */ })
          .finally(() => setLoaded(true));
      } else {
        setLoaded(true);
      }
    }).catch(() => { setLoaded(true); /* not signed in / offline: practice still works, nothing is recorded */ });
  }, []);

  // Passed mock tests count toward the test island (and so toward the challenge lock).
  useEffect(() => { void loadExamScores().then(() => setLocalCleared(clearedTopics())); }, []);

  useEffect(() => {
    if (phase !== 'setup') return;
    /* eslint-disable react-hooks/set-state-in-effect -- localStorage is only readable after mount */
    setSavedList(listProgress());
    setLocalCleared(clearedTopics());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [phase]);

  useEffect(() => () => { if (autoAdvanceTimer.current) clearTimeout(autoAdvanceTimer.current); }, []);

  const nextQuestion = useCallback((topic: Topic = selectedTopic) => {
    const due = retryRef.current.findIndex((r) => r.due <= askedRef.current);
    let q: Question;
    if (due >= 0) {
      const item = retryRef.current.splice(due, 1)[0];
      setRetryLeft(retryRef.current.length);
      q = { ...item.q, choices: shuffle(item.q.choices) }; // same question, answers moved around
      setIsRetry(true);
    } else {
      q = freshQuestion(topic, seenRef.current);
      seenRef.current.add(q.question);
      setIsRetry(false);
    }
    askedRef.current++;
    setQuestion(q);
    setChosen(null);
    setIsCorrect(null);
    pendingRef.current = null;
    // Remember the question on screen, so coming back shows this very question again.
    saveProgress({ topic, ...statsRef.current, question: q, questionIsRetry: due >= 0, retry: retryRef.current, asked: askedRef.current, seen: [...seenRef.current], log: logRef.current });
  }, [selectedTopic]);

  const startGame = useCallback((topic: Topic, forceNew = false) => {
    if (forceNew) clearProgress(topic);
    const saved = forceNew ? null : loadProgress(topic);
    const stats: Stats = saved
      ? { points: saved.points, correctCount: saved.correctCount, totalAnswered: saved.totalAnswered, streak: saved.streak, bestStreak: saved.bestStreak ?? saved.streak }
      : ZERO;
    statsRef.current = stats;
    setSelectedTopic(topic);
    setPoints(stats.points);
    setCorrectCount(stats.correctCount);
    setTotalAnswered(stats.totalAnswered);
    setStreak(stats.streak);
    setBestStreak(stats.bestStreak);
    setEarnedBadge(null);
    setRewardMin(0);
    setFlash(null);
    retryRef.current = saved?.retry ?? [];
    askedRef.current = saved?.asked ?? 0;
    seenRef.current = new Set(saved?.seen ?? []);
    logRef.current = saved?.log ?? [];
    setRetryLeft(retryRef.current.length);
    const resumed = !!saved && saved.totalAnswered > 0;
    const hasTheory = LESSONS.some((l) => l.id === topic);
    // A lesson opens on its rule + examples; resuming jumps straight back into the fight.
    setPhase(hasTheory && !resumed ? 'theory' : 'playing');
    try { localStorage.setItem('mathapp_last_topic', String(topic)); } catch { /* ignore */ }
    if (saved?.question) {
      setQuestion(saved.question);
      setIsRetry(!!saved.questionIsRetry);
      setChosen(null);
      setIsCorrect(null);
      pendingRef.current = null;
    } else {
      nextQuestion(topic);
    }
  }, [nextQuestion]);

  // ?topic=… in the URL goes straight into that exercise.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStarted.current || !topicParam) return;
    // The mixed challenge is the final boss: a link to it only works once every island is cleared
    // (judged after the badges have loaded); otherwise the kid lands on the menu showing the lock.
    if (topicParam === CHALLENGE_TOPIC && !loaded) return;
    autoStarted.current = true;
    if (topicParam === CHALLENGE_TOPIC && !challengeOpen) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off start from the URL once badges are known
    startGame(topicParam);
  }, [topicParam, startGame, loaded, challengeOpen]);

  const handleAnswer = (choice: string) => {
    if (chosen || !question) return;
    setChosen(choice);
    const correct = sameAnswer(choice, question.answer);
    setIsCorrect(correct);

    const newTotal = totalAnswered + 1;
    const newCorrect = correctCount + (correct ? 1 : 0);
    const delta = getPointsDelta(streak, correct);
    const newPoints = calcScore(points, streak, correct);
    const newStreak = correct ? streak + 1 : 0;

    setTotalAnswered(newTotal);
    setCorrectCount(newCorrect);
    setPoints(newPoints);
    setStreak(newStreak);
    setBestStreak((b) => Math.max(b, newStreak));
    if (correct) setHitKey((k) => k + 1); else setHurtKey((k) => k + 1);

    playSound(correct);

    flashKey.current++;
    setFlash({ val: `${correct ? '-' : '+'}${Math.abs(delta)} HP`, key: flashKey.current });
    setTimeout(() => setFlash(null), 700);

    if (!correct) {
      retryRef.current.push({ q: question, due: askedRef.current + RETRY_AFTER });
      setRetryLeft(retryRef.current.length);
    }

    statsRef.current = {
      points: newPoints, correctCount: newCorrect, totalAnswered: newTotal, streak: newStreak,
      bestStreak: Math.max(statsRef.current.bestStreak, newStreak),
    };
    // Answered: saved without a question, so a return moves on instead of re-asking this one for free points.
    logRef.current = [...logRef.current, {
      kind: question.kind ?? metaOf(selectedTopic).label, question: question.question,
      answer: question.answer, chosen: choice, correct, retry: isRetry,
    }];
    saveProgress({ topic: selectedTopic, ...statsRef.current, question: null, retry: retryRef.current, asked: askedRef.current, seen: [...seenRef.current], log: logRef.current });
    pendingRef.current = { points: newPoints, correct: newCorrect, total: newTotal, streak: newStreak };

    if (correct) {
      if (autoAdvanceTimer.current) clearTimeout(autoAdvanceTimer.current);
      autoAdvanceTimer.current = setTimeout(() => { void handleGotIt(); }, 1200);
    }

    if (user) {
      fetch('/api/mathfun/answers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: user.studentId,
          topic: selectedTopic,
          question: question.question,
          correctAnswer: question.answer,
          studentAnswer: choice,
          isCorrect: correct,
          kind: question.kind ?? metaOf(selectedTopic).label,
          isRetry,
        }),
      }).catch(() => { /* logging an answer must never interrupt the exercise */ });
    }
  };

  const handleGotIt = async () => {
    const pending = pendingRef.current;
    if (!pending) return;

    // Everything missed has to be answered again before the guard goes down.
    if (isSessionComplete(pending.points) && retryRef.current.length === 0) {
      clearProgress(selectedTopic);
      setResultLog(logRef.current);
      const alreadyCleared = hasClearedBefore(String(selectedTopic));
      const minutes = alreadyCleared ? 0
        : rewardMinutes(pending.total - pending.correct) + (selectedTopic === CHALLENGE_TOPIC ? CHALLENGE_BONUS_MIN : 0);
      setCreditGranted(!alreadyCleared);
      setRewardMin(minutes);
      if (minutes > 0) addCredit(minutes * 60);
      markCleared(String(selectedTopic));
      if (user) {
        try {
          const res = await fetch('/api/mathfun/sessions/complete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              studentId: user.studentId, topic: selectedTopic, correct: pending.correct, total: pending.total,
              byKind: Object.fromEntries(tallyByKind(logRef.current).map((k) => [k.kind, { correct: k.correct, total: k.correct + k.wrong }])),
            }),
          });
          setEarnedBadge(await res.json());
        } catch { /* silent */ }
      }
      setPhase('result');
    } else {
      nextQuestion();
    }
  };

  const topicInfo = metaOf(selectedTopic);

  /* ── THEORY (rule + worked examples, then exercises) ── */
  if (phase === 'theory' && lesson) {
    return (
      <div className="max-w-xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => setPhase('setup')}
            className="card-comic-sm bg-white font-black text-sm px-3 py-1.5 rounded-lg hover:bg-gray-50 transition">
            ← Quay lại
          </button>
          <span className={`card-comic-sm px-3 py-1 rounded-full font-black text-sm ${lesson.color}`}>
            {lesson.emoji} {lesson.label}
          </span>
        </div>

        <div className="card-comic bg-white rounded-2xl p-6 mb-4">
          <h2 className="font-black text-lg mb-2">📖 Quy tắc cần nhớ</h2>
          <div className="text-gray-700 leading-relaxed [&_p]:font-normal! [&_p]:mb-2">
            <MathText content={lesson.rule} />
          </div>
        </div>

        <div className="card-comic bg-yellow-50 rounded-2xl p-6 mb-5">
          <h2 className="font-black text-lg mb-3">✏️ Ví dụ</h2>
          <div className="flex flex-col gap-4">
            {lesson.examples.map((ex, i) => (
              <div key={i} className="text-gray-700 [&_p]:font-normal!">
                <div className="font-bold text-gray-900"><MathText content={`Ví dụ ${i + 1}: ${ex.q}`} /></div>
                <div className="mt-1 pl-3 border-l-4 border-green-400"><MathText content={`→ ${ex.a}`} /></div>
              </div>
            ))}
          </div>
        </div>

        <button onClick={() => setPhase('playing')}
          className="card-comic w-full bg-[#FFD015] text-[#1a1a1a] font-black py-4 rounded-2xl text-lg hover:bg-yellow-300 transition">
          ⚔️ Đánh bại {guard} {guardName}!
        </button>
      </div>
    );
  }

  /* ── SETUP ── */
  if (phase === 'setup') {
    const badgeOf = (id: string) => badges.find((b) => b.topic === id);
    return (
      <div className="max-w-2xl mx-auto">
        {user && (
          <div className="card-comic bg-[#4A6CF7] text-white rounded-2xl px-5 py-3 mb-5 flex items-center gap-3">
            <div className="text-2xl">👋</div>
            <div>
              <span className="font-black">Chào {user.name}!</span>
              <span className="text-blue-200 font-semibold text-sm ml-2">Hôm nay hạ quái nào đây?</span>
            </div>
          </div>
        )}

        <h1 className="font-black text-3xl text-[#1a1a1a] mb-1 tracking-wide">⚔️ CHỌN TRẬN ĐẤU</h1>
        <p className="font-semibold text-gray-500 mb-5">
          Mỗi câu đúng là một đòn đánh. Hạ đủ 100 HP của quái vật để nhận phút đá bóng: không sai câu nào 7 phút, sai 1–3 câu 5 phút, 4–5 câu 4 phút, 6–7 câu 3 phút, từ 8 câu 2 phút.
        </p>

        {savedList.map((sp) => (
          <div key={String(sp.topic)} className="card-comic-sm bg-amber-50 border-amber-400 rounded-2xl p-4 mb-3 flex items-center gap-3 flex-wrap">
            <span className="text-sm font-bold text-amber-800">
              💾 Trận dở: <strong>{metaOf(sp.topic).emoji} {metaOf(sp.topic).label}</strong> · đã làm {sp.totalAnswered} câu · quái còn {TARGET_POINTS - sp.points} HP
            </span>
            <button onClick={() => startGame(sp.topic)}
              className="card-comic-sm bg-[#FFD015] font-black text-sm px-4 py-2 rounded-xl hover:bg-yellow-300 transition ml-auto">
              ▶ Đánh tiếp
            </button>
          </div>
        ))}
        {savedList.length > 0 && <div className="mb-5" />}

        <div className="flex flex-col gap-4 mb-5">
          {ISLANDS.map((island) => {
            const prog = islandProgress(island, done);
            if (island.examIds) return (
              <Link key={island.n} href="/mathfun/exams"
                className={`card-comic rounded-2xl p-4 flex items-center gap-3 hover:-translate-y-0.5 transition ${prog.complete ? 'bg-amber-50' : 'bg-indigo-50'}`}>
                <span className={`w-7 h-7 rounded-full border-2 border-[#1a1a1a] font-black text-sm flex items-center justify-center shrink-0 ${prog.complete ? 'bg-green-500 text-white' : 'bg-[#FFD015]'}`}>
                  {prog.complete ? '✓' : island.n}
                </span>
                <span className="font-black">{island.icon} {island.title}</span>
                <span className="text-sm font-bold text-gray-500">10 đề tổng hợp · đạt từ 8 điểm ở {island.passNeeded} đề để qua đảo</span>
                <span className={`ml-auto shrink-0 text-xs font-black px-2 py-0.5 rounded-full ${prog.complete ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
                  {prog.complete ? '👑 ĐÃ VƯỢT QUA' : `${prog.done}/${prog.need} đề đạt`}
                </span>
              </Link>
            );
            return (
            <div key={island.n} className={`card-comic rounded-2xl p-4 ${prog.complete ? 'bg-amber-50' : 'bg-white'}`}>
              <div className="flex items-center gap-2 mb-2.5">
                <span className={`w-7 h-7 rounded-full border-2 border-[#1a1a1a] font-black text-sm flex items-center justify-center shrink-0 ${prog.complete ? 'bg-green-500 text-white' : 'bg-[#FFD015]'}`}>
                  {prog.complete ? '✓' : island.n}
                </span>
                <span className="font-black">{island.title}</span>
                <span className="text-sm font-bold text-gray-400 truncate">{island.guard} {island.guardName}</span>
                <span className={`ml-auto shrink-0 text-xs font-black px-2 py-0.5 rounded-full ${prog.complete ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
                  {prog.complete ? '👑 ĐÃ VƯỢT QUA' : `${prog.done}/${prog.total} phần`}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {island.lessonIds.map((id) => {
                  const l = LESSONS.find((x) => x.id === id);
                  if (!l) return null;
                  const b = badgeOf(id);
                  const finished = isDone(id);
                  const inProgress = savedList.some((sp) => sp.topic === id);
                  return (
                    <button key={id} onClick={() => startGame(id)}
                      className={`card-comic-sm rounded-xl p-2.5 font-black text-left text-sm flex items-center gap-2 transition hover:-translate-y-0.5 ${finished ? 'bg-green-100 border-green-600 text-green-900' : l.color}`}>
                      <span>{l.emoji}</span>
                      <span className="flex-1 min-w-0 truncate">{l.label}</span>
                      {inProgress && <span className="shrink-0" title="Đang làm dở">⏸</span>}
                      {finished
                        ? <span className="shrink-0 bg-green-600 text-white text-[11px] px-2 py-0.5 rounded-full">✓ XONG {b?.badge ? BADGE_EMOJI[b.badge] : ''}</span>
                        : !inProgress && <span className="shrink-0">▶</span>}
                    </button>
                  );
                })}
              </div>
            </div>
            );
          })}
        </div>

        {challengeOpen ? (
          <button onClick={() => startGame(CHALLENGE_TOPIC)}
            className="card-comic w-full bg-purple-500 text-white font-black py-4 rounded-2xl text-lg hover:bg-purple-600 transition mb-5">
            🐲 Thử thách tổng hợp — câu hỏi trộn từ mọi bài! (+{CHALLENGE_BONUS_MIN} phút thưởng)
          </button>
        ) : (
          <div className="card-comic w-full bg-gray-200 text-gray-500 font-black py-4 px-4 rounded-2xl text-center mb-5">
            🔒 Thử thách tổng hợp — vượt qua cả 8 đảo để mở
            <span className="block text-sm font-bold mt-1">
              Đã vượt qua {ISLANDS.filter((i) => islandProgress(i, done).complete).length}/{ISLANDS.length} đảo · mở ra được thưởng thêm {CHALLENGE_BONUS_MIN} phút
            </span>
          </div>
        )}

        <details className="card-comic bg-white rounded-2xl p-4">
          <summary className="font-black cursor-pointer">🇬🇧 Các chủ đề luyện thêm (tiếng Anh)</summary>
          <div className="space-y-4 mt-3">
            {LEGACY_ORDER.map((cat) => {
              const catTopics = TOPICS.filter((t) => t.category === cat);
              if (!catTopics.length) return null;
              const catMeta = TOPIC_CATEGORIES[cat];
              return (
                <div key={cat}>
                  <div className="text-xs font-black tracking-widest text-gray-400 mb-2">{catMeta.emoji} {catMeta.label.toUpperCase()}</div>
                  <div className="grid grid-cols-2 gap-2">
                    {catTopics.map((t) => (
                      <button key={t.id} onClick={() => startGame(t.id)}
                        className="card-comic-sm rounded-xl p-2.5 font-black text-left text-sm bg-white border-gray-300 hover:border-[#1a1a1a] transition">
                        <span>{t.emoji}</span><span className="ml-1.5">{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      </div>
    );
  }

  /* ── RESULT ── */
  if (phase === 'result') {
    const accuracy = calcAccuracy(correctCount, totalAnswered);
    const stars = starsForAccuracy(accuracy);
    const nextId = lesson ? nextLessonId(lesson.id) : undefined;
    const nextLesson = nextId ? LESSONS.find((l) => l.id === nextId) : undefined;
    return (
      <div className="max-w-md mx-auto text-center">
        {earnedBadge && (earnedBadge.isNew || earnedBadge.isUpgrade) && (
          <div className={`card-comic rounded-2xl mb-4 p-5 animate-pop ${
            earnedBadge.badge === 'perfect' ? 'bg-purple-100 border-purple-500' :
            earnedBadge.badge === 'gold' ? 'bg-yellow-100 border-yellow-500' :
            earnedBadge.badge === 'silver' ? 'bg-gray-100 border-gray-400' : 'bg-amber-100 border-amber-500'
          }`}>
            <div className="text-6xl mb-1">{BADGE_EMOJI[earnedBadge.badge]}</div>
            <div className="font-black text-xl">{earnedBadge.isNew ? '🎉 HUY HIỆU MỚI!' : '⬆️ LÊN HẠNG HUY HIỆU!'}</div>
            <div className="font-semibold text-gray-600 mt-1">
              {earnedBadge.isUpgrade && earnedBadge.previousBadge ? `${BADGE_EMOJI[earnedBadge.previousBadge]} → ${BADGE_EMOJI[earnedBadge.badge]} ` : ''}
              {BADGE_LABEL[earnedBadge.badge]} · {topicInfo.emoji} {topicInfo.label}
            </div>
          </div>
        )}

        <div className="card-comic bg-white rounded-3xl p-8">
          <div className="text-7xl mb-2">{guard}💥</div>
          <h1 className="font-black text-3xl mb-1 tracking-wide">HẠ GỤC {guardName.toUpperCase()}!</h1>
          <div className="text-4xl my-2" aria-label={`${stars} trên 3 sao`}>
            {'⭐'.repeat(stars)}<span className="opacity-20">{'⭐'.repeat(3 - stars)}</span>
          </div>
          <p className="text-gray-400 font-bold mb-3">{topicInfo.emoji} {topicInfo.label}</p>

          {creditGranted ? (
            <Link href="/child/games/football" className="card-comic-sm mb-4 inline-block bg-green-100 border-green-500 font-black text-green-800 py-2 px-4 rounded-xl hover:bg-green-200 transition">
              ⚽ Được chơi đá bóng {rewardMin} phút{totalAnswered === correctCount ? ' (không sai câu nào!)' : ` (sai ${totalAnswered - correctCount} câu)`}
              {selectedTopic === CHALLENGE_TOPIC ? ` · gồm +${CHALLENGE_BONUS_MIN} phút thưởng thử thách` : ''} → Chơi ngay
            </Link>
          ) : (
            <div className="card-comic-sm mb-4 inline-block bg-gray-100 border-gray-300 font-black text-gray-500 py-2 px-4 rounded-xl">
              🔁 Bài này đã hạ gục trước rồi nên lần này không được thêm giờ đá bóng — chọn bài khác để nhận thêm giờ nhé!
            </div>
          )}

          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="card-comic-sm bg-green-50 border-green-400 rounded-xl p-3">
              <div className="font-black text-3xl text-green-600">{correctCount}</div>
              <div className="text-xs font-bold text-gray-500">ĐÚNG</div>
            </div>
            <div className="card-comic-sm bg-red-50 border-red-400 rounded-xl p-3">
              <div className="font-black text-3xl text-red-500">{totalAnswered - correctCount}</div>
              <div className="text-xs font-bold text-gray-500">SAI</div>
            </div>
            <div className="card-comic-sm bg-orange-50 border-orange-400 rounded-xl p-3">
              <div className="font-black text-3xl text-orange-500">{bestStreak}</div>
              <div className="text-xs font-bold text-gray-500">CHUỖI DÀI NHẤT</div>
            </div>
          </div>

          <p className="text-sm text-gray-400 font-semibold mb-4">{totalAnswered} câu · đúng {accuracy}%</p>

          <SessionStats log={resultLog} />

          <div className="flex flex-wrap gap-3 justify-center">
            {nextLesson && (
              <button onClick={() => startGame(nextLesson.id)}
                className="card-comic-sm bg-[#4A6CF7] text-white font-black py-3 px-5 rounded-xl hover:opacity-90 transition">
                ▶ Bài tiếp theo: {nextLesson.emoji} {nextLesson.label}
              </button>
            )}
            <button onClick={() => startGame(selectedTopic, true)}
              className="card-comic-sm bg-[#FFD015] text-[#1a1a1a] font-black py-3 px-5 rounded-xl hover:bg-yellow-300 transition">
              🔄 Đánh lại
            </button>
            <Link href="/mathfun" className="card-comic-sm bg-white text-[#1a1a1a] font-black py-3 px-5 rounded-xl hover:bg-gray-50 transition">
              🗺️ Về bản đồ
            </Link>
            <Link href="/mathfun/phan-tich" className="card-comic-sm bg-purple-100 border-purple-500 text-purple-800 font-black py-3 px-5 rounded-xl hover:bg-purple-200 transition">
              📈 Phân tích
            </Link>
          </div>
        </div>
      </div>
    );
  }

  /* ── PLAYING ── */

  return (
    <div className="max-w-xl mx-auto relative">
      {flash && (
        <div key={flash.key}
          className={`absolute top-0 right-0 font-black text-3xl pointer-events-none animate-flash z-10 ${
            flash.val.startsWith('-') ? 'text-green-500' : 'text-red-500'
          }`}>
          {flash.val}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 mb-3">
        <button onClick={() => setPhase('setup')}
          className="card-comic-sm bg-white font-black text-sm px-3 py-1.5 rounded-lg hover:bg-gray-50 transition">
          ← Thoát
        </button>
        <span className={`card-comic-sm px-3 py-1 rounded-full font-black text-sm truncate ${topicInfo.color}`}>
          {topicInfo.emoji} {topicInfo.label}
        </span>
        {lesson && (
          <button onClick={() => setPhase('theory')} className="card-comic-sm bg-white font-black text-sm px-3 py-1.5 rounded-lg hover:bg-gray-50 transition shrink-0">
            📖 Lý thuyết
          </button>
        )}
      </div>

      <Battle guard={guard} guardName={guardName} points={points} hitKey={hitKey} hurtKey={hurtKey} streak={streak} />

      {question && (
        <div className="card-comic bg-white rounded-2xl p-7 mb-4">
          {isRetry && !chosen && (
            <p className="text-center font-black text-sm text-amber-600 mb-2">🔁 Câu lúc nãy làm sai — thử lại nào!</p>
          )}
          <p className="font-black text-2xl text-center text-[#1a1a1a] mb-8 leading-snug">{question.question}</p>
          {question.typed && !Number.isNaN(parseVN(question.answer)) ? (
            <TypedAnswer key={question.question} chosen={chosen} answer={question.answer} correct={isCorrect} onSubmit={handleAnswer} />
          ) : (
          <div className="grid grid-cols-2 gap-3">
            {question.choices.map((c) => {
              let cls = 'card-comic-sm border-[#1a1a1a] bg-white hover:bg-yellow-50 hover:border-yellow-400';
              if (chosen) {
                if (c === question.answer) cls = 'border-green-500 bg-green-100 shadow-[3px_3px_0px_#16a34a]';
                else if (c === chosen) cls = 'border-red-400 bg-red-100 shadow-[3px_3px_0px_#ef4444]';
                else cls = 'border-gray-200 bg-gray-50 opacity-50';
              }
              return (
                <button key={c} onClick={() => handleAnswer(c)} disabled={!!chosen}
                  className={`${cls} rounded-xl py-5 font-black text-xl transition text-center border-2`}>
                  {c}
                </button>
              );
            })}
          </div>
          )}

          {chosen && (
            <div className="mt-5">
              <div className={`text-center font-black text-lg ${isCorrect ? 'text-green-600' : 'text-red-500'}`}>
                {isCorrect
                  ? ['✅ Chuẩn luôn!', '✅ Đòn hiểm!', '✅ Quá giỏi!', '✅ Trúng rồi!'][totalAnswered % 4]
                  : `❌ Chưa đúng — đáp án là ${question.answer}`}
              </div>

              {question.explanation && (
                <div className={`mt-3 border-2 rounded-xl p-3 text-sm font-semibold text-gray-700 text-left ${
                  isCorrect ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-300'
                }`}>
                  💡 <span className="font-black text-gray-800">{isCorrect ? 'Vì sao đúng:' : 'Cách làm:'}</span>{' '}
                  <MathText content={question.explanation} />
                </div>
              )}

              {!isCorrect && (
                <button onClick={() => { void handleGotIt(); }}
                  className="mt-4 w-full font-black text-lg py-3 px-6 rounded-xl transition card-comic bg-[#4A6CF7] hover:opacity-90 text-white border-blue-800">
                  Hiểu rồi! 👍
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="text-center font-black text-gray-400 text-sm">
        {points >= TARGET_POINTS && retryLeft > 0
          ? `🔁 Còn ${retryLeft} câu sai phải làm lại mới hạ được quái!`
          : points >= 60 ? `Sắp hạ được rồi! Còn ${TARGET_POINTS - points} HP 🔥` : `✅ ${correctCount} · ❌ ${totalAnswered - correctCount}`}
      </div>
    </div>
  );
}

/**
 * "Điền số": the kid types the number, as on a paper test — no choices to eliminate. On-screen
 * keys cover phones; the physical keyboard works too ("." is taken as the decimal comma).
 */
function TypedAnswer({ chosen, correct, onSubmit }: {
  chosen: string | null; answer: string; correct: boolean | null; onSubmit: (v: string) => void;
}) {
  const [v, setV] = useState('');
  const clean = (x: string) => x.replace(/\./g, ',').replace(/[^0-9,\s]/g, '').replace(/,(?=.*,)/g, '');
  const send = () => { if (v.trim() && !chosen) onSubmit(v.trim()); };
  const key = (k: string) => { if (chosen) return; if (k === '⌫') setV((x) => x.slice(0, -1)); else if (k === 'OK') send(); else setV((x) => clean(x + k)); };
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-2 w-full max-w-xs">
        <input
          value={chosen ?? v}
          onChange={(e) => setV(clean(e.target.value))}
          onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
          disabled={!!chosen}
          inputMode="decimal"
          autoFocus
          placeholder="Gõ đáp án…"
          aria-label="Đáp án"
          className={`flex-1 min-w-0 rounded-xl border-[3px] px-4 py-3 text-center text-2xl font-black outline-none ${
            chosen ? (correct ? 'border-green-500 bg-green-100' : 'border-red-400 bg-red-100') : 'border-[#1a1a1a] bg-white focus:border-yellow-400'}`}
        />
        <button onClick={send} disabled={!!chosen || !v.trim()}
          className="card-comic-sm bg-[#FFD015] font-black text-lg px-4 py-3 rounded-xl disabled:opacity-40">Trả lời</button>
      </div>
      {!chosen && (
        <>
          <div className="grid grid-cols-6 gap-1.5 w-full max-w-xs">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', ',', '⌫'].map((k) => (
              <button key={k} onClick={() => key(k)}
                className="card-comic-sm bg-white rounded-lg py-2 font-black text-lg hover:bg-yellow-50">{k}</button>
            ))}
          </div>
          <p className="text-xs font-semibold text-gray-400">Viết số thập phân bằng dấu phẩy, ví dụ 5,0028. Không cần ghi đơn vị.</p>
        </>
      )}
    </div>
  );
}

/** End-of-fight breakdown: right / wrong per dạng toán, and every missed question with its answer. */
function SessionStats({ log }: { log: LogItem[] }) {
  if (!log.length) return null;
  const kinds = tallyByKind(log);
  const wrong = log.filter((l) => !l.correct);
  const thinking = log.filter((l) => l.kind.startsWith('Tư duy'));
  return (
    <div className="text-left mb-6">
      <h2 className="font-black text-lg mb-2">📊 Thống kê theo dạng toán</h2>
      {thinking.length > 0 && (
        <p className="text-sm font-bold text-purple-700 mb-2">
          🧠 Câu tư duy nhiều bước: đúng {thinking.filter((l) => l.correct).length}/{thinking.length}
        </p>
      )}
      <div className="flex flex-col gap-1.5 mb-4">
        {kinds.map((k) => {
          const total = k.correct + k.wrong, ok = Math.round((k.correct / total) * 100);
          return (
            <div key={k.kind} className="card-comic-sm rounded-xl bg-white px-3 py-2">
              <div className="flex items-center gap-2 text-sm font-black">
                <span className="flex-1 min-w-0">{k.kind}</span>
                <span className="text-green-600 shrink-0">✓ {k.correct}</span>
                <span className={`shrink-0 ${k.wrong ? 'text-red-500' : 'text-gray-300'}`}>✗ {k.wrong}</span>
              </div>
              <div className="h-1.5 mt-1 bg-red-100 rounded-full overflow-hidden">
                <div className={`h-full ${ok >= 85 ? 'bg-green-500' : ok >= 60 ? 'bg-yellow-400' : 'bg-red-400'}`} style={{ width: `${ok}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      {wrong.length > 0 && (
        <details className="card-comic-sm rounded-xl bg-red-50 border-red-300 p-3">
          <summary className="font-black text-sm cursor-pointer">❌ Xem lại {wrong.length} câu làm sai</summary>
          <ol className="mt-2 flex flex-col gap-2 text-sm">
            {wrong.map((l, i) => (
              <li key={i} className="bg-white rounded-lg p-2 border border-red-200">
                <div className="text-[11px] font-black text-gray-400">{l.kind}{l.retry ? ' · lần làm lại' : ''}</div>
                <div className="font-semibold text-gray-800">{l.question}</div>
                <div className="font-black mt-0.5">
                  <span className="text-red-500">Bé chọn: {l.chosen}</span> · <span className="text-green-600">Đúng: {l.answer}</span>
                </div>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={<div className="text-center py-20 font-black text-2xl">Đang tải... ⏳</div>}>
      <PracticeApp />
    </Suspense>
  );
}
