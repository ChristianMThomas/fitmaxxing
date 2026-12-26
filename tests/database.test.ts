import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

// Runs the real migrations on an in-memory Postgres, with stand-ins for the parts Supabase provides.
const ANA = '00000000-0000-0000-0000-00000000000a', BEN = '00000000-0000-0000-0000-00000000000b';
const DENIED = /permission denied/, HIDDEN_ROW = /row-level security/;
let db: PGlite;

before(async () => {
  db = await PGlite.create();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    -- Hosted projects open new tables to both roles, so the migration has to close them itself.
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `);
  const dir = new URL('../supabase/migrations/', import.meta.url);
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.sql')).sort()) await db.exec(readFileSync(new URL(f, dir), 'utf8'));
});
after(() => db.close());
beforeEach(async () => {
  await db.exec(`reset role; delete from auth.users; insert into auth.users values ('${ANA}'), ('${BEN}');`);
});

type Row = { user_id: string; state: { xp?: number }; revision: number };
/** Runs one statement the way the app's requests do: as a role, with a user ID or none. */
async function as(user: string | null, sql: string) {
  await db.exec(`select set_config('request.jwt.claim.sub', '${user ?? ''}', false); set role ${user ? 'authenticated' : 'anon'};`);
  try { return await db.query<Row>(sql); } finally { await db.exec('reset role'); }
}
const save = (user: string, xp: number) => as(user, `insert into saves (state) values ('{"version":1,"xp":${xp}}') returning *`);

test('a player can create, read and change their own save', async () => {
  const made = (await save(ANA, 10)).rows[0];
  assert.equal(made.user_id, ANA);
  assert.equal(made.revision, 1);
  await as(ANA, `update saves set state = '{"version":1,"xp":20}'`);
  const [row] = (await as(ANA, 'select * from saves')).rows;
  assert.equal(row.state.xp, 20);
  assert.equal(row.revision, 2);
});

test('a player cannot see or change anyone else\'s save', async () => {
  await save(ANA, 10);
  assert.equal((await as(BEN, 'select * from saves')).rows.length, 0);
  assert.equal((await as(BEN, `update saves set state = '{"version":1,"xp":0}' where user_id = '${ANA}' returning *`)).rows.length, 0);
  assert.equal((await as(ANA, 'select * from saves')).rows[0].state.xp, 10);
});

test('a logged out visitor can do nothing', async () => {
  await save(ANA, 10);
  await assert.rejects(as(null, 'select * from saves'), DENIED);
  await assert.rejects(as(null, `insert into saves (state) values ('{"version":1}')`), DENIED);
  await assert.rejects(as(null, `update saves set state = '{"version":1}'`), DENIED);
  await assert.rejects(as(null, 'delete from saves'), DENIED);
});

test('the app cannot choose the owner or revision, or delete a save', async () => {
  await save(ANA, 10);
  await assert.rejects(as(BEN, `insert into saves (user_id, state) values ('${ANA}', '{"version":1}')`), DENIED);
  await assert.rejects(as(ANA, `update saves set user_id = '${BEN}'`), DENIED);
  await assert.rejects(as(ANA, 'update saves set revision = 99'), DENIED);
  await assert.rejects(as(ANA, 'delete from saves'), DENIED);
});

test('the access rules hold even if the column permissions are opened up', async () => {
  await db.exec('begin; grant all on saves to authenticated;');
  try {
    await db.exec(`select set_config('request.jwt.claim.sub', '${BEN}', false); set role authenticated;`);
    await assert.rejects(db.query(`insert into saves (user_id, state) values ('${ANA}', '{"version":1}')`), HIDDEN_ROW);
  } finally { await db.exec('rollback; reset role;'); }
});

test('a phone with an old revision cannot overwrite a newer save', async () => {
  await save(ANA, 10);
  const write = (xp: number, revision: number) => as(ANA, `update saves set state = '{"version":1,"xp":${xp}}' where revision = ${revision} returning *`);
  assert.equal((await write(20, 1)).rows.length, 1);
  assert.equal((await write(5, 1)).rows.length, 0);
  assert.equal((await as(ANA, 'select * from saves')).rows[0].state.xp, 20);
});

test('a save must be a save, and a reasonable size', async () => {
  await assert.rejects(as(ANA, `insert into saves (state) values ('[]')`), /state_is_a_save/);
  await assert.rejects(as(ANA, `insert into saves (state) values ('{"xp":1}')`), /state_is_a_save/);
  await assert.rejects(as(ANA, `insert into saves (state) values (jsonb_build_object('version', 1, 'x', repeat('a', 70000)))`), /state_is_small/);
});

test('deleting an account deletes its save and nobody else\'s', async () => {
  await save(ANA, 10);
  await save(BEN, 30);
  await db.exec(`delete from auth.users where id = '${ANA}'`);
  const left = (await db.query<Row>('select * from saves')).rows;
  assert.deepEqual(left.map((r) => r.user_id), [BEN]);
});
