import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

test("feedback is write-only, validated, bounded and retry-safe for guests and accounts", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const migration = readFileSync("supabase/migrations/20261224_feedback.sql", "utf8");
  await db.exec("create role anon; create role authenticated; create role unrelated;");
  await db.exec(migration);
  await db.exec(migration);
  const send = (id: string, message: string, exercise: string | null, category = "technical") =>
    db.query("select public.submit_feedback($1,$2,$3,$4)", [id, category, message, exercise]);
  for (const role of ["anon", "authenticated"]) {
    await db.exec("set role " + role);
    const id = crypto.randomUUID();
    const exercise = role === "anon" ? null : "letters-tones:t-high:ป๊า";
    await send(id, "  เสียง  ", exercise);
    await send(id, "duplicate", exercise);
    for (const query of ["select * from feedback_reports", "delete from feedback_reports",
      "update feedback_reports set message='new'", "insert into feedback_reports default values"]) {
      await assert.rejects(db.query(query), {code:"42501"});
    }
    for (const bad of ["  \t\n", "a".repeat(1001)]) {
      await assert.rejects(send(crypto.randomUUID(), bad, null), {code:"23514"});
    }
    await assert.rejects(send(crypto.randomUUID(), "ok", null, "invalid"), {code:"23514"});
    await assert.rejects(send(crypto.randomUUID(), "ok", "https://example.org"), {code:"23514"});
    await db.exec("reset role");
  }
  await db.exec("set role unrelated");
  await assert.rejects(send(crypto.randomUUID(), "ok", null), {code:"42501"});
  await db.exec("reset role");
  assert.deepEqual((await db.query("select message, exercise_id from feedback_reports order by exercise_id nulls first")).rows,
    [{message:"เสียง", exercise_id:null}, {message:"เสียง", exercise_id:"letters-tones:t-high:ป๊า"}]);
  await db.exec("insert into feedback_reports(id,category,message) select gen_random_uuid(),'other','ok' from generate_series(1,58)");
  await assert.rejects(send(crypto.randomUUID(), "limit", null), /Feedback busy/);
});
