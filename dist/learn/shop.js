const $ = (s) => document.querySelector(s),
  page = $("#content"),
  params = new URLSearchParams(location.search);
let vi = localStorage.htLang !== "en",
  view = params.get("view") || "store",
  filter = "",
  catalog,
  orders = [],
  busy = false;
const hash = new URLSearchParams(location.hash.slice(1));
if (hash.has("access_token")) sessionStorage.htBuyer = hash.get("access_token");
if (location.hash)
  history.replaceState(null, "", location.pathname + location.search);
const t = (v, e) => (vi ? v : e);
const esc = (x) =>
  String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const cash = (x) =>
  x ? x.toLocaleString("vi-VN") + " ₫" : t("Miễn phí", "Free");
const btn = (act, label, cls = "buy") =>
  '<button class="' +
  cls +
  '" data-action="' +
  act +
  '">' +
  esc(label) +
  "</button>";
const note = (x) => {
  $("#notice").textContent = x;
};
const signed = () => !!sessionStorage.htBuyer;
async function api(data, binary = false) {
  const r = await fetch("/api/commerce", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + sessionStorage.htBuyer,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (r.status === 401) {
    delete sessionStorage.htBuyer;
    window.htMemberLabel?.();
    page.replaceChildren();
    chromeBar();
    login();
    throw Error(t("Vui lòng đăng nhập lại.", "Please sign in again."));
  }
  if (!r.ok)
    throw Error(
      r.status === 409
        ? t(
            "Trạng thái đã thay đổi hoặc chưa có thông tin thanh toán. Hãy tải lại.",
            "Status changed or payment is unavailable. Refresh and try again.",
          )
        : t(
            "Không truy cập được. Kiểm tra quyền hoặc tải lại.",
            "Access unavailable. Check your order or reload.",
          ),
    );
  return binary ? r : r.json();
}
function chromeBar() {
  $("#reg").textContent = t("Thư viện quy định ↗", "Regulatory library ↗");
  $("#ins").textContent = t("Phát hiện thanh tra ↗", "Inspection findings ↗");
  document.documentElement.lang = vi ? "vi" : "en";
  $("#language").textContent = vi ? "EN" : "VI";
  $("#account").textContent = signed()
    ? t("Đăng xuất", "Sign out")
    : t("Đăng nhập", "Sign in");
  $("#sections").innerHTML = [
    ["store", t("Tài liệu", "Resources")],
    ["academy", "Henry Quality Academy"],
    ["mine", t("Tủ sách & khóa học", "My library")],
  ]
    .map(([k, v]) => btn(k, v, view === k ? "current" : ""))
    .join("");
}
function login() {
  const d = $("#login");
  d.querySelector("h2").textContent = t(
    "Tài khoản thành viên",
    "Member account",
  );
  $("#passwordLogin").textContent = t(
    "Đăng nhập hoặc đăng ký",
    "Sign in or register",
  );
  d.querySelector("p").textContent = t(
    "Hoặc nhận liên kết qua email. Lần đầu đăng nhập sẽ tạo tài khoản.",
    "Or request a sign-in link by email. First use creates your account.",
  );
  d.querySelector(".buy").textContent = t("Gửi liên kết", "Send link");
  d.querySelector("[type=button]").textContent = t("Đóng", "Close");
  d.querySelector("[role=status]").textContent = "";
  if (!d.open) d.showModal();
}
$("#login [type=button]").onclick = () => $("#login").close();
$("#login form").onsubmit = async (e) => {
  e.preventDefault();
  const b = e.submitter,
    msg = $("#login [role=status]");
  b.disabled = true;
  try {
    const redirect = location.origin + "/learn/?view=mine";
    const r = await fetch(
      catalog.url + "/auth/v1/otp?redirect_to=" + encodeURIComponent(redirect),
      {
        method: "POST",
        headers: { apikey: catalog.pub, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: $("#login input").value.trim(),
          create_user: true,
        }),
      },
    );
    if (!r.ok) throw Error();
    msg.textContent = t(
      "Kiểm tra hộp thư và mở liên kết để tiếp tục.",
      "Check your email and open the sign-in link.",
    );
  } catch {
    msg.textContent = t(
      "Chưa gửi được. Kiểm tra email hoặc thử lại sau.",
      "Could not send. Check your address or try later.",
    );
  } finally {
    b.disabled = false;
  }
};
$("#account").onclick = async () => {
  if (!signed()) return login();
  const auth = sessionStorage.htBuyer;
  delete sessionStorage.htBuyer;
  orders = [];
  window.htMemberLabel?.();
  page.replaceChildren();
  view = "store";
  render();
  await fetch(catalog.url + "/auth/v1/logout?scope=local", {
    method: "POST",
    headers: { apikey: catalog.pub, Authorization: "Bearer " + auth },
  }).catch(() => {});
};
$("#language").onclick = () => {
  vi = !vi;
  localStorage.htLang = vi ? "vi" : "en";
  render();
};
function hero(title, desc) {
  return (
    '<div class="splash"><small>HT QUALITY CONSULTING</small><h1>' +
    esc(title) +
    "</h1><p>" +
    esc(desc) +
    "</p></div>"
  );
}
function originalListing() {
  const course = view === "academy";
  const list = catalog.items.filter(
    (p) =>
      (p.category === "Academy") === course &&
      (!filter || course || p.category === filter),
  );
  page.innerHTML =
    hero(
      course
        ? "Henry Quality Academy"
        : t("Tài liệu QA & QC", "QA & QC resources"),
      course
        ? t(
            "Học theo tình huống, trả lời câu hỏi và tiếp tục từ bài gần nhất.",
            "Work through cases, check your understanding and resume your lessons.",
          )
        : t(
            "Chọn biểu mẫu phù hợp với công việc của nhóm. Xem mô tả và giá trước khi đặt.",
            "Explore editable templates and workbooks for your team.",
          ),
    ) +
    (course
      ? ""
      : '<div class="tools filters">' +
        ["", "SOP", "CAPA", "OOS", "Excel"]
          .map((k) =>
            btn(
              "filter:" + k,
              k || t("Tất cả", "All"),
              filter === k ? "current" : "",
            ),
          )
          .join("") +
        "</div>") +
    '<div class="shelves">' +
    list
      .map(
        (p) =>
          '<article class="product"><div class="cover c' +
          p.category +
          '"><strong>' +
          esc(p.category) +
          '</strong><span>HTQC</span></div><div class="inside"><h2>' +
          esc(titleOf(p)) +
          "</h2><p>" +
          esc(descOf(p)) +
          '</p><div class="tools">' +
          (p.visibility === "live"
            ? "<b>" +
              cash(p.price) +
              "</b>" +
              btn(
                "buy:" + p.id,
                course
                  ? t("Đăng ký", "Enroll")
                  : t("Đặt tài liệu", "Get resource"),
              )
            : "<b>" + t("Sắp mở bán", "Coming soon") + "</b>") +
          "</div></div></article>",
      )
      .join("") +
    "</div>" +
    (!list.length ? t("Chưa có nội dung.", "No items yet.") : "");
}
const code = (o) => o.id.slice(0, 8).toUpperCase();
async function library() {
  if (!signed()) {
    page.innerHTML =
      hero(
        t("Tủ sách của tôi", "My library"),
        t(
          "Đăng nhập để xem đơn hàng và tiến độ học.",
          "Sign in to see your orders and progress.",
        ),
      ) + btn("login", t("Đăng nhập", "Sign in"));
    return;
  }
  const m = await api({ action: "mine" });
  if (!signed() || view !== "mine") return;
  orders = m.orders;
  page.innerHTML =
    hero(t("Tủ sách của tôi", "My library"), m.email) +
    '<div class="tools">' +
    btn("mine", t("Làm mới", "Refresh"), "plain") +
    "</div>" +
    (!orders.length
      ? t(
          "Chưa có đơn hàng. Chọn Tài liệu hoặc Henry Quality Academy để bắt đầu.",
          "No orders yet. Choose Resources or Henry Quality Academy to get started.",
        )
      : "") +
    orders
      .map((o) => {
        const academy = o.category === "Academy";
        return (
          '<article class="order"><small>' +
          esc(o.category) +
          " · #" +
          (o.payment_ref || code(o)) +
          " · " +
          cash(o.amount) +
          "</small><h2>" +
          esc(titleOf(o)) +
          "</h2>" +
          (o.state === "pending"
            ? paymentPanel(o, m.instructions) +
              btn(
                "cancel:" + o.id,
                t("Hủy đơn chưa thanh toán", "Cancel unpaid order"),
                "plain",
              )
            : o.state === "active"
              ? academy
                ? "<p>" +
                  (o.finished_at
                    ? t("Đã hoàn thành", "Completed")
                    : t("Số bài đã hoàn thành", "Lessons completed") +
                      " · " +
                      o.completed) +
                  "</p>" +
                  btn(
                    "study:" + o.id + ":" + (o.finished_at ? 0 : o.completed),
                    o.finished_at
                      ? t("Ôn tập", "Review")
                      : t("Vào học", "Study"),
                  )
                : btn("download:" + o.id, t("Tải tài liệu", "Download"))
              : o.state === "revoked"
                ? t("Đã thu hồi quyền", "Access revoked")
                : t("Đã hủy", "Cancelled")) +
          "</article>"
        );
      })
      .join("");
  setupPayments();
}
async function study(id, index) {
  const r = await api({ action: "read", id, index }),
    l = r.lesson;
  if (!signed()) return;
  page.innerHTML =
    '<div class="lesson"><div class="syllabus">' +
    btn("mine", t("← Tủ sách", "← Library"), "plain") +
    '<h2>Henry Quality Academy</h2><progress value="' +
    r.completed +
    '" max="' +
    r.titles.length +
    '"></progress><p>' +
    r.completed +
    " / " +
    r.titles.length +
    "</p>" +
    r.titles
      .map(
        (v, i) =>
          "<button " +
          (i > r.completed ? "disabled" : "") +
          ' class="' +
          (i === index ? "current" : "") +
          '" data-action="study:' +
          id +
          ":" +
          i +
          '">' +
          (i < r.completed ? "✓ " : "") +
          (i + 1) +
          ". " +
          esc(v) +
          "</button>",
      )
      .join("") +
    '</div><article class="reading"><h1>' +
    esc(l.title) +
    "</h1>" +
    (l.video
      ? '<a class="plain" target="_blank" rel="noopener noreferrer" href="' +
        esc(l.video) +
        '">' +
        t("Xem video ↗", "Watch video ↗") +
        "</a>"
      : "") +
    "<p>" +
    esc(l.body) +
    "</p><h2>" +
    esc(l.question) +
    "</h2>" +
    l.options
      .map((v, i) => btn("answer:" + id + ":" + index + ":" + i, v, "option"))
      .join("") +
    '<div id="feedback" role="status"></div>' +
    (index < r.completed
      ? index + 1 < r.titles.length
        ? btn(
            "study:" + id + ":" + (index + 1),
            t("Bài tiếp theo", "Next lesson"),
          )
        : btn("mine", t("Đã hoàn thành · Tủ sách", "Completed · Library"))
      : "") +
    "</article></div>";
  window.scrollTo(0, 0);
}
async function render() {
  note("");
  chromeBar();
  if (!catalog) return;
  try {
    if (view === "mine") await library();
    else listing();
  } catch (e) {
    note(e.message);
  }
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-action]");
  if (!b || busy) return;
  const [a, id, i, c] = b.dataset.action.split(":");
  busy = true;
  b.disabled = true;
  note("");
  try {
    if (["store", "academy", "mine"].includes(a)) {
      view = a;
      window.htVisit?.(a);
      filter = "";
      history.replaceState(null, "", "?view=" + view);
      return await render();
    }
    if (a === "clear") {
      filter = "";
      return listing();
    }
    if (a === "filter") {
      filter = id;
      return listing();
    }
    if (a === "peek")
      return inspectProduct(catalog.items.find((x) => x.id === id));
    if (a === "login" || !signed()) return login();
    if (a === "buy") {
      const p = catalog.items.find((x) => x.id === id);
      return checkout(p);
    }
    if (
      a === "cancel" &&
      confirm(
        t(
          "Chỉ hủy nếu chưa chuyển khoản. Tiếp tục?",
          "Cancel only if unpaid. Continue?",
        ),
      )
    ) {
      await api({ action: a, id });
      await render();
    }
    if (a === "download") {
      const r = await api({ action: "read", id }, true),
        link = document.createElement("a");
      link.download = r.headers.get("Content-Disposition").split('"')[1];
      link.href = URL.createObjectURL(await r.blob());
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    }
    if (a === "study") await study(id, +i);
    if (a === "answer") {
      const o = orders.find((x) => x.id === id);
      if (+i < o.completed) {
        $("#feedback").textContent = t(
          "Bài này đã hoàn thành.",
          "Lesson already completed.",
        );
        return;
      }
      const r = await api({ action: "answer", id, index: +i, choice: +c });
      if (!r.pass) {
        $("#feedback").textContent = t(
          "Chưa đúng. Hãy xem lại tình huống và thử lại.",
          "Review the case and try again.",
        );
        return;
      }
      o.completed++;
      await study(id, +i);
      $("#feedback").textContent = t(
        "Chính xác. Đã lưu tiến độ.",
        "Correct. Progress saved.",
      );
    }
  } catch (err) {
    note(err.message);
    window.scrollTo(0, 0);
  } finally {
    busy = false;
    b.disabled = false;
  }
});
(async () => {
  chromeBar();
  try {
    const r = await fetch("/api/commerce");
    if (!r.ok) throw Error();
    catalog = await r.json();
    await render();
  } catch {
    note(
      t(
        "Chưa tải được danh mục. Vui lòng thử lại sau.",
        "Catalog unavailable. Try again later.",
      ),
    );
  }
})();

