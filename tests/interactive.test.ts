import test from "node:test";
import assert from "node:assert/strict";
import { SENTENCES, renderSentence } from "../src/data/sentences";
import { WORD_BY_ID } from "../src/data/words";
import { ALL_LESSONS } from "../src/data/curriculum";
import { lessonStats, pairRetries, sessionExercises, skillOf } from "../src/lib/exercises";
import { scheduleReviews, type ReviewResult } from "../src/lib/srs";

test("sentence bank uses distinct choices, a single blank and one polite ending", () => {
  assert.ok(SENTENCES.length >= 30 && SENTENCES.length <= 40);
  for (const line of SENTENCES) {
    assert.ok(ALL_LESSONS.some(l => l.wordIds.includes(line.target)));
    const words = [line.target, ...line.alternatives].map(id => WORD_BY_ID[id]);
    assert.equal(new Set(words.map(w => w.thai)).size, 4);
    assert.equal(line.thai.split("_").length, 2);
    assert.equal(line.roman.split("_").length, 2);
    for (const gender of ["male","female"] as const) {
      const {prompt, thai, roman} = renderSentence(line,gender);
      assert.equal(prompt.replace(" ____ ",words[0].thai),thai);
      assert.ok(roman.includes(words[0].roman));
      assert.ok(thai.endsWith(gender === "male" ? "ครับ" : line.ending === "question" ? "คะ" : "ค่ะ"));
      assert.equal(thai.match(/ครับ|ค่ะ|คะ/g)?.length,1);
    }
  }
});

test("each word retains one reading check and the lesson has at most one sentence", () => {
  for (const lesson of ALL_LESSONS) {
    const queue = sessionExercises(lesson.wordIds.map(id => WORD_BY_ID[id]), {});
    const read = queue.filter(ex => skillOf(ex.kind) === "reading")
      .flatMap(ex => ex.kind === "pairs" ? ex.options : [ex.word]);
    assert.deepEqual(read.map(w => w.id).sort(), [...lesson.wordIds].sort());
    assert.equal(queue.some(ex => ex.kind === "pairs"), read.length >= 4);
    const sentenceCount = queue.filter(ex => ex.kind === "sentence").length;
    assert.equal(sentenceCount, Number(SENTENCES.some(s => lesson.wordIds.includes(s.target))));
    for (const ex of queue.filter(e => e.sentence)) {
      assert.equal(ex.word.id,ex.sentence!.target);
      assert.equal(skillOf(ex.kind),"recall");
      assert.equal(ex.options.filter(w => w.id === ex.word.id).length,1);
    }
  }
});

test("review uses due skills only, with independent scores and no repeat XP", () => {
  const ids = ["coffee","water","rice","milk","tea"];
  const words = ids.map(id => WORD_BY_ID[id]);
  const attempts: ReviewResult[] = ids.slice(0,4).map((wordId,i) =>
    ({wordId, skill:"reading", correct:i>1, unknown:i===0}));
  assert.deepEqual(pairRetries(attempts).map(e => [e.word.id,e.retry]),[["coffee",true],["water",true]]);
  const results: ReviewResult[] = [...attempts, {wordId:"coffee",skill:"recall",correct:true}];
  assert.equal(lessonStats(results).xp,16);
  const cards = scheduleReviews({},results,1);
  assert.deepEqual(sessionExercises(words,cards,600000),[]);
  const queue = sessionExercises(words,cards,600001);
  assert.deepEqual(queue.map(e => e.kind),["pairs","sentence"]);
  assert.equal(queue[1].word.id,"coffee");
  assert.deepEqual(queue[0].options.map(w => w.id),ids.slice(0,4));
});
