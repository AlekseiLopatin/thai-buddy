import test from "node:test";
import assert from "node:assert/strict";
import { WORD_BY_ID } from "../src/data/words";
import { createScenario } from "../src/lib/marketScenario";
import { REVIEW_BUILDERS } from "../src/data/builders";
import { assessed, conversationReview, conversationXp } from "../src/lib/conversationRewards";
import { finishLesson, initialProgress, mergeProgress, mergeAccountProgress, normalizeProgress } from "../src/lib/progress-state";
import { sessionExercises, skillOf } from "../src/lib/exercises";

test("conversation XP uses equal weights, a single rounding and the actual path length", () => {
  for (const mode of ["Guided","Challenge","Bargaining"] as const) {
    const max = mode === "Guided" ? 10 : 20;
    assert.equal(conversationXp(mode,[]),0);
    assert.equal(conversationXp(mode,["Correct","Correct"]),max);
    assert.equal(conversationXp(mode,["After retry"]),max/2);
    assert.equal(conversationXp(mode,["With help"]),Math.round(max*0.75));
    assert.equal(conversationXp(mode,["Shown"]),0);
  }
  assert.equal(conversationXp("Guided",["Correct","With help","After retry","Shown"]),6);
  assert.equal(conversationXp("Bargaining",["Correct","Correct","Correct","Correct","After retry"]),18);
});

test("every missed target has a playable review and only assessed skills gain credit", () => {
  for (const event of ["stock","quantity","extra"] as const) {
    for (const mode of ["Challenge","Bargaining","Guided"] as const) {
      const scenario = createScenario("male",mode,undefined,{event,cashOnly:true,discount:event==="stock"});
      for (const q of scenario.path([]).steps) {
        const reply = q.answers.find(a=>!a.wrong)!.line;
        const [answer] = conversationReview(q,reply,"Shown",true,1);
        const word = WORD_BY_ID[answer.wordId];
        if (answer.wordId.startsWith("build:")) {
          assert.ok(REVIEW_BUILDERS.some(b=>b.id===answer.wordId));
          continue;
        }
        assert.ok(word,answer.wordId);
        const s = finishLesson(initialProgress(),"__conversation__",0,[answer],new Date(1));
        assert.equal(s.xp,0);
        assert.equal(s.streak,0);
        assert.equal(s.srs[word.id].due,600001);
        const [review] = sessionExercises([word],s.srs,600001);
        assert.equal(skillOf(review.kind),answer.skill);
        assert.equal(new Set(review.options.map(o=>o.id)).size,4);
        const correct = conversationReview(q,reply,"Correct",false,2);
        if (!q.build && q.answers.every(a=>!a.wrong)) assert.deepEqual(correct,[]);
        if (q.price) {
          assert.equal(answer.skill,"reading");
          assert.equal(correct[0].skill,"listening");
        }
      }
    }
  }
});

test("guest import and concurrent account sessions preserve rewards without double credits", () => {
  const now = new Date(2026,11,18,12);
  const base = initialProgress();
  const q = createScenario("female","Bargaining").path([]).steps[3];
  const line = q.answers.find(a=>!a.wrong)!.line;
  const attempts = conversationReview(q,line,"After retry",false,now.getTime());
  const guest = finishLesson(base,"__conversation__",18,attempts,now);
  const account = mergeProgress(base,normalizeProgress(JSON.parse(JSON.stringify(guest))));
  assert.deepEqual(mergeProgress(account,guest),account);
  assert.equal(account.srs.stall_discount.skills?.recall?.box,1);
  const later = new Date(now.getTime()+700000);
  const local = finishLesson(account,"__conversation__",15,conversationReview(q,line,"With help",false,later.getTime()),later);
  assert.equal(local.srs.stall_discount.skills?.recall?.box,1);
  const remote = finishLesson(account,"__conversation__",20,attempts,now);
  const award = {id:"local",xp:15,day:local.todayDate!};
  const both = mergeAccountProgress(remote,local,["remote"],[award]);
  assert.equal(both.xp,53);
  assert.equal(both.todayXp,53);
  assert.equal(both.streak,1);
  assert.deepEqual(both.completedLessons,[]);
  assert.deepEqual(mergeAccountProgress(both,local,["remote","local"],[award]),both);
});

test("only assessable answers count; order mistakes target the first failed slot or construction", () => {
  const game=createScenario("female","Challenge",undefined,{event:"extra",cashOnly:false,discount:false});
  const {steps}=game.path([]);
  assert.deepEqual(steps.map(assessed),[true,false,true,true,false,true]);
  const q=steps[0], build=q.build!, reply=q.answers[0].line;
  const missed=(tiles:string[])=>conversationReview(q,reply,"After retry",true,0,tiles).map(r=>r.wordId);
  for (const [i,part] of build.parts!.entries()) {
    if (!part.distractor) continue;
    const tiles=build.order.slice();
    tiles[i]=part.distractor;
    assert.deepEqual(missed(tiles),[part.id]);
  }
  assert.deepEqual(missed([...build.order].reverse()),[q.target]);
  assert.deepEqual(conversationReview(q,reply,"Shown",true,0).map(r=>r.wordId),[q.target]);
  assert.deepEqual(conversationReview(q,reply,"Correct",true,0).map(r=>r.wordId),
    [q.target,"want",game.base.item,"n"+game.base.quantity,"cls_fruit"]);
});