const samples = {
  "HTQ-01": [
    ["Batch", "Result"],
    ["B001", 99.2],
    ["B002", 100],
    ["B003", 99.6],
    ["B004", 100.8],
    ["B005", 100.2],
    ["B006", 101.1],
  ],
  "HTQ-02": [
    ["Month", "Result"],
    [0, 101],
    [1, 100.7],
    [2, 100.8],
    [3, 100.1],
    [6, 99.6],
    [9, 99.1],
  ],
  "HTQ-03": [
    ["Batch", "Result"],
    ["B001", 501],
    ["B002", 498],
    ["B003", 501],
    ["B004", 503],
    ["B005", 499],
    ["B006", 500],
  ],
  "HTQ-04": [
    ["Batch", "Result"],
    ["B001", 100],
    ["B002", 99.7],
    ["B003", 100.2],
    ["B004", 100.6],
    ["B005", 99.9],
    ["B006", 99.3],
  ],
  "HTQ-05": [
    ["Batch", "Input", "Output"],
    ["B001", 1000, 980],
    ["B002", 1000, 974],
    ["B003", 1000, 988],
    ["B004", 1000, 990],
    ["B005", 1000, 973],
    ["B006", 1000, 980],
  ],
  "HTQ-06": [
    ["Batch", "Result", "Group"],
    ["B001", 100.083, "HPLC-01"],
    ["B002", 99.0415, "HPLC-02"],
    ["B003", 99.2966, "HPLC-03"],
    ["B004", 100.3975, "HPLC-01"],
    ["B005", 101.3116, "HPLC-02"],
    ["B006", 99.4068, "HPLC-03"],
  ],
  "HTQ-07": [
    ["Batch", "Result", "Group"],
    ["B001", 100.573, "QC-01"],
    ["B002", 100.1295, "QC-02"],
    ["B003", 96.4292, "QC-03"],
    ["B004", 99.5114, "QC-01"],
    ["B005", 101.3167, "QC-02"],
    ["B006", 97.4686, "QC-03"],
  ],
  "HTQ-08": [
    ["Batch", "Result"],
    ["B001", 87.5698],
    ["B002", 85.8894],
    ["B003", 95.2438],
    ["B004", 85.6669],
    ["B005", 86.5825],
    ["B006", 91.0598],
  ],
  "HTQ-09": [
    ["Batch", "Result"],
    ["B001", 9.9401],
    ["B002", 10.039],
    ["B003", 10.1215],
    ["B004", 9.9954],
    ["B005", 9.9916],
    ["B006", 9.9982],
  ],
  "HTQ-10": [
    ["Batch", "Result"],
    ["B001", 15.5511],
    ["B002", 14.7477],
    ["B003", 16.8845],
    ["B004", 16.6179],
    ["B005", 17.2096],
    ["B006", 16.9445],
  ],
  "HTQ-11": [
    ["Batch", "Result"],
    ["B001", 6.3547],
    ["B002", 6.4466],
    ["B003", 6.4583],
    ["B004", 6.4645],
    ["B005", 6.4761],
    ["B006", 6.4478],
  ],
  "HTQ-12": [
    ["Batch", "Result"],
    ["B001", 14.7336],
    ["B002", 13.475],
    ["B003", 13.081],
    ["B004", 14.0082],
    ["B005", 13.9554],
    ["B006", 13.9643],
  ],
  "HTQ-13": [
    ["Month", "Result"],
    [0, 0.965],
    [1, 1.1531],
    [2, 1.1541],
    [3, 1.2774],
    [6, 1.6237],
    [9, 2.0573],
  ],
  "HTQ-14": [
    ["Month", "Result"],
    [0, 0.0448],
    [1, 0.0953],
    [2, 0.1204],
    [3, 0.1318],
    [6, 0.1794],
    [9, 0.264],
  ],
  "HTQ-15": [
    ["Batch", "Input", "Output"],
    ["B001", 1000, 978.949],
    ["B002", 1000, 982.836],
    ["B003", 1000, 963.537],
    ["B004", 1000, 969.707],
    ["B005", 1000, 984.704],
    ["B006", 1000, 968.245],
  ],
  "HTQ-16": [
    ["Batch", "Result"],
    ["B001", 99.9521],
    ["B002", 100.2089],
    ["B003", 102.1841],
    ["B004", 100.0972],
    ["B005", 101.2285],
    ["B006", 100.9215],
  ],
  "HTQ-17": [
    ["Batch", "Result"],
    ["B001", 2],
    ["B002", 6],
    ["B003", 5],
    ["B004", 2],
    ["B005", 5],
    ["B006", 4],
  ],
  "HTQ-18": [
    ["Batch", "Result"],
    ["B001", 2],
    ["B002", 7],
    ["B003", 4],
    ["B004", 9],
    ["B005", 6],
    ["B006", 8],
  ],
  "HTQ-19": [
    ["Batch", "Result"],
    ["B001", 5],
    ["B002", 9],
    ["B003", 9],
    ["B004", 8],
    ["B005", 7],
    ["B006", 6],
  ],
  "HTQ-20": [
    ["Batch", "Result"],
    ["B001", 7],
    ["B002", 15],
    ["B003", 6],
    ["B004", 9],
    ["B005", 9],
    ["B006", 10],
  ],
  "HTQ-21": [
    ["Batch", "Result", "X"],
    ["B001", 42.8571, 8],
    ["B002", 42.4351, 8.2],
    ["B003", 43.2841, 8.4],
    ["B004", 41.5736, 8.6],
    ["B005", 41.5924, 8.8],
    ["B006", 41.6072, 9],
  ],
  "HTQ-22": [
    ["Batch", "Result"],
    ["B001", 100.3882],
    ["B002", 99.4667],
    ["B003", 99.5645],
    ["B004", 99.9563],
    ["B005", 99.6176],
    ["B006", 101.1309],
  ],
  "HTQ-23": [
    ["Batch", "Result", "Group"],
    ["P1", 9.4238, "QC-01"],
    ["P2", 9.5569, "QC-01"],
    ["P3", 9.7203, "QC-01"],
    ["P4", 9.8067, "QC-01"],
    ["P5", 9.9305, "QC-01"],
    ["P6", 10.0184, "QC-01"],
  ],
  "HTQ-24": [
    ["Batch", "Result", "X", "X2"],
    ["T1", 45.0367, 1, 13],
    ["T2", 45.7795, 2, 15],
    ["T3", 43.8486, 3, 14],
    ["T4", 46.4633, 4, 14],
    ["T5", 50.9126, 5, 21],
    ["T6", 56.0151, 6, 35],
  ],
  "HTQ-25": [
    ["Batch", "Result"],
    ["B001", 99.2],
    ["B002", 100],
    ["B003", 99.6],
    ["B004", 100.8],
    ["B005", 100.2],
    ["B006", 101.1],
  ],
  "HTQ-26": [
    ["Batch", "Result"],
    ["B001", 501],
    ["B002", 498],
    ["B003", 501],
    ["B004", 503],
    ["B005", 499],
    ["B006", 500],
  ],
  "HTQ-27": [
    ["Defect", "Count"],
    ["Seal", 41],
    ["Print", 26],
    ["Label", 18],
    ["Fill", 13],
    ["Cap", 8],
    ["Carton", 7],
  ],
};

