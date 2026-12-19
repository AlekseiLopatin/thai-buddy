import test from "node:test";
import assert from "node:assert/strict";
import { marketMission, newMission, variants } from "../src/lib/conversation";

test("all market combinations have complete Thai, plausible choices and independent endings", () => {
  const goals = new Set<string>();
  for (const variant of variants) {
    for (const gender of ["female","male"] as const) {
      const m = marketMission(gender, variant);
      goals.add(m.goal);
      assert.equal(new Set(m.prices).size, 4);
      assert.ok(m.prices.includes(m.total));
      assert.notDeepEqual(m.tiles, [0,1,2,3,4]);
      assert.deepEqual(m.tiles.slice().sort(), [0,1,2,3,4]);
      assert.ok(m.replies.order.thai.endsWith(gender === "male" ? "ลูกครับ" : "ลูกค่ะ"));
      assert.ok(m.vendorLines()[1].thai.endsWith(m.vendor === "male" ? "บาทครับ" : "บาทค่ะ"));
      assert.match(m.vendorLines("yes")[3].thai, /^ใส่ถุง/);
      assert.match(m.vendorLines("no")[3].thai, /^ไม่ใส่ถุง/);
      for (const line of [...m.vendorLines(), ...Object.values(m.replies), m.repeat]) {
        assert.ok(line.thai && line.roman && line.english);
        assert.doesNotMatch(JSON.stringify(line), /undefined/);
      }
      assert.notEqual(newMission(gender, m).goal, m.goal);
    }
  }
  assert.equal(goals.size, 30);
});
