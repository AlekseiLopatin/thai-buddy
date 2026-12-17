import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

for (const setup of ["fresh", "upgrade"]) test(`${setup}: private progress, revisions and two-party invitations`, async t => {
  const db = new PGlite();
  t.after(() => db.close());
  const a = "11111111-1111-4111-8111-111111111111";
  const b = "22222222-2222-4222-8222-222222222222";
  const exec = (sql: string) => db.exec(sql);
  const rows = async (sql: string) => (await db.query(sql)).rows;
  await exec(`create role anon; create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$
      select current_setting('request.jwt.claim.sub', true)::uuid $$;
    grant usage on schema auth to authenticated;
  `);
  const fresh = setup === "fresh";
  const install = readFileSync(fresh ? "supabase/setup.sql" : "supabase/schema.sql", "utf8");
  await exec(install);
  await exec(`insert into auth.users values ('${a}','private@example.test',null), ('${b}','other@example.test',null);
    update profiles set username = 'friend' where id = '${b}';`);
  if (fresh) {
    await assert.rejects(exec(install), {code:"42P07"});
    await exec("rollback");
  } else {
    const migration = readFileSync("supabase/migrations/20261216_progress_friends.sql", "utf8");
    await exec(migration);
    await exec(migration);
    await exec("update profiles set xp=100");
    const xpMigration = readFileSync("supabase/migrations/20261217_xp_sessions.sql", "utf8");
    await exec(xpMigration);
    await exec(xpMigration);
  }
  await exec("set role anon");
  for (const table of ["profiles","public_profiles","friendships"])
    await assert.rejects(exec("select * from " + table), {code:"42501"});
  await exec(`set role authenticated; set request.jwt.claim.sub = '${a}'`);
  assert.deepEqual(await rows("select id from profiles"), [{id:a}]);
  assert.deepEqual(await rows("select id,display_name from public_profiles"), [{id:b,display_name:"friend"}]);
  assert.deepEqual(await rows(`update profiles set xp=1 where id='${b}' returning id`), []);
  await assert.rejects(exec("update profiles set updated_at=now()"), {code:"42501"});
  assert.deepEqual(await rows("select xp, cardinality(xp_sessions) as receipts from profiles"),
    [{xp: fresh ? 0 : 100, receipts: 0}]);
  await assert.rejects(exec("select xp_sessions from public_profiles"), {code:"42703"});
  const [old] = await rows("select updated_at::text as rev from profiles") as {rev:string}[];
  const save = `update profiles set xp=120, xp_sessions=array['${a}']::uuid[] where updated_at='${old.rev}' returning id`;
  assert.deepEqual(await rows(save), [{id:a}]);
  assert.deepEqual(await rows(save.replace("120", "118").replace(a, b)), []);
  assert.deepEqual(await rows("select xp, xp_sessions[1]::text as receipt from profiles"),
    [{xp:120, receipt:a}]);
  const invite = (to: string, status: string) => exec(`insert into friendships(requester_id,addressee_id,status)
    values(auth.uid(),'${to}','${status}')`);
  await assert.rejects(invite(b,"accepted"), {code:"42501"});
  await assert.rejects(invite(a,"pending"), {code:"23514"});
  await invite(b,"pending");
  const accept = "update friendships set status='accepted' returning addressee_id";
  assert.deepEqual(await rows(accept), []);
  await exec(`set request.jwt.claim.sub = '${b}'`);
  await assert.rejects(invite(a,"pending"), {code:"23505"});
  await assert.rejects(exec("update friendships set requester_id=auth.uid()"), {code:"42501"});
  assert.deepEqual(await rows(accept), [{addressee_id:b}]);
  assert.deepEqual(await rows(accept), []);
});