const titleOf = (p) => (vi && p.title_vi) || p.title,
  descOf = (p) => (vi && p.summary_vi) || p.summary;
const fold = (x) =>
  x
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("đ", "d");
const previewURL = (p) => "/api/commerce?preview=" + encodeURIComponent(p.id);
function listing() {
  if (view === "academy") return originalListing();
  const items = catalog.items.filter((p) => p.category !== "Academy");
  const groups = [...new Set(items.map((p) => p.collection).filter(Boolean))];
  page.innerHTML =
    hero(
      t("Kho biểu mẫu chất lượng", "Quality template marketplace"),
      t(
        "Tìm biểu mẫu QA và QC, xem bảng tính mẫu và thử dữ liệu trước khi đặt mua.",
        "Browse QA and QC resources, inspect workbook layouts and try sample data before ordering.",
      ),
    ) +
    `<div class="finder"><input type="search" id="query" aria-label="${t("Tìm kiếm", "Search")}" placeholder="${t("Tìm tên, mã hoặc phương pháp…", "Search titles, SKUs or methods…")}">
 <select id="group" aria-label="Collection"><option value="">${t("Tất cả bộ", "All collections")}</option>${groups.map((g) => "<option>" + esc(g) + "</option>").join("")}</select>
 <select id="cost" aria-label="Price"><option value="">${t("Mọi mức giá", "All prices")}</option><option value="free">${cash(0)}</option><option value="paid">${t("Có phí", "Paid")}</option><option value="sale">${t("Giảm giá", "On sale")}</option></select>
 <select id="sort" aria-label="Sort"><option value="">${t("Bán chạy", "Best sellers")}</option><option value="sku">SKU</option><option value="low">${t("Giá tăng dần", "Lowest price")}</option><option value="high">${t("Giá giảm dần", "Highest price")}</option></select></div>
 <div class="tools filters">${["", "Excel", "SOP", "CAPA", "OOS"].map((k) => btn("filter:" + k, k || t("Tất cả", "All"), filter === k ? "current" : "")).join("")}<span id="matches" role="status"></span></div><div class="shelves" id="results"></div>`;
  function draw() {
    const word = fold($("#query").value.trim()),
      cost = $("#cost").value,
      group = $("#group").value,
      sort = $("#sort").value;
    const list = items.filter(
      (p) =>
        (!filter || p.category === filter) &&
        (!group || p.collection === group) &&
        (!cost ||
          (p.visibility === "live" &&
            (cost === "sale"
              ? p.list_price > p.price
              : cost === "paid"
                ? p.price > 0
                : !p.price))) &&
        fold(
          [
            p.sku,
            p.collection,
            p.category,
            p.title,
            p.title_vi,
            p.summary,
            p.summary_vi,
          ].join(" "),
        ).includes(word),
    );
    list.sort((a, b) =>
      sort === "low"
        ? a.price - b.price
        : sort === "high"
          ? b.price - a.price
          : sort === "sku"
            ? (a.sku || "~").localeCompare(b.sku || "~")
            : (a.rank || 99) - (b.rank || 99),
    );
    $("#matches").textContent = list.length + t(" kết quả", " results");
    $("#results").innerHTML =
      list
        .map(
          (
            p,
          ) => `<article class="product"><button class="shot c${p.category}" data-action="peek:${p.id}">${p.hasPreview ? '<img loading="lazy" src="' + previewURL(p) + '" alt="' + esc(titleOf(p)) + '">' : "<strong>" + esc(p.category) + "</strong>"}${p.rank ? "<span>★ " + t("Bán chạy", "Best seller") + "</span>" : ""}</button>
 <div class="inside"><small>${esc([p.sku || p.category, p.collection].filter(Boolean).join("  /  "))}</small><h2>${esc(titleOf(p))}</h2><p>${esc(descOf(p))}</p><div class="price">${priceTag(p)}</div><div class="tools">${btn("peek:" + p.id, t("Xem trước", "Preview"), "peek")}${orderButton(p)}</div></div></article>`,
        )
        .join("") ||
      "<p>" +
        t("Không có kết quả.", "No matching resources.") +
        "</p>" +
        btn("clear", t("Xóa bộ lọc", "Clear filters"));
  }
  page.querySelectorAll(".finder>*").forEach((x) => (x.oninput = draw));
  page.querySelectorAll(".filters button").forEach(
    (b) =>
      (b.onclick = (e) => {
        e.stopPropagation();
        filter = b.dataset.action.split(":")[1];
        page
          .querySelectorAll(".filters button")
          .forEach((x) => x.classList.toggle("current", x === b));
        draw();
      }),
  );
  draw();
}
function priceTag(p) {
  return p.visibility === "live"
    ? (p.list_price > p.price ? "<del>" + cash(p.list_price) + "</del> " : "") +
        "<b>" +
        cash(p.price) +
        "</b>"
    : t("Sắp mở bán", "Coming soon");
}
function orderButton(p) {
  return p.visibility === "live"
    ? btn(
        "buy:" + p.id,
        p.price ? t("Đặt mua", "Order") : t("Nhận miễn phí", "Get free"),
      )
    : "";
}
function modal(title, html) {
  const d = document.createElement("dialog");
  d.className = "marketDialog";
  d.innerHTML =
    '<button class="dismiss" aria-label="' +
    t("Đóng", "Close") +
    '">×</button><h2>' +
    esc(title) +
    "</h2>" +
    html;
  document.body.append(d);
  d.querySelector(".dismiss").onclick = () => d.close();
  d.onclose = () => d.remove();
  d.showModal();
  return d;
}
function inspectProduct(p) {
  const sample = samples[p.sku],
    demo = p.demo_case != null && catalog.lab;
  const d = modal(
    titleOf(p),
    `<p>${esc(descOf(p))}</p>
 ${p.hasPreview ? '<div class="sheet"><img src="' + previewURL(p) + '" alt="' + esc(titleOf(p)) + '"></div>' : ""}
 ${sample ? "<p>" + t("Số dòng yêu cầu", "Required rows") + " · " + p.sample_n + "</p><details open><summary>" + t("Thử 6 dòng ví dụ · chỉ tính trung bình cột đã sửa", "Try six example rows · mean of edited column only") + '</summary><div class="sample"></div><output></output></details>' : ""}
 <div class="tools">${priceTag(p)}${orderButton(p)}${demo ? '<a target="_blank" rel="noopener noreferrer" href="' + esc(catalog.lab) + "?case=" + p.demo_case + "&amp;lang=" + (vi ? "vi" : "en") + '">' + t("Thử ví dụ liên quan trên HT TrendLab ↗", "Related HT TrendLab demo ↗") + "</a>" : ""}</div>`,
  );
  d.classList.add("wide");
  const img = d.querySelector("img");
  if (img) img.onclick = () => img.classList.toggle("zoom");
  const buy = d.querySelector(".buy");
  if (buy) buy.onclick = () => d.close();
  if (!sample) return;
  const grid = d.querySelector(".sample"),
    col = sample[0][1] === "Input" ? 2 : 1;
  grid.innerHTML =
    "<table>" +
    sample
      .map(
        (r, i) =>
          "<tr>" +
          r
            .map(
              (v, j) =>
                "<td>" +
                (i && j === col
                  ? '<input type="number" step="any" aria-label="' +
                    esc(sample[0][j] + " " + i) +
                    '" value="' +
                    esc(v) +
                    '">'
                  : esc(v)) +
                "</td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</table>";
  grid.oninput = () => {
    const nums = [...grid.querySelectorAll("input")].map(
      (x) => x.valueAsNumber,
    );
    d.querySelector("output").textContent =
      t("Trung bình mẫu", "Sample mean") +
      " · " +
      sample[0][col] +
      " = " +
      (nums.every(Number.isFinite)
        ? (nums.reduce((x, y) => x + y, 0) / nums.length).toLocaleString(
            vi ? "vi-VN" : "en-US",
            { maximumFractionDigits: 5 },
          )
        : "—");
  };
  grid.oninput();
}
function checkout(p) {
  const d = modal(
    titleOf(p),
    `<div class="summary16">${p.hasPreview ? '<img alt="" src="' + previewURL(p) + '">' : ""}<div><small>${esc(p.sku || p.category)} · ${t("Đơn hàng", "Checkout")}</small><p>${priceTag(p)}</p></div></div>${p.price ? "<label>" + t("Mã giảm giá (nếu có)", "Coupon code (optional)") + '<input maxlength="32"></label>' : ""}<p role="status"></p><button class="buy">${t("Kiểm tra giá", "Review total")}</button>`,
  );
  const input = d.querySelector("input"),
    status = d.querySelector("[role=status]"),
    b = d.querySelector(".buy");
  let expected = null;
  function reset() {
    d.querySelector(".method16")?.remove();
    expected = null;
    status.textContent = "";
    b.textContent = t("Kiểm tra giá", "Review total");
  }
  if (input) input.oninput = reset;
  b.onclick = async () => {
    b.disabled = true;
    if (input) input.disabled = true;
    try {
      const q = await api({
        action: expected === null ? "quote" : "purchase",
        id: p.id,
        rev: p.revision,
        expected,
        promo: input?.value || "",
      });
      if (q.error) {
        reset();
        status.textContent =
          q.error === "coupon"
            ? t(
                "Mã không hợp lệ, đã hết hạn hoặc không áp dụng.",
                "Code invalid, expired or inapplicable.",
              )
            : q.error === "payment"
              ? t(
                  "Chưa thể nhận đơn. Liên hệ HTQC.",
                  "Ordering unavailable. Contact HTQC.",
                )
              : t(
                  "Giá đã thay đổi. Tải lại trang.",
                  "Price changed. Reload this page.",
                );
        return;
      }
      if (q.id) {
        d.close();
        view = "mine";
        history.replaceState(null, "", "?view=mine");
        await render();
        const panel = document.getElementById("pay-" + q.id);
        if (panel) {
          if (d.querySelector(".method16 select")?.value === "no")
            panel.querySelector("[data-qr=no]")?.click();
          panel.scrollIntoView({ block: "center" });
          panel.querySelector("summary").focus();
        } else window.scrollTo(0, 0);
        return;
      }
      expected = q.amount;
      if (q.qr)
        b.insertAdjacentHTML(
          "beforebegin",
          '<label class="method16">' +
            t("Phương thức thanh toán", "Payment method") +
            '<select><option value="yes">VietQR</option><option value="no">' +
            t("Chuyển khoản thủ công", "Manual bank transfer") +
            "</option></select></label>",
        );
      status.textContent =
        (q.discount ? t("Giảm ", "Discount ") + cash(q.discount) + " · " : "") +
        t("Tổng ", "Total ") +
        cash(q.amount) +
        (q.amount
          ? t(
              ". Chuyển khoản sau khi đặt đơn. Chỉ chuyển một lần và chờ xác nhận.",
              ". Transfer after ordering. Pay once and wait for confirmation.",
            )
          : "");
      b.textContent = q.amount
        ? t("Xác nhận đặt mua", "Confirm order")
        : t("Thêm vào tủ sách", "Add to library");
    } catch (e) {
      status.textContent = e.message;
    } finally {
      b.disabled = false;
      if (input) input.disabled = false;
    }
  };
}

function vietPayload(bank, amount, ref) {
  if (
    !/^\d{6}$/.test(bank.bin) ||
    !/^\d{4,19}$/.test(bank.account) ||
    !Number.isInteger(amount) ||
    amount < 1 ||
    !/^HTQC[A-F0-9]{12}$/.test(ref)
  )
    throw Error("VietQR");
  const field = (id, value) =>
    id + String(value.length).padStart(2, "0") + value;
  const merchant =
    field("00", "A000000727") +
    field("01", field("00", bank.bin) + field("01", bank.account)) +
    field("02", "QRIBFTTA");
  const body =
    "000201010212" +
    field("38", merchant) +
    "5303704" +
    field("54", String(amount)) +
    "5802VN" +
    field("62", field("08", ref)) +
    "6304";
  let crc = 65535;
  for (const c of body) {
    crc ^= c.charCodeAt(0) << 8;
    for (let j = 0; j < 8; j++)
      crc = ((crc << 1) ^ (crc & 32768 ? 4129 : 0)) & 65535;
  }
  return body + crc.toString(16).toUpperCase().padStart(4, "0");
}
function paymentPanel(o, instructions) {
  instructions = o.destination?.instructions ?? instructions;
  const bank = o.destination,
    ref = o.payment_ref || "HTQC-" + code(o);
  const line = (label, value, copy = value) =>
    `<div class="payrow"><div><small>${label}</small><strong>${esc(value)}</strong></div>${copy ? '<button data-copy="' + esc(copy) + '">' + t("Sao chép", "Copy") + "</button>" : ""}</div>`;
  return `<details open class="pay16" id="pay-${o.id}"><summary>${t("Chờ xác nhận thanh toán", "Awaiting payment")} · ${cash(o.amount)}</summary>
 <div class="reminder"></div>
 ${bank ? `<div class="tools"><button class="current" data-qr="yes">VietQR</button><button data-qr="no">${t("Nhập thủ công", "Manual transfer")}</button></div>` : ""}
 <div class="bankgrid">${bank ? '<div class="qrbox"><div class="qrpic"></div><small>' + t("Quét bằng ứng dụng ngân hàng", "Scan with your banking app") + "</small></div>" : ""}
 <div>${bank ? line(t("Ngân hàng", "Bank"), bank.name, null) + line(t("Chủ tài khoản", "Account holder"), bank.holder, null) + line(t("Số tài khoản", "Account number"), bank.account) : '<p class="instructions">' + esc(instructions) + "</p>"}
 ${line(t("Số tiền", "Amount"), cash(o.amount), String(o.amount))}${line(t("Nội dung chuyển khoản", "Transfer reference"), ref)}</div></div>
 <p>${t("Kiểm tra đúng người nhận, số tiền và nội dung. Nếu đã chuyển, không chuyển lại.", "Verify the recipient, amount and reference. If you already paid, do not transfer again.")}</p>
 ${bank && instructions ? "<details><summary>" + t("Hướng dẫn bổ sung", "Additional instructions") + '</summary><p class="instructions">' + esc(instructions) + "</p></details>" : ""}
 <div class="tools"><button class="buy" data-check>${t("Kiểm tra thanh toán", "Check payment")}</button><button data-proof>${o.receipt_at ? t("Thay biên lai", "Replace receipt") : t("Gửi biên lai", "Upload receipt")}</button></div>
 <small>${o.receipt_at ? t("Đã gửi biên lai. ", "Receipt submitted. ") : ""}${t("Ảnh JPG hoặc PNG tùy chọn. Che thông tin riêng tư. Chỉ cấp quyền sau khi xác nhận thanh toán.", "Optional JPG or PNG. Hide unrelated private details. Access follows payment verification.")}</small>
 <input type="file" hidden accept="image/jpeg,image/png"><div role="status"></div></details>`;
}
async function receiptImage(file) {
  if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 8388608)
    throw Error(
      t("Chọn JPG hoặc PNG tối đa 8 MB.", "Choose a JPG or PNG up to 8 MB."),
    );
  const bitmap = await createImageBitmap(file),
    scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height)),
    c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bitmap.width * scale));
  c.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = c.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bitmap, 0, 0, c.width, c.height);
  bitmap.close();
  for (const quality of [0.88, 0.7, 0.5]) {
    const data = c.toDataURL("image/jpeg", quality).split(",")[1];
    if (data.length <= 1400000) return data;
  }
  throw Error(t("Ảnh quá lớn.", "Image too large."));
}
function setupPayments() {
  for (const panel of page.querySelectorAll(".pay16")) {
    const id = panel.id.slice(4),
      o = orders.find((x) => x.id === id),
      q = (s) => panel.querySelector(s),
      msg = q("[role=status]"),
      upload = q("input");
    if (o.destination) {
      try {
        const qr = qrcode(0, "M");
        qr.addData(vietPayload(o.destination, o.amount, o.payment_ref), "Byte");
        qr.make();
        q(".qrpic").innerHTML = qr.createSvgTag({
          cellSize: 5,
          margin: 20,
          scalable: true,
        });
      } catch {
        q(".qrbox").remove();
        q(".tools").remove();
        msg.textContent = t(
          "Vui lòng nhập thủ công.",
          "Please use manual transfer.",
        );
      }
    }
    panel.onclick = async (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.qr) {
        q(".qrbox").hidden = b.dataset.qr === "no";
        panel
          .querySelectorAll("[data-qr]")
          .forEach((x) => x.classList.toggle("current", x === b));
      }
      if (b.dataset.copy) {
        try {
          await navigator.clipboard.writeText(b.dataset.copy);
          msg.textContent = t("Đã sao chép", "Copied") + " · " + b.dataset.copy;
        } catch {
          window.prompt(t("Sao chép", "Copy"), b.dataset.copy);
        }
      }
      if (b.hasAttribute("data-proof")) upload.click();
      if (b.hasAttribute("data-check")) await check(true);
    };
    upload.onchange = async () => {
      const file = upload.files[0];
      if (!file) return;
      const button = q("[data-proof]");
      button.disabled = true;
      msg.textContent = t("Đang gửi…", "Uploading…");
      try {
        await api({
          action: "uploadReceipt",
          id,
          picture: await receiptImage(file),
        });
        msg.textContent = t(
          "Đã nhận biên lai. Đang chờ xác nhận.",
          "Receipt received. Awaiting verification.",
        );
        button.textContent = t("Thay biên lai", "Replace receipt");
      } catch (e) {
        msg.textContent = e.message;
      } finally {
        button.disabled = false;
        upload.value = "";
      }
    };
    let checking = false;
    async function check(manual) {
      if (checking || !panel.isConnected || !signed()) return;
      checking = true;
      try {
        const result = await api({ action: "paymentStatus", id });
        if (!panel.isConnected || view !== "mine") return;
        if (result.state !== "pending") {
          await library();
          if (result.state === "active")
            note(
              t(
                "Đã thanh toán. Tài liệu đã sẵn sàng.",
                "Payment confirmed. Your purchase is ready.",
              ),
            );
        } else if (manual)
          msg.textContent = t(
            "Chưa xác nhận. Nếu đã trả tiền, vui lòng chờ.",
            "Still pending. If you paid, please wait.",
          );
      } catch (e) {
        if (manual) msg.textContent = e.message;
      } finally {
        checking = false;
      }
    }
    const stop = Date.parse(o.created_at) + 900000;
    function tick() {
      if (!panel.isConnected) return;
      const left = Math.ceil((stop - Date.now()) / 1000);
      q(".reminder").textContent =
        left > 0
          ? t("Thời gian gợi ý · ", "Suggested payment window · ") +
            Math.floor(left / 60) +
            ":" +
            String(left % 60).padStart(2, "0")
          : t(
              "Đơn vẫn đang chờ. Kiểm tra trạng thái trước khi chuyển.",
              "Order still pending. Check its status before paying.",
            );
      if (left > 0) setTimeout(tick, 1000);
    }
    tick();
    if (panel === page.querySelector(".pay16")) {
      let count = 0;
      const timer = setInterval(() => {
        if (!panel.isConnected || ++count > 60) {
          clearInterval(timer);
          return;
        }
        if (!document.hidden && panel.open) check(false);
      }, 15000);
    }
  }
}
