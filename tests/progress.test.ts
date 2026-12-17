import { ALL_LESSONS } from "../src/data/curriculum";
import test from "node:test";
import assert from "node:assert/strict";
import { creditedSessions, mergeAccountProgress, initialProgress, mergeProgress, normalizeProgress, finishLesson } from "../src/lib/progress-state";
import { readAccount, readGuest, receiptKey } from "../src/lib/progress-storage";
import { safeAuthDestination } from "../src/lib/auth-redirect";

test("import combines lessons once, retains identity and earlier reviews", () => {
  const account = {...initialProgress(), placed:true, name:"A", xp:90, completedLessons:["a"], srs:{w:{box:4,due:500}}};
  const guest = {...initialProgress(), name:"B", xp:100, completedLessons:["b","a"], srs:{w:{box:2,due:100}}};
  const result = mergeProgress(account,guest);
  assert.deepEqual(result.completedLessons,["a","b"]);
  assert.equal(result.name,"A");
  assert.equal(result.xp,100);
  assert.deepEqual(result.srs,guest.srs);
  assert.deepEqual(mergeProgress(result,guest),result);
});
test("cache is scoped by owner; malformed levels are ignored", () => {
  const store = {getItem: () => JSON.stringify({owner:"a", revision:null, dirty:true, state:{xp:33}})};
  assert.equal(readAccount(store,"b"),null);
  assert.equal(readGuest(store).state.xp,0);
  assert.notEqual(receiptKey("a","g"),receiptKey("b","g"));
  assert.equal(normalizeProgress({level:"5"}).level,1);
});
test("daily XP and streak across midnight", () => {
  const first = finishLesson(initialProgress(),"a",10,[],new Date(2026,0,1,23));
  const second = finishLesson(first,"a",5,[],new Date(2026,0,2,1));
  assert.equal(second.todayXp,5);
  assert.equal(second.streak,2);
  assert.deepEqual(second.completedLessons,["a"]);
});
test("auth redirects only allow known destinations", () => {
  for (const path of ["//example.test","https://example.test","/learn?next=bad",null])
    assert.equal(safeAuthDestination(path),"/");
  assert.equal(safeAuthDestination("/reset-password"),"/reset-password");
});

test("finishing a full level advances the recommendation", () => {
  const ids = ALL_LESSONS.filter(l => l.level === 1).map(l => l.id);
  assert.equal(normalizeProgress({completedLessons:ids.slice(1)}).level,1);
  assert.equal(normalizeProgress({completedLessons:ids}).level,2);
});

test("each curriculum lesson has at least three distinct words for six exercises", () => {
  for (const lesson of ALL_LESSONS)
    assert.ok(new Set(lesson.wordIds).size >= 3, lesson.id);
});

const phone = { id: "11111111-1111-4111-8111-111111111111", xp: 20, day: "2026-12-17" };
const laptop = { id: "22222222-2222-4222-8222-222222222222", xp: 18, day: phone.day };
const base = { ...initialProgress(), xp: 100, todayXp: 10, todayDate: phone.day };
const date = new Date(2026, 11, 17, 12);
const first = finishLesson(base, "colors-1", phone.xp, [], date);
const second = finishLesson(base, "food-1", laptop.xp, [], date);

test("two devices add distinct XP once, not the shared starting balance", () => {
  const merged = mergeAccountProgress(first, second, [phone.id], [laptop]);
  assert.equal(merged.xp, 138);
  assert.equal(merged.todayXp, 48);
  assert.deepEqual(merged.completedLessons, ["colors-1", "food-1"]);
  assert.deepEqual(mergeAccountProgress(second, first, [laptop.id], [phone]), merged);
  assert.equal(mergeProgress(first, second).xp, 120);
  assert.equal(mergeAccountProgress(first, second, undefined, [laptop]).xp, 120);
});

test("lost acknowledgement and repeated conflict never re-credit a session", () => {
  const pending = [phone, laptop, laptop];
  const ids = creditedSessions([phone.id], pending);
  assert.deepEqual(ids, [phone.id, laptop.id]);
  const merged = mergeAccountProgress(first, second, [phone.id], pending);
  assert.equal(merged.xp, 138);
  assert.deepEqual(mergeAccountProgress(merged, second, ids, pending), merged);
  const newer = finishLesson(first, "colors-1", 12, [], date);
  const retry = mergeAccountProgress(newer, merged, [phone.id], [laptop]);
  assert.equal(retry.xp, 150);
  assert.equal(retry.todayXp, 60);
});

test("late syncing does not credit yesterday's award to today's goal", () => {
  const next = finishLesson(base, "food-1", 18, [], new Date(2026, 11, 18, 1));
  const merged = mergeAccountProgress(next, first, [laptop.id], [phone]);
  assert.equal(merged.xp, 138);
  assert.equal(merged.todayXp, 18);
  assert.equal(merged.todayDate, "2026-12-18");
});

test("only unconfirmed awards for this account survive reload", () => {
  const storage = (dirty: boolean) => ({getItem: () => JSON.stringify({
    owner:"a", revision:"r1", state:second, dirty, pendingXp:[laptop, null, {id:"invalid"}]
  })});
  assert.deepEqual(readAccount(storage(true), "a")?.pendingXp, [laptop]);
  assert.deepEqual(readAccount(storage(false), "a")?.pendingXp, []);
  assert.equal(readAccount(storage(true), "b"), null);
});
