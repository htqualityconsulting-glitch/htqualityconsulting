import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
import { webhook } from "../payment16.mjs";
const pg = new PGlite();
await pg.exec(
  "create role anon;create role authenticated;create role service_role bypassrls;",
);
for (const f of [
  "supabase/07-08-commerce.sql",
  "HTQC-V15.sql",
  "HTQC-V16.sql",
  "HTQC-V16.sql",
])
  await pg.exec(fs.readFileSync(f, "utf8"));
await pg.exec("set role authenticated");
await assert.rejects(pg.query("select * from ht16_receipts"));
await assert.rejects(pg.query("select ht16_match('1','A',1,'1','1')"));
await pg.exec("set role service_role");
const run = async (sql, ...args) => (await pg.query(sql, args)).rows[0];
const bank = {
  bin: "970407",
  account: "0000000000",
  holder: "EXAMPLE",
  name: "Techcombank",
};
await run(
  "update ht_checkout set bank=$1,instructions='demo'",
  JSON.stringify(bank),
);
const p = (
  await run(
    "insert into ht_products(category,title,summary,price,visibility) values('Excel','Sample','Example',80000,'live') returning id",
  )
).id;
const u = crypto.randomUUID();
const id = (
  await run("select ht15_checkout($1,'a@example.org',$2,1,'',80000) as q", u, p)
).q.id;
const lookup = () => run("select * from ht_orders where id=$1", id);
const o = await lookup();
assert.equal(o.destination.account, bank.account);
assert.match(o.payment_ref, /^HTQC[A-F0-9]{12}$/);
const upload = async (user) =>
  (await run("select ht16_upload($1,$2,'image') r", id, user)).r;
assert(!(await upload(crypto.randomUUID())));
assert(await upload(u));
assert.equal((await lookup()).state, "pending");
const env = {
  SEPAY_WEBHOOK_SECRET: crypto.randomUUID(),
  SEPAY_ACCOUNT: bank.account,
  SEPAY_GATEWAY: "Techcombank",
  SEPAY_BIN: bank.bin,
};
let count = 0;
const db = async (path, v) => {
  assert.equal(path, "rpc/ht16_match");
  return (
    await run(
      "select ht16_match($1,$2,$3,$4,$5) r",
      v.tx,
      v.reference_in,
      v.amount_in,
      v.account_in,
      v.bin_in,
    )
  ).r;
};
const fire = async (change = {}, bad = false, delay = 0) => {
  const ts = String(Math.floor(Date.now() / 1000) - delay);
  const body = JSON.stringify({
    id: 44,
    transferType: "in",
    transferAmount: 80000,
    accountNumber: bank.account,
    content: o.payment_ref,
    gateway: "Techcombank",
    ...change,
  });
  const key = await crypto.subtle.importKey(
    "raw",
    Buffer.from(env.SEPAY_WEBHOOK_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = Buffer.from(
    await crypto.subtle.sign("HMAC", key, Buffer.from(ts + "." + body)),
  ).toString("hex");
  return (
    await webhook(
      new Request("https://test.local", {
        method: "POST",
        body: body + (bad ? " " : ""),
        headers: {
          "x-sepay-timestamp": ts,
          "x-sepay-signature": "sha256=" + sig,
        },
      }),
      env,
      db,
      (oid) => {
        assert.equal(oid, id);
        count++;
      },
    )
  ).status;
};
assert.equal(await fire({}, true), 401);
assert.equal(await fire({}, false, 400), 401);
await fire({ accountNumber: "123456" });
await fire({ transferType: "out" });
await fire({ transferAmount: 79999, id: 45 });
await fire({ content: o.payment_ref + " " + o.payment_ref, id: 46 });
assert.equal((await lookup()).state, "pending");
assert.equal(await fire(), 200);
assert.equal(await fire(), 200);
assert.equal(count, 1);
assert.equal((await lookup()).state, "active");
assert(!(await upload(u)));
assert(!(await run("select * from ht16_receipts")));
await pg.close();
console.log(
  "V16 migration, receipt isolation, transfer matching, signature, stale event, duplicate and activation tests passed",
);
