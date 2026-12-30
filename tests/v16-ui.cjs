const { JSDOM } = require("jsdom"),
  fs = require("fs"),
  vm = require("vm"),
  assert = require("node:assert/strict");
const file = (n) => fs.readFileSync(__dirname + "/../dist/" + n, "utf8");
const wait = () => new Promise((r) => setImmediate(r));
const item = {
  title: "CAPA",
  category: "Academy",
  visibility: "live",
  price: 0,
  revision: 1,
  id: "abc",
  summary: "Example",
};
(async () => {
  for (const admin of [true, false]) {
    const root = admin ? "admin/" : "learn/";
    const dom = new JSDOM(file(root + "index.html"), {
      url: "https://example.org/" + root,
      runScripts: "outside-only",
    });
    const w = dom.window,
      $ = (s) => w.document.querySelector(s);
    w.HTMLElement.prototype.scrollIntoView = () => {};
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    w.HTMLDialogElement.prototype.close = function () {
      this.open = false;
      queueMicrotask(() => this.onclose?.());
    };
    w.scrollTo = () => {};
    w.confirm = () => true;
    w.sessionStorage.htBuyer = "test";
    w.fetch = async (url, opt = {}) => {
      const d = JSON.parse(opt.body || "{}");
      if (d.action === "quote") return Response.json({ amount: 0 });
      if (d.action === "purchase") return Response.json({ id: "abc" });
      if (d.action === "mine")
        return Response.json({
          orders: [
            {
              id: "demo",
              category: "Excel",
              title: "Example",
              state: "pending",
              amount: 80000,
              created_at: new Date().toISOString(),
              payment_ref: "HTQC123456789ABC",
              destination: {
                name: "Example",
                account: "0000000000",
                bin: "970407",
                holder: "DEMO",
              },
            },
            { ...item, state: "active", completed: 0, amount: 0 },
          ],
        });
      if (d.action === "read")
        return Response.json({
          titles: ["First"],
          completed: 0,
          lesson: {
            title: "First",
            body: "Sample lesson",
            options: ["A", "B", "C"],
            question: "Quiz",
          },
        });
      if (d.action === "manager")
        return Response.json({ items: [item], orders: [], instructions: "" });
      return Response.json({
        items: [
          item,
          {
            ...item,
            id: "aaa",
            sku: "HTQ-01",
            title_vi: "Hàm lượng",
            category: "Excel",
            hasPreview: true,
            price: 100000,
          },
        ],
        orders: [],
        views: [],
        slots: [],
        leads: [],
      });
    };
    const run = (s) =>
      new vm.Script(s).runInContext(dom.getInternalVMContext());
    if (admin) {
      for (const js of [
        "contact.js",
        "admin/market.js",
        "admin/sales.js",
        "admin/portal.js",
        "admin/admin.js",
      ])
        run(file(js));
      run("token='test';tab=5;portal()");
      await wait();
      assert($("#payment fieldset").disabled);
      $("#payment [name=qr]").click();
      assert(!$("#payment fieldset").disabled);
      $('[data-sale="edit:abc"]').click();
      assert($(".unit"));
      $("[data-sale=add]").click();
      assert.equal(w.document.querySelectorAll(".unit").length, 2);
    } else {
      run(file("learn/qrcode.js"));
      run(file("learn/shop.js"));
      await wait();
      $("#query").value = "ham luong";
      $("#query").oninput();
      assert.equal(w.document.querySelectorAll("#results article").length, 1);
      $('[data-action="peek:aaa"]').click();
      await wait();
      const n = $(".sample input"),
        before = $("output").textContent;
      n.value = "50";
      n.dispatchEvent(new w.Event("input", { bubbles: true }));
      assert.notEqual($("output").textContent, before);
      $(".dismiss").click();
      await wait();
      $("#language").click();
      await wait();
      assert($("#query").placeholder.includes("Search"));
      $("[data-action=academy]").click();
      await wait();
      $('[data-action="buy:abc"]').click();
      await wait();
      $(".marketDialog .buy").click();
      await wait();
      $(".marketDialog .buy").click();
      await wait();
      assert($(".qrpic svg"));
      $("[data-qr=no]").click();
      assert($(".qrbox").hidden);
      $("[data-qr=yes]").click();
      assert(!$(".qrbox").hidden);
      assert.equal($('[data-copy="80000"]').dataset.copy, "80000");
      assert($('[data-copy="HTQC123456789ABC"]'));
      $('[data-action="study:abc:0"]').click();
      await wait();
      assert($(".reading").textContent.includes("Sample lesson"));
    }
    w.close();
  }
  console.log("Shop, lesson and admin editor passed");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
