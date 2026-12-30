import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
import JSZip from "jszip";
const pg = new PGlite();
await pg.exec(
  "create role anon;create role authenticated;create role service_role bypassrls;",
);
for (const file of [
  "supabase/07-08-commerce.sql",
  "HTQC-V15.sql",
  "HTQC-V15.sql",
])
  await pg.exec(fs.readFileSync(file, "utf8"));
await pg.exec("set role authenticated");
await assert.rejects(pg.query("select ht15_metrics()"));
await assert.rejects(pg.query("select * from ht15_promos"));
await pg.exec("set role service_role");
const run = async (sql, ...args) => (await pg.query(sql, args)).rows[0];
const [manifest, open] = new Function(
  "JSZip",
  "t",
  fs.readFileSync("dist/admin/market.js", "utf8") +
    ";return [htManifest,openKit]",
)(JSZip, (a, b) => b);
const read = await open(new Blob([fs.readFileSync(process.argv[2])]));
for (const i of manifest) {
  const item = await read(i);
  assert(
    item.payload.startsWith("UEsDB") && item.png.startsWith("iVBORw0KGgo"),
  );
  for (const expected of ["created", "skipped"])
    assert.equal(
      (await run("select ht15_import($1) as r", JSON.stringify(item))).r,
      expected,
    );
}
assert.equal(
  (await run("select count(*) n from ht_products where visibility='draft'")).n,
  27,
);
assert.equal((await run("select count(*) n from ht_assets")).n, 54);
const uid = crypto.randomUUID(),
  p = (await run("select id from ht_products limit 1")).id;
const order = async (expected, promo = "", u = uid) =>
  (
    await run(
      "select ht15_checkout($1,'member@example.org',$2,1,$3,$4) r",
      u,
      p,
      promo,
      expected,
    )
  ).r;
assert.equal((await order(0)).error, "stale");
await run(
  "update ht_products set visibility='live',price=100000 where id=$1",
  p,
);
assert.equal((await order(100000)).error, "payment");
await pg.exec(
  "update ht_checkout set instructions='demo';insert into ht15_promos(code,pct,expires) values('SAVE',20,'2099-03-01'),('END',55,'2020-01-01'),('GIFT',100,'2099-01-01')",
);
assert.equal((await order(null, "END")).error, "coupon");
assert.equal((await order(null, "save")).amount, 80000);
assert.equal((await order(0, "SAVE")).error, "stale");
const o = await order(80000, "SAVE");
assert.equal((await order(80000, "SAVE")).id, o.id);
const stats = async () =>
  (await run("select ht15_metrics() m")).m.find((s) => s.id === p);
assert.equal((await stats()).awaiting, 80000);
await run("update ht_orders set state='active' where id=$1", o.id);
await run("insert into ht15_downloads(order_id) values ($1)", o.id);
await order(0, "GIFT", crypto.randomUUID());
assert.deepEqual(await stats(), {
  id: p,
  paid: 1,
  free: 1,
  revenue: 80000,
  downloads: 1,
  pending: 0,
  awaiting: 0,
});
console.log(
  "27 imports, duplicate runs, permissions, checkout and metrics passed",
);
await pg.close();
