import test from "node:test";
import assert from "node:assert/strict";
import { CONSONANTS, TONES, VOWELS } from "../src/data/alphabet";
import { ALL_LESSONS } from "../src/data/curriculum";
import { WORD_BY_ID } from "../src/data/words";
import { letterQuestions, toneQuestions } from "../src/lib/letter-quiz";
import { buildExercises, replaceListening, skillOf } from "../src/lib/exercises";
import { displayThai } from "../src/lib/polite";

test("tone practice is blind with two independent questions for each tone", () => {
  const quiz = toneQuestions();
  assert.equal(quiz.length, 10);
  assert.equal(new Set(quiz.map(q => q.example.exampleThai)).size, 10);
  for (const tone of TONES) assert.equal(quiz.filter(q => q.answer === tone.name).length, 2);
  for (const q of quiz) {
    assert.equal(q.prompt, undefined);
    assert.equal(new Set(q.options).size, 5);
  }
});

test("both letter directions have distinct answers and unambiguous audio targets", () => {
  for (const alphabet of [CONSONANTS, VOWELS]) {
    for (let i = 0; i < 60; i++) {
      const quiz = letterQuestions(alphabet);
      assert.equal(new Set(quiz.map(q => q.example.id)).size, 8);
      assert.equal(quiz.filter(q => q.fallback).length, 4);
      for (const q of quiz) {
        for (const item of q.fallback ? [q, q.fallback] : [q]) {
          assert.equal(new Set(item.options).size, 4);
          assert.ok(item.options.includes(item.answer));
        }
        if (q.fallback) {
          assert.equal(q.fallback.prompt, q.answer);
          assert.equal(alphabet.filter(l => l.sound === q.fallback!.answer).length, 1);
        }
      }
    }
  }
});

test("course uses both audio formats, distinct answers and no number pictures", () => {
  for (const lesson of ALL_LESSONS) {
    const items = buildExercises(lesson.wordIds.map(id => WORD_BY_ID[id]));
    assert.ok(items.some(item => item.kind === "listenEnglish"));
    assert.ok(items.some(item => item.kind === "listen"));
    for (const [i, item] of items.entries()) {
      assert.equal(new Set(item.options.map(w => w.en)).size, 4);
      for (const gender of ["male", "female"] as const)
        assert.equal(new Set(item.options.map(w => displayThai(w, gender).thai)).size, 4);
      if (item.kind === "pickImage") assert.ok(item.options.every(w => w.category !== "Numbers"));
      if (item.kind === "listenEnglish" || item.kind === "listen") {
        assert.equal(skillOf(item.kind), "listening");
        const reading = replaceListening(items, i)[i];
        assert.equal(skillOf(reading.kind), "reading");
        assert.equal(reading.word, item.word);
      }
    }
  }
});
