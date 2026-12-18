import assert from "node:assert/strict";
import test from "node:test";
import { makeTest, nextStep, type Outcome } from "../src/lib/diagnostic";
import { finishLesson, initialProgress } from "../src/lib/progress-state";
import { lessonStats } from "../src/lib/exercises";
import { displayThai } from "../src/lib/polite";

test("all reachable paths end in 8–15 questions; exact guessing probability stays below 10%", () => {
  const bank = makeTest();
  const rates = [0,0,0,0,0];
  function visit(answers: Outcome[], probability: number, seen: string[]) {
    const step = nextStep(answers);
    if ("level" in step) {
      assert.ok(answers.length >= 8 && answers.length <= 15);
      rates[step.level - 1] += probability;
      return;
    }
    assert.ok(answers.length < 15);
    const item = bank[step.block][step.index];
    assert.ok(!seen.includes(item.word.id));
    for (const result of ["correct","incorrect"] as const) {
      visit([...answers, result], probability * (result === "correct" ? .25 : .75), [...seen, item.word.id]);
    }
  }
  visit([], 1, []);
  assert.equal(rates.reduce((x,y) => x+y), 1);
  assert.ok(rates.every(rate => rate > 0));
  assert.ok(1 - rates[0] < .1);
  console.log("Random placement above 1:", 1 - rates[0]);
});

test("unknown never promotes; wrong answers trigger easier confirmation; perfect reaches final topic", () => {
  assert.deepEqual(nextStep(Array(8).fill("unknown")), {level: 1});
  assert.deepEqual(nextStep(Array(15).fill("correct")), {level: 5});
  const mixed = [...Array(4).fill("correct"), ...Array(4).fill("unknown")];
  assert.deepEqual(nextStep(mixed), {block: "basicsCheck", index: 0});
  assert.deepEqual(nextStep([...mixed,"correct","correct","unknown"]), {level: 2});
});

test("each question has one correct choice and four distinct labels in both polite forms", () => {
  for (let i=0; i<40; i++) {
    for (const item of Object.values(makeTest()).flat()) {
      assert.equal(item.options.filter(w => w === item.word).length, 1);
      assert.equal(new Set(item.options.map(w => w.en)).size, 4);
      for (const gender of ["female","male"] as const) {
        assert.equal(new Set(item.options.map(w => displayThai(w, gender).thai)).size, 4);
      }
    }
  }
});

test("all unknown schedules early review but does not award completion, streak or XP", () => {
  const results = [{wordId:"hello", skill:"reading" as const, correct:false, unknown:true}];
  const stats = lessonStats(results);
  assert.equal(stats.unknown, 1);
  assert.equal(stats.xp, 0);
  const before = {...initialProgress(), xp:42};
  const after = finishLesson(before,"greetings-1",stats.xp,results,new Date(1000));
  assert.equal(after.srs.hello.skills?.reading?.due, 601000);
  assert.deepEqual({...after,srs:{}},before);
});
