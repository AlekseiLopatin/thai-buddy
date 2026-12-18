import test from "node:test";
import assert from "node:assert/strict";
import { WORDS } from "../src/data/words";
import { buildExercises, lessonStats, replaceListening, retryLater, reviewExercises, skillOf } from "../src/lib/exercises";
import { dueWordIds, finishLesson, initialProgress, mergeAccountProgress, mergeProgress, normalizeProgress } from "../src/lib/progress-state";
import { dueSkills, scheduleReviews, type ReviewResult, type Skill } from "../src/lib/srs";

const start = Date.UTC(2026, 11, 17);
const day = 86_400_000;
const ten = 600_000;
const answer = (skill: Skill, correct = true): ReviewResult => ({ wordId: "hello", skill, correct });

test("six early lessons cannot turn five minutes into long-term mastery", () => {
  let state = initialProgress();
  for (let i = 0; i < 6; i++) {
    state = finishLesson(state, "greetings-1", 12, [answer("reading")], new Date(start + i * 60_000));
  }
  assert.equal(state.srs.hello.skills?.reading?.box, 1);
  assert.equal(state.srs.hello.due, start + ten);
  assert.deepEqual(dueWordIds(state.srs, start + ten - 1), []);
  assert.deepEqual(dueWordIds(state.srs, start + ten), ["hello"]);
});

test("due answers advance once; the ladder caps at 60 days and lapses relearn", () => {
  let cards = scheduleReviews({}, [answer("recall")], start);
  for (const days of [1, 3, 7, 14, 30, 60, 60]) {
    const now = cards.hello.due + 9000;
    cards = scheduleReviews(cards, [answer("recall"), answer("recall")], now);
    assert.equal(cards.hello.due, now + days * day);
    assert.deepEqual(normalizeProgress({srs:cards}).srs.hello, cards.hello);
  }
  const now = cards.hello.due;
  const missed = scheduleReviews(cards, [answer("recall", false)], now);
  assert.equal(missed.hello.due, now + ten);
  assert.equal(missed.hello.skills?.recall?.box, 1);
});

test("credit uses the answer time, not a later tap on Continue", () => {
  const cards = scheduleReviews({}, [answer("reading")], start);
  const early = { ...answer("reading"), at: start + ten - 1 };
  assert.deepEqual(scheduleReviews(cards, [early], start + ten + 1), cards);
});

test("reading success cannot hide a listening miss, in either order", () => {
  const attempts = [answer("reading"), answer("listening", false)];
  const base = scheduleReviews({}, [answer("reading"), answer("listening")], start);
  const cards = scheduleReviews(base, attempts, start + ten);
  assert.deepEqual(scheduleReviews(base, [...attempts].reverse(), start + ten), cards);
  assert.deepEqual(dueSkills(cards.hello, start + 2 * ten), ["listening"]);
  assert.deepEqual(reviewExercises([WORDS[0]], cards, start + 2 * ten).map(x => x.kind), ["listenEnglish"]);
  assert.equal(cards.hello.skills?.reading?.due, start + ten + day);
  assert.equal(lessonStats(attempts).accuracy, 50);
  assert.equal(lessonStats(attempts).review, 1);
  assert.deepEqual(lessonStats(attempts), lessonStats([...attempts].reverse()));
});

test("a reading replacement keeps the word, never marks audio and cannot double XP", () => {
  const words = WORDS.slice(0, 5);
  const q = buildExercises(words);
  const pos = q.findIndex(ex => ex.kind === "listen");
  assert.ok(pos >= 0);
  const replaced = replaceListening(q, pos);
  assert.equal(replaced.length, q.length);
  assert.equal(q[pos].kind, "listen");
  assert.equal(replaced[pos].kind, "pickEnglish");
  assert.equal(replaced[pos].word, q[pos].word);
  assert.equal(replaced[pos].options.length, 4);
  assert.ok(replaced[pos].options.includes(q[pos].word));
  const results = [answer("reading"), answer(skillOf(replaced[pos].kind))];
  const stats = lessonStats(results);
  assert.equal(stats.xp, 12);
  assert.equal(stats.breakdown.find(x => x.skill === "listening")?.total, 0);
  const cards = scheduleReviews({}, results, start);
  assert.equal(cards.hello.skills?.listening, undefined);
  const old = scheduleReviews({}, [answer("listening")], start);
  assert.deepEqual(scheduleReviews(old, results, start + ten).hello.skills?.listening, old.hello.skills?.listening);
});

test("independent reading mistakes survive a second correct reading and retries are marked", () => {
  const q = buildExercises(WORDS.slice(0,5));
  const withRetry = retryLater(q, 0);
  const pos = withRetry.findIndex(x => x.retry);
  assert.ok(pos >= 4 && pos <= 6);
  assert.equal(withRetry[pos].word.id, q[0].word.id);
  const cards = scheduleReviews({}, [answer("reading")], start);
  for (const attempts of [[answer("reading", false), answer("reading")], [answer("reading"), answer("reading", false)]]) {
    assert.equal(scheduleReviews(cards, attempts, start + ten).hello.due, start + 2 * ten);
  }
});

test("legacy due dates survive; guest and account merges preserve separate skills", () => {
  const legacy = normalizeProgress({ xp: 110, srs: { hello: {box: 3, due: start + day} } });
  assert.deepEqual(dueSkills(legacy.srs.hello, start + day), ["reading"]);
  const local = { ...legacy, srs: scheduleReviews(legacy.srs, [answer("listening")], start) };
  const remote = { ...legacy, srs: scheduleReviews(legacy.srs, [answer("reading")], start + day) };
  const merged = mergeAccountProgress(remote, local, [], []);
  assert.equal(merged.xp, 110);
  assert.equal(merged.srs.hello.skills?.reading?.box, 4);
  assert.equal(merged.srs.hello.skills?.listening?.due, start + ten);
  assert.equal(mergeProgress(remote, local).srs.hello.skills?.reading?.due, start + day);
  const roundTrip = normalizeProgress(JSON.parse(JSON.stringify(merged)));
  assert.deepEqual(roundTrip.srs.hello, merged.srs.hello);
});
