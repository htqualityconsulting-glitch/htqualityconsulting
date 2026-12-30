export function enabled(env) {
  return !!(
    env.SEPAY_WEBHOOK_SECRET?.length >= 20 &&
    env.SEPAY_GATEWAY?.trim() &&
    /^\d{4,19}$/.test(env.SEPAY_ACCOUNT) &&
    /^\d{6}$/.test(env.SEPAY_BIN)
  );
}
export async function webhook(req, env, db, notify) {
  const reply = (status) =>
    Response.json({ success: status === 200 }, { status });
  if (!enabled(env) || req.method !== "POST") return reply(404);
  const ts = req.headers.get("x-sepay-timestamp"),
    sig = req.headers.get("x-sepay-signature") || "";
  if (
    !/^\d{10}$/.test(ts) ||
    Math.abs(Date.now() / 1000 - Number(ts)) > 300 ||
    !/^sha256=[0-9a-f]{64}$/i.test(sig)
  )
    return reply(401);
  if (+req.headers.get("content-length") > 65536) return reply(413);
  const body = await req.arrayBuffer();
  if (body.byteLength > 65536) return reply(413);
  const enc = new TextEncoder(),
    key = await crypto.subtle.importKey(
      "raw",
      enc.encode(env.SEPAY_WEBHOOK_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
  const raw = new Uint8Array(11 + body.byteLength);
  raw.set(enc.encode(ts + "."));
  raw.set(new Uint8Array(body), 11);
  if (
    !(await crypto.subtle.verify(
      "HMAC",
      key,
      Uint8Array.from(sig.slice(7).match(/../g), (h) => parseInt(h, 16)),
      raw,
    ))
  )
    return reply(401);
  let v;
  try {
    v = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return reply(400);
  }
  if (
    !v ||
    !/^\d{1,20}$/.test(String(v.id)) ||
    (typeof v.id === "number" && !Number.isSafeInteger(v.id))
  )
    return reply(400);
  if (
    v.transferType !== "in" ||
    v.accountNumber !== env.SEPAY_ACCOUNT ||
    String(v.gateway).toLowerCase() !== env.SEPAY_GATEWAY.trim().toLowerCase()
  )
    return reply(200);
  if (!Number.isSafeInteger(v.transferAmount) || v.transferAmount <= 0)
    return reply(400);
  const refs =
    String(v.content || "")
      .toUpperCase()
      .match(/\bHTQC[A-F0-9]{12}\b/g) || [];
  const ref =
    refs.length === 1 && (String(v.content).match(/HTQC/gi) || []).length === 1
      ? refs[0]
      : null;
  if (!/HTQC/i.test(v.content)) return reply(200);
  const id = await db("rpc/ht16_match", {
    tx: String(v.id),
    reference_in: ref,
    amount_in: v.transferAmount,
    account_in: v.accountNumber,
    bin_in: env.SEPAY_BIN,
  });
  if (id) notify(id);
  return reply(200);
}
