import assert from "node:assert/strict";
import test from "node:test";
import { ALL_LESSONS } from "../src/data/curriculum";
import { accepts, blocksFor, BUILDERS } from "../src/data/builders";
import { lessonStats } from "../src/lib/exercises";
import { finishLesson, initialProgress, normalizeProgress, dueWordIds } from "../src/lib/progress-state";
import type { ReviewResult } from "../src/lib/srs";

test("every lesson has a distinct builder with complete feedback and a polite ending", () => {
  assert.equal(BUILDERS.length, ALL_LESSONS.length);
  assert.equal(new Set(BUILDERS.map(b => b.english)).size, ALL_LESSONS.length);
  assert.deepEqual(BUILDERS.map(b => b.lessonId).sort(), ALL_LESSONS.map(l => l.id).sort());
  for (const b of BUILDERS) {
    assert.equal(b.extras?.length ?? 0, Math.max(0, b.level - 3));
    assert.ok(b.tip && b.scene);
    for (const gender of ["male", "female"] as const) {
      const blocks = blocksFor(b, gender);
      assert.equal(blocks.at(-1)?.thai, gender === "male" ? "ครับ" : b.question ? "คะ" : "ค่ะ");
      assert.ok(blocks.every(t => t.thai && t.roman && t.meaning && t.role));
      assert.ok(accepts(b, blocks, gender));
      assert.ok(!accepts(b, [...blocks].reverse(), gender));
      assert.ok(!accepts(b, blocks.slice(1), gender));
      for (const order of b.alternatives ?? []) {
        assert.deepEqual([...order].sort(), b.blocks.map((_,i) => i));
        assert.ok(accepts(b, [...order.map(i => blocks[i]), blocks.at(-1)!], gender));
      }
      for (const extra of b.extras ?? []) {
        assert.ok(!accepts(b, [extra, ...blocks.slice(1)], gender));
      }
    }
  }
});

test("repeated blocks are interchangeable but cannot be omitted", () => {
  const task = BUILDERS[0];
  const repeated = {...task, blocks: [...task.blocks, {...task.blocks[0]}]};
  const [a,b,c,end] = blocksFor(repeated, "female");
  assert.ok(accepts(repeated, [c,b,a,end], "female"));
  assert.ok(!accepts(repeated, [a,b,end], "female"));
});

test("building never advances vocabulary or adds a second word bonus", () => {
  const id = BUILDERS[0].id;
  const result: ReviewResult = {wordId:id,skill:"recall",correct:true};
  const vocab: ReviewResult = {wordId:"thanks",skill:"recall",correct:true};
  assert.equal(lessonStats([vocab,result]).xp, lessonStats([vocab]).xp);
  const first = finishLesson(initialProgress(),"__review__",2,[result],new Date(1));
  const second = finishLesson(first,"__review__",2,[result],new Date(600001));
  assert.equal(second.srs[id].skills?.recall?.box,2);
  assert.equal(second.srs.thanks,undefined);
  for (const flags of [{assisted:true},{unknown:true},{}]) {
    const answers = [{...result,...flags,correct:false}];
    const xp = lessonStats(answers).xp;
    assert.equal(xp,0);
    const saved = normalizeProgress(finishLesson(second,"__review__",xp,answers,new Date(700000)));
    assert.equal(saved.xp,4);
    assert.deepEqual(dueWordIds(saved.srs,1299999),[]);
    assert.deepEqual(dueWordIds(saved.srs,1300000),[id]);
  }
});
