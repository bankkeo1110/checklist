// Every curriculum lesson must sit on exactly one island: `npx tsx scripts/check-islands.ts`
import { LESSONS } from '../src/lib/mathfun/curriculum';
import { EXAMS } from '../src/lib/mathfun/exams';
import { ISLANDS, JOURNEY, MAP_W, MAP_H, islandProgress, currentIslandNumber, nextLessonId, allIslandsComplete, withLocalClears } from '../src/lib/mathfun/islands';

let bad = 0;
const fail = (m: string) => { bad++; console.log('FAIL', m); };

const owner = new Map<string, number>();
for (const i of ISLANDS) {
  if (!i.lessonIds.length && !i.examIds?.length) fail(`island ${i.n} has no lessons or exams`);
  if (!i.guard || !i.guardName) fail(`island ${i.n} has no guard`);
  if (i.x < 0 || i.x > MAP_W || i.y < 0 || i.y > MAP_H) fail(`island ${i.n} outside the map`);
  for (const id of i.lessonIds) {
    if (owner.has(id)) fail(`${id} is on islands ${owner.get(id)} and ${i.n}`);
    owner.set(id, i.n);
  }
}
for (const l of LESSONS) if (!owner.has(l.id)) fail(`lesson ${l.id} is not on any island`);
for (const id of owner.keys()) if (!LESSONS.some((l) => l.id === id)) fail(`island references unknown lesson ${id}`);
if (ISLANDS.map((i) => i.n).join() !== '1,2,3,4,5,6,7,8') fail('islands must be numbered 1..8 in order');
const examIsland = ISLANDS.find((i) => i.examIds);
if (!examIsland || examIsland.n !== 5 || examIsland.examIds!.length !== 10) fail('island 5 must be the HK1 test with 10 papers');
for (const id of examIsland?.examIds ?? []) if (!EXAMS.some((e) => e.id === id)) fail(`exam island references unknown exam ${id}`);
// islands must not overlap each other (centre distance) and stay clear of the title banner
for (const a of ISLANDS) for (const b of ISLANDS) if (a.n < b.n && Math.hypot(a.x - b.x, a.y - b.y) < 200) fail(`islands ${a.n} and ${b.n} are too close`);
for (const i of ISLANDS) if (i.y < 200) fail(`island ${i.n} is under the title banner`);

// progress logic
const all = LESSONS.map((l) => ({ topic: l.id, badge: 'gold', bestScore: 100, attempts: 1 }));
if (currentIslandNumber([]) !== 1) fail('fresh student should be on island 1');
const passed = (examIsland?.examIds ?? []).slice(0, examIsland?.passNeeded ?? 0).map((topic) => ({ topic, badge: '', bestScore: 0, attempts: 1 }));
if (currentIslandNumber(all) !== 5) fail('all lessons but no passed test should stop at the test island 5');
if (currentIslandNumber([...all, ...passed]) !== 8) fail('finished student should be on island 8');
const hk1 = ISLANDS.filter((i) => i.n <= 4).flatMap((i) => i.lessonIds).map((topic) => ({ topic }));
if (currentIslandNumber(hk1) !== 5) fail('after the HK1 islands the next stop is the test');
if (currentIslandNumber([...hk1, ...passed.slice(0, 2)]) !== 5) fail('two passed papers are not enough');
if (currentIslandNumber([...hk1, ...passed]) !== 6) fail('three passed papers open học kì 2');
const first = ISLANDS[0].lessonIds.map((id) => ({ topic: id, badge: 'bronze', bestScore: 70, attempts: 1 }));
if (currentIslandNumber(first) !== 2) fail('after island 1 the next island is 2');
const p = islandProgress(ISLANDS[1], [{ topic: ISLANDS[1].lessonIds[0] }]);
if (p.done !== 1 || p.total !== ISLANDS[1].lessonIds.length || p.complete || !p.started) fail('partial progress wrong');

if (new Set(ISLANDS.map((i) => i.guardName)).size !== ISLANDS.length) fail('two islands share a guard name');
if (JOURNEY.length !== LESSONS.length) fail('the journey must cover every lesson exactly once');
if (nextLessonId(JOURNEY[JOURNEY.length - 1]) !== undefined) fail('the last lesson must have no next');
if (nextLessonId(JOURNEY[0]) !== JOURNEY[1]) fail('journey order broken');

// the mixed challenge unlocks only when every island is cleared; local clears count too
if (allIslandsComplete(first)) fail('challenge must stay locked after island 1 only');
if (allIslandsComplete(all)) fail('challenge stays locked until the HK1 test is passed too');
if (!allIslandsComplete([...all, ...passed])) fail('challenge must open once all islands are cleared');
const almost = [...JOURNEY.slice(0, -1).map((topic) => ({ topic, badge: 'gold' })), ...passed.map((p) => ({ topic: p.topic, badge: '' }))];
if (allIslandsComplete(almost)) fail('one lesson short must still be locked');
if (!allIslandsComplete(withLocalClears(almost, [JOURNEY[JOURNEY.length - 1]]))) fail('a lesson cleared on this device must count');
if (withLocalClears(almost, [JOURNEY[0]]).length !== almost.length) fail('a local clear already badged must not be duplicated');

console.log(`${LESSONS.length} lessons across ${ISLANDS.length} islands`);
console.log(bad ? `${bad} problem(s)` : 'all ok');
process.exit(bad ? 1 : 0);
