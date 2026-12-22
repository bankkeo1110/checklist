'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParentGift } from '@/components/child/games/playClock';
import RewardGames from '@/components/mathfun/RewardGames';
import { clearedTopics, getCredit } from '@/lib/mathfun/footballCredit';
import { loadExamScores } from '@/lib/mathfun/examProgress';
import { LESSONS } from '@/lib/mathfun/curriculum';
import { CHALLENGE_BONUS_MIN, CHALLENGE_TOPIC } from '@/lib/mathfun/practice-logic';
import { allIslandsComplete, currentIslandNumber, EXAM_PASS_SCORE, ISLANDS, islandOfLesson, islandProgress, withLocalClears } from '@/lib/mathfun/islands';
import IslandMap from '@/components/mathfun/IslandMap';

interface Badge { topic: string; badge: string; bestScore: number; attempts: number; }

const BADGE_EMOJI: Record<string, string> = { bronze: '🥉', silver: '🥈', gold: '🥇', perfect: '👑' };

export default function Home() {
  const [studentId, setStudentId] = useState<number | null>(null);
  const [studentName, setStudentName] = useState<string | null>(null);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [lastTopic, setLastTopic] = useState<string | null>(null);
  const [creditSec, setCreditSec] = useState(0);
  const gift = useParentGift();
  const [localCleared, setLocalCleared] = useState<string[]>([]);
  const [examScores, setExamScores] = useState<Record<string, number>>({});

  // eslint-disable-next-line react-hooks/set-state-in-effect -- the gift was just added to localStorage
  useEffect(() => { if (gift) setCreditSec(getCredit()); }, [gift]);

  useEffect(() => {
    const topic = localStorage.getItem('mathapp_last_topic');
    /* eslint-disable react-hooks/set-state-in-effect -- localStorage is only readable after mount */
    setLastTopic(topic);
    setCreditSec(getCredit());
    setLocalCleared(clearedTopics());
    /* eslint-enable react-hooks/set-state-in-effect */
    fetch('/api/mathfun/me')
      .then(r => r.json())
      .then(d => {
        const user = d.user;
        if (!user) return;
        setStudentId(user.studentId);
        setStudentName(user.name);
        return fetch(`/api/mathfun/students/${user.studentId}`)
          .then(r => r.json())
          .then(data => {
            setBadges(data.badges ?? []);
            if (!topic && data.recentAnswers?.length) setLastTopic(data.recentAnswers[0]?.topic ?? null);
          });
      })
      .catch(() => { /* not signed in: the map still works, nothing is recorded */ });
    // Mock-test scores drive the HK1 test island; passed papers are recorded as cleared.
    loadExamScores().then((s) => { setExamScores(s); setLocalCleared(clearedTopics()); });
  }, []);

  const lessonIds = new Set(LESSONS.map(l => l.id));
  // Lessons cleared on this device count as done too, even without a signed-in badge.
  const done = withLocalClears(badges, localCleared);
  const doneCount = done.filter(b => lessonIds.has(b.topic)).length;
  const islandsDone = ISLANDS.filter(i => islandProgress(i, done).complete).length;
  const challengeOpen = allIslandsComplete(done);
  const lastLesson = LESSONS.find(l => l.id === lastTopic);
  // Nothing played yet: point the kid at the first lesson of the island they are on.
  const island = ISLANDS.find(i => i.n === currentIslandNumber(done))!;
  const suggested = lastLesson ?? LESSONS.find(l => l.id === island.lessonIds.find(id => !done.some(b => b.topic === id))) ?? LESSONS[0];
  const suggestedIsland = islandOfLesson(suggested.id);
  const suggestedBadge = badges.find(b => b.topic === suggested.id);

  return (
    <div className="max-w-6xl mx-auto">

      {/* Row 1 — greeting + counter */}
      <div className="flex items-start justify-between mb-5 gap-4">
        <div className="card-comic bg-white rounded-2xl p-5 max-w-sm">
          <h2 className="font-black text-2xl text-[#1a1a1a]">
            {studentName ? `Chào ${studentName}! 🧮` : 'Toán lớp 5 — Kho báu trong rừng sâu 🧮'}
          </h2>
          <p className="text-gray-500 mt-1 font-semibold">Đi qua 8 hòn đảo — học kì 1, thi học kì, rồi học kì 2 — hạ hết quái vật để lấy kho báu.</p>
        </div>
        <div className="card-comic bg-green-500 text-white font-black text-center px-7 py-3 rounded-2xl shrink-0">
          <div className="text-4xl leading-none">{doneCount}/{LESSONS.length}</div>
          <div className="text-xs tracking-[0.15em] mt-1">BÀI ĐÃ XONG</div>
        </div>
      </div>

      {/* Map — the way into every lesson */}
      <h2 className="font-black text-xs tracking-[0.2em] text-[#1a1a1a] mb-3 flex items-center gap-2 flex-wrap">
        <span>🗺️</span><span>HÀNH TRÌNH TOÁN LỚP 5</span>
        <span className="text-gray-400 font-bold">(chạm vào đảo để chọn bài)</span>
      </h2>
      <div className="mb-6"><IslandMap badges={done.map(d => badges.find(b => b.topic === d.topic) ?? d)} examScores={examScores} /></div>

      {/* Row 2 — continue + mixed challenge */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
        {island.examIds ? (
          // On the test island: the next step is a mock paper, not a lesson.
          <div className="card-comic bg-[#4A6CF7] text-white rounded-2xl p-6 flex flex-col justify-between min-h-[170px]">
            <div>
              <span className="bg-[#FFD015] text-[#1a1a1a] font-black text-xs px-3 py-1 rounded-full uppercase tracking-wide">Đến kì thi rồi!</span>
              <h3 className="font-black text-2xl mt-3 mb-1">📝 Thi học kì 1</h3>
              <p className="text-blue-200 text-sm font-semibold">
                10 đề tổng hợp từ đầu năm · đạt từ {EXAM_PASS_SCORE} điểm ở {island.passNeeded} đề để sang học kì 2 · đã đạt {islandProgress(island, done).done}/{island.passNeeded}
              </p>
            </div>
            {(() => {
              const next = island.examIds.find((id) => (examScores[id] ?? -1) < EXAM_PASS_SCORE) ?? island.examIds[0];
              return (
                <Link href={`/mathfun/exams/${next}`}
                  className="mt-4 bg-[#FFD015] text-[#1a1a1a] font-black px-5 py-2.5 rounded-xl inline-flex items-center gap-2 hover:bg-yellow-300 transition w-fit">
                  📝 LÀM ĐỀ {island.examIds.indexOf(next) + 1}
                </Link>
              );
            })()}
          </div>
        ) : (
        <div className="card-comic bg-[#4A6CF7] text-white rounded-2xl p-6 flex flex-col justify-between min-h-[170px]">
          <div>
            <span className="bg-[#FFD015] text-[#1a1a1a] font-black text-xs px-3 py-1 rounded-full uppercase tracking-wide">
              {lastLesson ? 'Đánh tiếp' : 'Bắt đầu ở đây'}
            </span>
            <h3 className="font-black text-2xl mt-3 mb-1">{suggested.emoji} {suggested.label}</h3>
            <p className="text-blue-200 text-sm font-semibold">
              {suggestedIsland ? `Đảo ${suggestedIsland.n} · ${suggestedIsland.guard} ${suggestedIsland.guardName}` : ''}
              {suggestedBadge ? ` · tốt nhất ${suggestedBadge.bestScore}% ${BADGE_EMOJI[suggestedBadge.badge]}` : done.some(d => d.topic === suggested.id) ? ' · ✓ đã xong' : ' · chưa đánh bại'}
            </p>
          </div>
          <Link href={`/mathfun/practice?topic=${suggested.id}`}
            className="mt-4 bg-[#FFD015] text-[#1a1a1a] font-black px-5 py-2.5 rounded-xl inline-flex items-center gap-2 hover:bg-yellow-300 transition w-fit">
            ⚔️ VÀO TRẬN
          </Link>
        </div>
        )}

        {challengeOpen ? (
          <div className="card-comic bg-[#E85555] text-white rounded-2xl p-6 flex flex-col justify-between min-h-[170px]">
            <div>
              <h3 className="font-black text-2xl mb-2 tracking-wide">🐲 THỬ THÁCH TỔNG HỢP</h3>
              <p className="text-red-100 font-semibold">Câu hỏi trộn từ tất cả các bài đã học. Hạ được rồng: thưởng thêm {CHALLENGE_BONUS_MIN} phút chơi game!</p>
            </div>
            <Link href={`/mathfun/practice?topic=${CHALLENGE_TOPIC}`}
              className="mt-4 border-2 border-white text-white font-black px-5 py-2.5 rounded-xl inline-flex items-center gap-2 hover:bg-white hover:text-[#E85555] transition w-fit">
              VÀO THỬ →
            </Link>
          </div>
        ) : (
          <div className="card-comic bg-gray-200 text-gray-600 rounded-2xl p-6 flex flex-col justify-between min-h-[170px]">
            <div>
              <h3 className="font-black text-2xl mb-2 tracking-wide">🔒 THỬ THÁCH TỔNG HỢP</h3>
              <p className="font-semibold">Vượt qua cả 8 đảo để mở rồng thử thách — hạ được rồng thưởng thêm {CHALLENGE_BONUS_MIN} phút chơi game.</p>
            </div>
            <div className="mt-4">
              <div className="h-3 bg-white rounded-full border-2 border-gray-400 overflow-hidden">
                <div className="h-full bg-green-500" style={{ width: `${(islandsDone / ISLANDS.length) * 100}%` }} />
              </div>
              <p className="text-sm font-black mt-1">Đã vượt qua {islandsDone}/{ISLANDS.length} đảo</p>
            </div>
          </div>
        )}
      </div>

      {/* Reward: pick one of two games, both spend the same minutes */}
      <section className="card-comic bg-white rounded-2xl p-5 mb-8">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="font-black text-xl">🎁 Phần thưởng: chọn 1 trong 2 game</h3>
            <p className="text-gray-500 font-semibold text-sm">Hạ một bài mới để được chơi: không sai câu nào 7 phút · sai 1–3 câu 5 phút · 4–5 câu 4 phút · 6–7 câu 3 phút · từ 8 câu 2 phút.</p>
          </div>
          <div className="shrink-0 text-center font-black">
            <div className="text-3xl leading-none">{Math.floor(creditSec / 60)}:{String(creditSec % 60).padStart(2, '0')}</div>
            <div className="text-xs tracking-widest mt-1">CÒN LẠI</div>
          </div>
        </div>
        {gift > 0 && <p className="mb-3 rounded-xl bg-[#FFD015] px-4 py-2 font-black">🎁 Ba mẹ vừa tặng {gift / 60} phút chơi!</p>}
        <RewardGames />
      </section>

      {!studentId && (
        <div className="mt-2 card-comic bg-[#FFD015] rounded-2xl p-5 text-center">
          <p className="font-black text-lg mb-3">Chọn tên của con ở trang Luyện tập để lưu huy hiệu nhé! 👆</p>
          <Link href="/mathfun/practice" className="card-comic-sm bg-[#1a1a1a] text-white font-black px-8 py-3 rounded-xl inline-block hover:opacity-90 transition">
            Tới trang luyện tập →
          </Link>
        </div>
      )}
    </div>
  );
}
