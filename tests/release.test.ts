import assert from "node:assert/strict";
import test from "node:test";
import { ALL_LESSONS } from "../src/data/curriculum";
import { SENTENCES } from "../src/data/sentences";
import { BUILDERS } from "../src/data/builders";
import { WORD_BY_ID } from "../src/data/words";
import { lessonStats, pairRetries, replaceListening, reviewSelection, sessionExercises, skillOf } from "../src/lib/exercises";
import { finishLesson, initialProgress, normalizeProgress } from "../src/lib/progress-state";
import { scheduleReviews, type ReviewResult, type SrsCard } from "../src/lib/srs";
import { rowToState, stateToRow, type ProfileRow } from "../src/lib/db";

test("60/80 boundaries: points do not imply completion, and replays cannot revoke it", () => {
  for (const hits of [0,1,59,60,79,80,100]) {
    const results: ReviewResult[] = Array.from({length:100}, (_,i) =>
      ({wordId:String(i), skill:"reading",correct:i<hits}));
    const stats = lessonStats(results);
    assert.equal(stats.passed,hits>=60);
    assert.equal(stats.strong,hits>=80);
    assert.equal(stats.xp,2*hits+(hits>=60?10:0));
    const saved = finishLesson(initialProgress(),"food-1",stats.xp,results);
    assert.equal(saved.completedLessons.includes("food-1"),hits>=60);
    const prior = {...initialProgress(),completedLessons:["food-1"]};
    assert.deepEqual(finishLesson(prior,"food-1",stats.xp,results).completedLessons,["food-1"]);
  }
});

test("all lessons: a solved sentence alone never clears a lesson", () => {
  let state = initialProgress();
  for (const lesson of ALL_LESSONS) {
    const queue = sessionExercises(lesson.wordIds.map(id => WORD_BY_ID[id]),{});
    const attempts: ReviewResult[] = queue.flatMap(e => (e.kind==="pairs"?e.options:[e.word]).map(w =>
      ({wordId:w.id,skill:skillOf(e.kind),correct:false,unknown:true})));
    const allUnknown = [...attempts,{wordId:"build:"+lesson.id,skill:"recall" as const,correct:false,unknown:true}];
    assert.equal(lessonStats(allUnknown).xp,0);
    attempts.push({wordId:"build:"+lesson.id,skill:"recall",correct:true});
    const stats = lessonStats(attempts);
    assert.equal(stats.xp,2);
    state = normalizeProgress(finishLesson(state,lesson.id,stats.xp,attempts));
    assert.ok(state.srs[lesson.wordIds[0]]);
  }
  assert.equal(state.level,1);
  assert.equal(state.xp,2 * ALL_LESSONS.length);
  assert.deepEqual(state.completedLessons,[]);
});

test("defer listening before the 12 item limit; a repeated substitution is practice only", () => {
  const cards: Record<string,SrsCard> = {};
  for (let i=0;i<15;i++) cards["audio"+i] = {box:1,due:1,skills:{
    listening:{box:1,due:1},reading:{box:1,due:5000}}};
  cards.hello = {box:1,due:1};
  const ids=Object.keys(cards);
  assert.deepEqual(reviewSelection(ids,cards,100,true),{available:["hello"],deferred:15});
  assert.deepEqual(reviewSelection(ids,cards,100,false).available,ids);
  const listening = sessionExercises([WORD_BY_ID.hello],{hello:cards.audio0},100);
  assert.equal(replaceListening(listening,0,{hello:cards.audio0})[0].practiceOnly,true);
  assert.equal(reviewSelection(ids,cards,5000,true).available.length,16);
});

test("a correct hint preserves an early and a due interval; a wrong hint still counts as a miss", () => {
  const cards={x:{box:4,due:1000,skills:{recall:{box:4,due:1000}}}};
  const answer:ReviewResult={wordId:"x",skill:"recall",correct:false,assisted:true,solvedWithHint:true};
  assert.deepEqual(scheduleReviews(cards,[answer],999),cards);
  const due=scheduleReviews(cards,[answer],1000).x.skills!.recall!;
  assert.equal(due.box,4);
  assert.equal(due.due,1000+7*86400000);
  assert.equal(scheduleReviews(cards,[{...answer,solvedWithHint:false}],1000).x.box,1);
});

test("the last pair requires a separate choice and the recommendation is not an SRS card", () => {
  const words=["coffee","rice","milk","water"].map(id=>WORD_BY_ID[id]);
  const checks=pairRetries(words.slice(0,3).map(w=>({wordId:w.id,correct:true,skill:"reading"})),words);
  assert.equal(checks.length,1);
  assert.equal(checks[0].word.id,"water");
  assert.equal(checks[0].retry,undefined);
  const row=stateToRow({...initialProgress(),level:5,recommendedLevel:1,srs:{rice:{box:1,due:10}}});
  const saved=rowToState(row as ProfileRow);
  assert.equal(saved.level,5);
  assert.equal(saved.recommendedLevel,1);
  assert.deepEqual(Object.keys(saved.srs!),["rice"]);
});

test("no fill-in gives away a builder and no alternatives require a future lesson", () => {
  const seen = new Set<string>();
  const answers = new Set(BUILDERS.map(b=>b.blocks.map(block=>block.thai).join("")));
  for (const lesson of ALL_LESSONS) {
    lesson.wordIds.forEach(id=>seen.add(id));
    for (const s of SENTENCES.filter(s=>lesson.wordIds.includes(s.target))) {
      assert.ok(s.alternatives.every(id=>seen.has(id)),s.target);
      assert.ok(!answers.has(s.thai.replace("_",WORD_BY_ID[s.target].thai).replaceAll(" ","")),s.target);
    }
  }
});
