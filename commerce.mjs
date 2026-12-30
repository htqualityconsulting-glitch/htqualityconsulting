import { webhook, enabled } from "./payment16.mjs";
import { checkMember } from "./members.mjs";
import { database } from "./operations.mjs";
import { bindings } from "./bindings.mjs";
import { mailReady } from "./mail.mjs";
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const uuid = (x) =>
  typeof x === "string" &&
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x);
const str = (x, n) =>
  typeof x === "string" &&
  x.trim().length > 0 &&
  x.length <= n &&
  !x.includes("\0");
const orderCols =
  "payment_ref,destination,receipt_at,sepay_id,id,email,product,amount,state,created_at,activated_at,completed,finished_at,title:snapshot->>title,title_vi:snapshot->>title_vi,category:snapshot->>category";
const notice = async (env, row, origin) => {
  if (!mailReady(env)) return;
  const active = row.state === "active",
    ref = row.payment_ref || row.id.slice(0, 8).toUpperCase();
  const subject =
    "HTQC · " +
    ref +
    (active
      ? " · Đã cấp quyền / Access granted"
      : " · Đơn hàng mới / New order");
  const text = [
    subject,
    row.title,
    row.amount + " VND",
    active
      ? "Vào Tủ sách để tải tài liệu hoặc học. / Open My library for access."
      : row.email,
    origin + (active ? "/learn/?view=mine" : "/admin/"),
  ].join("\n");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env.RESEND_API_KEY,
      "Content-Type": "application/json",
      "Idempotency-Key": "order-" + row.id + "-" + row.state,
    },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [active ? row.email : env.ADMIN_EMAIL],
      subject,
      text,
    }),
  });
  if (!res.ok) console.warn("Order email failed", res.status);
};
export async function commerce(req, env, ctx) {
  const { url, pub, owner, adminIssues } = bindings(env),
    { origin } = new URL(req.url);
  const db = database(env),
    bad = (n = 400) => json({ error: n }, n);
  if (adminIssues.length) return bad(503);
  try {
    if (new URL(req.url).searchParams.get("sepay") === "1")
      return await webhook(req, env, db, (id) =>
        ctx.waitUntil(
          (async () => {
            const [row] = await db(
              "ht_orders?select=" + orderCols + "&id=eq." + id,
            );
            if (row) await notice(env, row, origin);
          })().catch(() => console.warn("Access email unavailable")),
        ),
      );
    if (req.method === "GET") {
      const preview = new URL(req.url).searchParams.get("preview");
      if (preview !== null) {
        if (!uuid(preview)) return bad(404);
        const [p] = await db(
          "ht_products?select=preview_id&id=eq." +
            preview +
            "&visibility=neq.draft",
        );
        if (!p?.preview_id) return bad(404);
        const [img] = await db("ht_assets?id=eq." + p.preview_id);
        if (
          !img?.content.startsWith("iVBORw0KGgo") ||
          !img.filename.endsWith(".png")
        )
          return bad(404);
        return new Response(
          Uint8Array.from(atob(img.content), (c) => c.charCodeAt(0)),
          {
            headers: {
              "Content-Type": "image/png",
              "Cache-Control": "private, no-store",
              "X-Content-Type-Options": "nosniff",
            },
          },
        );
      }
      const [items, stats] = await Promise.all([
        db(
          "ht_products?select=id,title,summary,category,price,visibility,revision,sku,collection,title_vi,summary_vi,list_price,sample_n,demo_case,preview_id&visibility=neq.draft&order=created_at.asc,id.asc",
        ),
        db("rpc/ht15_metrics", {}),
      ]);
      const top = stats
        .filter(
          (s) =>
            s.paid &&
            items.some(
              (p) =>
                p.id === s.id &&
                p.visibility === "live" &&
                p.category !== "Academy",
            ),
        )
        .sort((a, b) => b.paid - a.paid)
        .slice(0, 3);
      let lab = null;
      try {
        const u = new URL(env.TRENDLAB_URL);
        if (u.protocol === "https:" && !u.username && !u.password)
          lab = u.origin + u.pathname;
      } catch {}
      return json({
        items: items.map(({ preview_id, ...p }) => ({
          ...p,
          hasPreview: !!preview_id,
          rank: top.findIndex((s) => s.id === p.id) + 1,
        })),
        url,
        pub,
        lab,
      });
    }
    if (
      req.method !== "POST" ||
      req.headers.get("origin") !== origin ||
      !req.headers.get("content-type")?.startsWith("application/json")
    )
      return bad(403);
    const authorization = req.headers.get("authorization") || "";
    if (!authorization.startsWith("Bearer ")) return bad(401);
    const auth = await fetch(url + "/auth/v1/user", {
      headers: { authorization, apikey: pub },
      redirect: "manual",
    });
    if (!auth.ok) return bad(401);
    const user = await auth.json();
    if (!uuid(user.id) || !user.email || !user.email_confirmed_at)
      return bad(403);
    const admin = user.id === owner;
    if (!admin && (await checkMember(db, authorization, user.id)) === "denied")
      return bad(401);
    const record = async (area) => {
      if (!admin) await checkMember(db, authorization, user.id, area);
    };
    if (Number(req.headers.get("content-length")) > (admin ? 8800000 : 1450000))
      return bad(413);
    const d = await req.json().catch(() => null);
    if (!d || typeof d !== "object") return bad();
    const { action: a, id } = d;
    async function download(asset) {
      const [f] = await db("ht_assets?id=eq." + asset);
      if (!f) return bad(404);
      return new Response(
        Uint8Array.from(atob(f.content), (x) => x.charCodeAt(0)),
        {
          headers: {
            "Cache-Control": "private, no-store",
            "Content-Type": "application/octet-stream",
            "Content-Disposition":
              'attachment; filename="' +
              f.filename.replace(/[^a-zA-Z0-9_.-]/g, "_") +
              '"',
            "X-Content-Type-Options": "nosniff",
          },
        },
      );
    }
    const pay = async () => (await db("ht_checkout?id=eq.1"))[0].instructions;
    const notify = (row) =>
      ctx.waitUntil(
        notice(env, row, origin).catch(() =>
          console.warn("Order email unavailable"),
        ),
      );
    if (a === "uploadReceipt" && uuid(id)) {
      if (
        typeof d.picture !== "string" ||
        d.picture.length > 1400000 ||
        !/^\/9j\/[a-zA-Z0-9+/]+={0,2}$/.test(d.picture) ||
        d.picture.length % 4
      )
        return bad();
      const bytes = atob(d.picture);
      if (!bytes.endsWith("\xff\xd9")) return bad();
      return (await db("rpc/ht16_upload", {
        oid: id,
        uid: user.id,
        picture: d.picture,
      }))
        ? json({ ok: true })
        : bad(403);
    }
    if (a === "paymentStatus" && uuid(id)) {
      const [o] = await db(
        "ht_orders?select=state&id=eq." + id + "&buyer=eq." + user.id,
      );
      return o ? json(o) : bad(403);
    }
    if (a === "mine")
      return json({
        email: user.email,
        orders: await db(
          "ht_orders?select=" +
            orderCols +
            "&buyer=eq." +
            user.id +
            "&order=created_at.desc",
        ),
        instructions: await pay(),
      });
    if (
      ["quote", "purchase"].includes(a) &&
      uuid(id) &&
      Number.isInteger(d.rev)
    ) {
      const promo = String(d.promo || "")
        .trim()
        .toUpperCase();
      if (
        promo.length > 32 ||
        (a === "purchase" && !Number.isInteger(d.expected))
      )
        return bad();
      const q = await db("rpc/ht15_checkout", {
        uid: user.id,
        addr: user.email,
        pid: id,
        rev: d.rev,
        promo,
        expected: a === "quote" ? null : d.expected,
      });
      if (a === "quote" && q.amount > 0) {
        const [checkout] = await db("ht_checkout?id=eq.1");
        return json({ ...q, qr: !!checkout.bank });
      }
      if (q.error || q.existing || a === "quote") return json(q);
      const [row] = await db(
        "ht_orders?select=" + orderCols + "&id=eq." + q.id,
      );
      if (row.state === "pending") notify(row);
      return json(q);
    }
    if (["read", "answer", "cancel"].includes(a) && uuid(id)) {
      const path = "ht_orders?id=eq." + id + "&buyer=eq." + user.id;
      if (a === "cancel")
        return (
          await db(path + "&state=eq.pending", { state: "cancelled" }, "PATCH")
        ).length
          ? json({ ok: true })
          : bad(409);
      const [o] = await db(path + "&state=eq.active");
      if (!o) return bad(403);
      const p = o.snapshot;
      if (p.category !== "Academy") {
        if (a !== "read") return bad();
        const file = await download(p.asset);
        if (file.ok) {
          await record("download");
          try {
            await db("ht15_downloads", { order_id: id });
          } catch {
            console.warn("Download count unavailable");
          }
        }
        return file;
      }
      const i = d.index,
        lessons = p.lessons;
      if (
        !Number.isInteger(i) ||
        i < 0 ||
        i > o.completed ||
        i >= lessons.length
      )
        return bad(403);
      const { correct, ...lesson } = lessons[i];
      if (a === "read") await record("lesson");
      if (a === "read")
        return json({
          lesson,
          titles: lessons.map((l) => l.title),
          completed: o.completed,
          finished: o.finished_at,
        });
      if (i !== o.completed) return bad(409);
      if (d.choice !== correct) return json({ pass: false });
      const patch = { completed: i + 1 };
      if (i + 1 === lessons.length)
        patch.finished_at = new Date().toISOString();
      const updated = await db(
        path + "&state=eq.active&completed=eq." + i,
        patch,
        "PATCH",
      );
      return updated.length ? json({ pass: true }) : bad(409);
    }
    if (!admin) return bad(403);
    if (a === "preview" && uuid(id)) return await download(id);
    if (a === "import") {
      const i = d.item;
      if (
        !i ||
        !/^HTQ-(0[1-9]|1[0-9]|2[0-7])$/.test(i.sku) ||
        !str(i.filename, 150) ||
        !i.filename.startsWith(i.sku + "-") ||
        !i.filename.endsWith(".xlsx") ||
        !str(i.title, 150) ||
        !str(i.summary, 1200) ||
        !str(i.title_vi, 150) ||
        !str(i.summary_vi, 1200) ||
        !str(i.collection, 60) ||
        !str(i.payload, 5500000) ||
        !i.payload.startsWith("UEsDB") ||
        !str(i.png, 1500000) ||
        !i.png.startsWith("iVBORw0KGgo") ||
        !Number.isInteger(i.sample_n) ||
        !Number.isInteger(i.price) ||
        i.price < 0 ||
        i.price > 2000000000
      )
        return bad();
      const n = Number(i.sku.slice(4));
      i.demo_case = n <= 24 ? n - 1 : n === 25 ? 0 : n === 26 ? 2 : null;
      return json({ status: await db("rpc/ht15_import", { item: i }) });
    }
    if (a === "promo" && /^[A-Z0-9_-]{3,32}$/.test(d.code || "")) {
      if (typeof d.enabled === "boolean") {
        const rows = await db(
          "ht15_promos?code=eq." + d.code,
          { enabled: d.enabled },
          "PATCH",
        );
        return rows.length ? json({ ok: true }) : bad(409);
      }
      if (
        !Number.isInteger(d.pct) ||
        d.pct < 1 ||
        d.pct > 100 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(d.expires) ||
        (d.product && !uuid(d.product))
      )
        return bad();
      await db("ht15_promos", {
        code: d.code,
        pct: d.pct,
        expires: d.expires,
        product: d.product || null,
      });
      return json({ ok: true });
    }
    if (a === "receipt" && uuid(id)) {
      const [r] = await db("ht16_receipts?order_id=eq." + id);
      return r ? json({ image: r.image }) : bad(404);
    }
    if (a === "manager") {
      const offset =
        Number.isSafeInteger(d.offset) && d.offset >= 0 ? d.offset : 0;
      const orders = await db(
        "ht_orders?select=" +
          orderCols +
          "&order=created_at.desc,id.asc&limit=51&offset=" +
          offset,
      );
      return json({
        bank: (await db("ht_checkout?id=eq.1"))[0].bank,
        sepay: enabled(env)
          ? {
              account: env.SEPAY_ACCOUNT,
              bin: env.SEPAY_BIN,
              gateway: env.SEPAY_GATEWAY,
            }
          : null,
        reviews: await db(
          "ht16_events?result=eq.review&order=seen_at.desc&limit=10",
        ),
        stats: await db("rpc/ht15_metrics", {}),
        promos: await db("ht15_promos?order=created_at.desc"),
        orders: orders.slice(0, 50),
        more: orders.length > 50,
        items: await db("ht_products?order=created_at.asc,id.asc"),
        instructions: await pay(),
      });
    }
    if (
      a === "payment" &&
      typeof d.instructions === "string" &&
      d.instructions.length <= 1500
    ) {
      const bank = d.bank;
      if (
        bank &&
        (!str(bank.name, 60) ||
          !str(bank.holder, 100) ||
          !/^\d{6}$/.test(bank.bin) ||
          !/^\d{4,19}$/.test(bank.account) ||
          !d.instructions.trim())
      )
        return bad();
      await db(
        "ht_checkout?id=eq.1",
        { instructions: d.instructions.trim(), bank },
        "PATCH",
      );
      return json({ ok: true });
    }
    if (
      a === "decision" &&
      uuid(id) &&
      ["active", "cancelled", "revoked"].includes(d.state)
    ) {
      const patch = { state: d.state };
      if (d.state === "active") patch.activated_at = new Date().toISOString();
      const [row] = await db(
        "ht_orders?id=eq." +
          id +
          "&state=eq." +
          (d.state === "revoked" ? "active" : "pending"),
        patch,
        "PATCH",
      );
      if (!row) return bad(409);
      if (d.state === "active") notify({ ...row, title: row.snapshot.title });
      return json({ ok: true });
    }
    if (a === "save") {
      if (
        !str(d.title, 150) ||
        !str(d.summary, 1200) ||
        !Number.isInteger(d.price) ||
        d.price < 0 ||
        d.price > 2000000000 ||
        !["draft", "live", "preview"].includes(d.visibility) ||
        !["SOP", "CAPA", "OOS", "Excel", "Academy"].includes(d.category)
      )
        return bad();
      const row = {
        title: d.title,
        summary: d.summary,
        category: d.category,
        price: d.price,
        visibility: d.visibility,
        lessons: [],
        asset: null,
      };
      if (
        d.list_price != null &&
        (!Number.isInteger(d.list_price) ||
          d.list_price <= d.price ||
          d.list_price > 2000000000)
      )
        return bad();
      if (d.title_vi?.length > 150 || d.summary_vi?.length > 1200) return bad();
      Object.assign(row, {
        list_price: d.list_price ?? null,
        title_vi: d.title_vi || null,
        summary_vi: d.summary_vi || null,
      });
      if (d.visibility === "live" && d.price > 0 && !(await pay()))
        return bad(422);
      if (d.category === "Academy") {
        if (
          !Array.isArray(d.lessons) ||
          !d.lessons.length ||
          d.lessons.length > 60 ||
          d.lessons.some(
            (l) =>
              !str(l.title, 180) ||
              !str(l.body, 20000) ||
              !str(l.question, 800) ||
              !Array.isArray(l.options) ||
              l.options.length !== 3 ||
              !l.options.every((o) => str(o, 300)) ||
              ![0, 1, 2].includes(l.correct) ||
              (l.video &&
                (!str(l.video, 1000) ||
                  !/^https:\/\//i.test(l.video) ||
                  !URL.canParse(l.video))),
          )
        )
          return bad();
        row.lessons = d.lessons;
      } else if (d.file) {
        if (
          !str(d.file.name, 200) ||
          !/\.(pdf|xlsx|docx|zip|pptx)$/i.test(d.file.name) ||
          !str(d.file.data, 7000000) ||
          atob(d.file.data).length > 5242880
        )
          return bad();
        row.asset = (
          await db("ht_assets", { filename: d.file.name, content: d.file.data })
        )[0].id;
      } else if (uuid(d.asset)) row.asset = d.asset;
      else return bad();
      if (id && (!uuid(id) || !Number.isInteger(d.rev))) return bad();
      if (row.category === "Academy") row.preview_id = null;
      else if (d.png) {
        if (
          !str(d.png, 1398104) ||
          !d.png.startsWith("iVBORw0KGgo") ||
          atob(d.png).length > 1048576
        )
          return bad();
        row.preview_id = (
          await db("ht_assets", { filename: "preview.png", content: d.png })
        )[0].id;
      }
      if (id) row.revision = d.rev + 1;
      const result = await db(
        "ht_products" + (id ? "?id=eq." + id + "&revision=eq." + d.rev : ""),
        row,
        id ? "PATCH" : "POST",
      );
      return result.length ? json({ ok: true }) : bad(409);
    }
    return bad();
  } catch (e) {
    return bad(e.message === "CONFLICT" ? 409 : 502);
  }
}
