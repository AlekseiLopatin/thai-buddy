import test from "node:test";
import assert from "node:assert/strict";
import { WORD_BY_ID } from "../src/data/words";
import { SHORT_TWENTIES } from "../src/data/market";
import { twenties, variants, scarfPrices } from "../src/lib/conversation";
import { createScenario, discountOptions, shouldUseFastPrice } from "../src/lib/marketScenario";

test("challenge paths reprice the actual basket and preserve the same offer across repeats", () => {
  for (const event of ["stock","quantity","extra"] as const) {
    for (const cashOnly of [true,false]) {
      for (const user of ["female","male"] as const) {
        const game = createScenario(user,"Challenge",undefined,{event,cashOnly,discount:false});
        const start = game.path([]);
        assert.equal(start.steps.length,cashOnly ? 7 : 6);
        assert.equal(start.steps[0].build?.tiles.length,8);
        assert.equal(start.steps[2].build?.short?.thai,user === "male" ? "เท่าไหร่ครับ" : "เท่าไหร่คะ");
        assert.equal(start.steps[1].answers.length,2);
        for (const [i,choice] of start.steps[1].answers.entries()) {
          const ids = ["",choice.id!];
          const path = game.path(ids);
          assert.deepEqual(path,game.path(ids));
          const n = event === "quantity" ? i+1 : game.base.quantity + Number(choice.id === "more");
          const total = n === 1 && event === "stock" ? Number(path.steps[3].target.slice(1)) : n * (event === "stock" ? 15 : game.base.total/game.base.quantity);
          if (event === "stock" && n === 1) assert.ok(twenties.includes(total));
          assert.ok(path.title.includes("Buy "+n+" "));
          if (event === "stock") assert.ok(path.receipt.includes(choice.id!));
          const price = path.steps[3];
          assert.equal(price.answers.find(a=>!a.wrong)?.label,"฿"+total);
          assert.ok(price.seller.english.startsWith("฿"+total+" "));
          assert.ok(path.receipt.endsWith("฿"+total+" · "+(cashOnly?"cash":game.base.payment)));
          assert.ok(path.steps.every(s => s.answers.some(a=>!a.wrong)));
          if (cashOnly) {
            assert.equal(game.base.payment,"QR");
            assert.match(path.steps[5].seller.thai,/จ่ายยังไง/);
            assert.doesNotMatch(path.steps[5].seller.thai,/สแกน/);
            assert.match(path.title,/QR/);
            assert.match(game.path([...ids,"","","bag",""]).title,/cash/);
            assert.match(path.steps[6].answers.find(a=>!a.wrong)!.line.thai,/เงินสด/);
          }
        }
      }
    }
  }
});

test("bargaining once: discount and refusal both permit a sale or a polite exit", () => {
  for (const discount of [true,false]) {
    const game = createScenario("female","Bargaining",undefined,{event:"stock",cashOnly:false,discount});
    const buy = game.path(["","","","","","bag"]);
    assert.equal(buy.steps.length,discount ? 8 : 7);
    assert.deepEqual(game.path([]).steps[4].answers,buy.steps[4].answers);
    assert.equal(buy.steps[3].answers.find(a=>!a.wrong)?.line.thai,"ลดหน่อยได้ไหมคะ");
    assert.ok(scarfPrices.includes(game.base.total));
    const total = Number(buy.receipt.match(/฿(\d+)/)![1]);
    if (discount) {
      assert.ok([10,20].includes(game.base.total-total));
      const q = buy.steps[4];
      assert.ok(WORD_BY_ID[q.target]);
      assert.equal(q.answers.find(a=>!a.wrong)?.label,"฿"+total);
      assert.equal(new Set(q.answers.map(a=>a.label)).size,4);
    } else assert.equal(total,game.base.total);
    assert.match(buy.steps.at(-1)!.seller.thai,/^ใส่ถุง/);
    assert.equal(buy.steps[discount ? 5 : 4].answers.filter(a=>!a.wrong).length,2);
    const exit = game.path(["","","","","leave"]);
    assert.equal(exit.steps.length,discount ? 6 : 5);
    assert.equal(exit.receipt,"Scarf · No purchase");
    assert.equal(exit.left,true);
  }
});

test("all twenties have one canonical review ID and the right fast speech odds", () => {
  for (const n of twenties) {
    const id = "n"+n;
    assert.ok(variants.some(v=>v.total===n));
    assert.match(WORD_BY_ID[id].thai,/^ยี่สิบ/);
    assert.equal(SHORT_TWENTIES[id].speech,WORD_BY_ID[id].thai.replace("ยี่สิบ","ยีบ"));
  }
  const rolls = Array.from({length:100},(_,i)=>i/100);
  assert.equal(rolls.filter(r=>shouldUseFastPrice("Guided",r)).length,20);
  assert.equal(rolls.filter(r=>shouldUseFastPrice("Challenge",r)).length,50);
});

test("discount prices vary in both numeric rank and button position across 3,584 sets", () => {
  for (const original of scarfPrices) {
    for (const discount of [10,20]) {
      const reduced = original - discount;
      const ranks = new Set<number>();
      const buttons = new Set<number>();
      const sets = new Set<string>();
      let paired = 0;
      for (let i=0; i<256; i++) {
        const choices = discountOptions(original,reduced);
        assert.equal(choices.length,4);
        assert.equal(new Set(choices).size,4);
        assert.ok(choices.every(n => Number.isInteger(n) && n>0 && n<original && Math.abs(n-reduced)<=30));
        assert.ok(choices.includes(reduced));
        if (choices.includes(original-10) && choices.includes(original-20)) paired++;
        buttons.add(choices.indexOf(reduced));
        const sorted = choices.slice().sort((a,b)=>a-b);
        ranks.add(sorted.indexOf(reduced));
        sets.add(sorted.join(","));
      }
      assert.equal(ranks.size,4);
      assert.equal(buttons.size,4);
      assert.ok(paired > 192);
      assert.ok(sets.size>20);
    }
  }
});
