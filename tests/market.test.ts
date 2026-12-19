import test from "node:test";
import assert from "node:assert/strict";
import { ALL_LESSONS, LESSON_BY_ID } from "../src/data/curriculum";
import { WORD_BY_ID } from "../src/data/words";
import { SHORT_TWENTIES } from "../src/data/market";
import { sessionExercises, replaceListening, skillOf } from "../src/lib/exercises";

test("market lessons extend the curriculum without shifting existing number and market groups", () => {
  assert.equal(ALL_LESSONS.length,48);
  assert.deepEqual(LESSON_BY_ID["numbers-3"].wordIds,["n20","n30","n50","n100","n1000"]);
  assert.deepEqual(LESSON_BY_ID["numbers-4"].wordIds,["n10000","n100000","n1000000"]);
  assert.deepEqual(LESSON_BY_ID["market-2"].wordIds,["want","delicious","money"]);
  for (const n of [...Array.from({length:22},(_,i)=>i),30,31,35,40,45,50,60,70,80,90,99,100,150]) {
    assert.equal(WORD_BY_ID["n"+n].emoji,String(n));
  }
});

test("21 has canonical spelling and a distinct listening cue, never two credited answers", () => {
  const words = LESSON_BY_ID["prices-3"].wordIds.map(id => WORD_BY_ID[id]);
  assert.equal(words[0].thai,"ยี่สิบเอ็ด");
  assert.equal(words[0].roman,"yîi-sìp-èt");
  assert.equal(SHORT_TWENTIES.n21.roman,"yîip-èt");
  for (let i=0; i<50; i++) {
    const q=sessionExercises(words,{});
    const price=q.filter(e=>e.word.id==="n21" && e.priceAudio);
    assert.equal(price.length,1);
    assert.equal(price[0].priceAudio,"ยีบเอ็ดบาท");
    assert.deepEqual(price[0].options.map(o=>o.emoji).sort(),["11","20","21","31"]);
    assert.equal(skillOf(price[0].kind),"listening");
    const [reading]=replaceListening(price,0);
    assert.equal(skillOf(reading.kind),"reading");
    assert.equal(reading.word.thai,"ยี่สิบเอ็ด");
  }
  const readingOnly = sessionExercises(words.slice(0,1),{n21:{box:1,due:1}},10);
  assert.equal(readingOnly.some(e=>e.priceAudio),false);
});

test("price drills have four distinct numeric choices and exclude zero-baht prompts", () => {
  for (const lesson of ALL_LESSONS.filter(l=>l.id.startsWith("prices-"))) {
    const words=lesson.wordIds.map(id=>WORD_BY_ID[id]);
    const queue=sessionExercises(words,{});
    assert.ok(queue.some(ex=>ex.priceAudio));
    for(const ex of queue.filter(e=>e.priceAudio)) {
      assert.notEqual(ex.word.id,"n0");
      assert.equal(new Set(ex.options.map(w=>w.emoji)).size,4);
      assert.equal(ex.options.filter(w=>w.id===ex.word.id).length,1);
      assert.ok(ex.options.every(w=>/^\d+$/.test(w.emoji)));
    }
  }
});
