function sales() {
  const root = document.createElement("div");
  root.id = "sales";
  el("page").replaceChildren(root);
  let state,
    offset = 0;
  const B = (action, label) =>
    '<button type="button" class="minor" data-sale="' +
    action +
    '">' +
    label +
    "</button>";
  const currency = (n) => n.toLocaleString("vi-VN") + " ₫";
  const field = (label, name, value = "", type = "text") =>
    "<label>" +
    label +
    (type === "area"
      ? '<textarea required name="' + name + '">' + esc(value) + "</textarea>"
      : '<input required name="' +
        name +
        '" type="' +
        type +
        '" value="' +
        esc(value) +
        '">') +
    "</label>";
  const select = (name, items, value) =>
    '<select name="' +
    name +
    '">' +
    items
      .map(
        ([k, v]) =>
          '<option value="' +
          k +
          '" ' +
          (String(k) === String(value) ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    "</select>";
  const statuses = {
    pending: t("Chờ thanh toán", "Pending"),
    active: t("Đã cấp quyền", "Active"),
    cancelled: t("Đã hủy", "Cancelled"),
    revoked: t("Đã thu hồi", "Revoked"),
    draft: t("Bản nháp", "Draft"),
    preview: t("Sắp mở bán", "Coming soon"),
    live: t("Đang bán", "Live"),
  };
  async function api(data) {
    const r = await fetch("/api/commerce", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    if (!r.ok)
      throw Error(
        r.status === 422
          ? t(
              "Lưu hướng dẫn thanh toán trước.",
              "Save payment instructions first.",
            )
          : r.status === 409
            ? t(
                "Dữ liệu đã thay đổi. Hãy làm mới.",
                "Record changed. Refresh first.",
              )
            : t(
                "Kiểm tra phiên đăng nhập, nội dung và SQL V16.",
                "Check login, data and migration V16.",
              ),
      );
    if (data.action === "preview") {
      const link = document.createElement("a");
      link.download = r.headers.get("Content-Disposition").split('\"')[1];
      link.href = URL.createObjectURL(await r.blob());
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      return;
    }
    return r.json();
  }
  async function load() {
    state = await api({ action: "manager", offset });
    root.innerHTML =
      '<div class="card"><div class="apart"><h2>' +
      t("Đơn hàng", "Orders") +
      "</h2>" +
      B("refresh", "↻ " + t("Làm mới", "Refresh")) +
      "</div>" +
      state.orders
        .map(
          (o) =>
            '<div class="entry"><div><b>' +
            (o.payment_ref || "HTQC-" + o.id.slice(0, 8).toUpperCase()) +
            " · " +
            esc(o.title) +
            "</b><p>" +
            esc(o.email) +
            " · " +
            currency(o.amount) +
            " · " +
            stamp(o.created_at) +
            "</p><small>" +
            statuses[o.state] +
            (o.category === "Academy"
              ? " · " + o.completed + t(" bài đã học", " lessons completed")
              : "") +
            (o.sepay_id ? " · SePay #" + esc(o.sepay_id) : "") +
            "</small></div>" +
            (o.receipt_at
              ? B("receipt:" + o.id, t("Xem biên lai", "View receipt"))
              : "") +
            (o.state === "pending"
              ? B(
                  "active:" + o.id,
                  t("Đã nhận tiền · Cấp quyền", "Payment received · Grant"),
                ) + B("cancelled:" + o.id, t("Hủy", "Cancel"))
              : o.state === "active"
                ? B("revoked:" + o.id, t("Thu hồi", "Revoke"))
                : "") +
            "</div>",
        )
        .join("") +
      (!state.orders.length ? empty() : "") +
      (offset ? B("prev", "←") : "") +
      (state.more ? B("next", "→") : "") +
      '</div><div class="card"><h2>' +
      t("Chuyển khoản · VND", "Bank transfer · VND") +
      '</h2><form id="payment"><label>' +
      t(
        "Hướng dẫn hiển thị cho người đăng nhập. Mã đơn được thêm tự động.",
        "Instructions visible to signed-in users. Order reference added automatically.",
      ) +
      '<textarea name="instructions" maxlength="1500">' +
      esc(state.instructions) +
      '</textarea></label><button class="primary">' +
      t("Lưu hướng dẫn", "Save instructions") +
      '</button></form></div><div class="card"><div class="apart"><h2>' +
      t("Tài liệu & khóa học", "Products & courses") +
      "</h2>" +
      B("new", t("＋ Tạo mới", "＋ New")) +
      "</div>" +
      state.items
        .map(
          (p) =>
            '<div class="entry"><div><b>' +
            esc((p.sku ? p.sku + " · " : "") + p.title) +
            "</b><p>" +
            esc(p.category) +
            " · " +
            currency(p.price) +
            " · " +
            statuses[p.visibility] +
            "</p></div>" +
            (p.asset
              ? B("preview:" + p.asset, t("Tải để kiểm tra", "Preview file"))
              : "") +
            B("edit:" + p.id, t("Chỉnh sửa", "Edit")) +
            "</div>",
        )
        .join("") +
      '</div><div id="editor"></div>';
    marketAdmin(root, state, api, load);
    const payForm = root.querySelector("#payment"),
      bank = state.bank || {};
    const matches =
      state.sepay &&
      state.sepay.account === bank.account &&
      state.sepay.bin === bank.bin;
    payForm.insertAdjacentHTML(
      "afterbegin",
      `<p><b>${matches ? "SePay · " + esc(state.sepay.gateway) + " · " + t("Đã cấu hình", "Configured") : t("Xác nhận thủ công", "Manual confirmation")}</b></p>
 <label><input type="checkbox" name="qr" ${state.bank ? "checked" : ""}> ${t("Tạo VietQR cho đơn mới", "Enable VietQR for new orders")}</label>
 <fieldset style="min-width:0;border:1px solid #cde0e6;padding:16px;border-radius:12px"><legend>VietQR</legend>
 ${[
   ["name", t("Ngân hàng", "Bank"), "Techcombank"],
   ["bin", "BIN · 6 " + t("chữ số", "digits"), "970407"],
   ["account", t("Số tài khoản", "Account number"), ""],
   ["holder", t("Chủ tài khoản", "Account holder"), ""],
 ]
   .map(
     ([k, label, h]) =>
       "<label>" +
       label +
       '<input required name="bank_' +
       k +
       '" placeholder="' +
       h +
       '" value="' +
       esc(bank[k] || "") +
       '" ' +
       (k === "bin"
         ? 'pattern="[0-9]{6}"'
         : k === "account"
           ? 'pattern="[0-9]{4,19}"'
           : 'maxlength="' + (k === "name" ? 60 : 100) + '"') +
       "></label>",
   )
   .join("")}
 <small>${t("Kiểm tra BIN, số tài khoản và tên người nhận trước khi mở bán. Đơn cũ giữ thông tin đã lưu.", "Verify the BIN, account and beneficiary before selling. Existing structured orders retain their saved destination.")}</small></fieldset>
 ${state.reviews?.length ? "<details><summary>SePay · " + t("10 giao dịch gần nhất cần đối chiếu", "Latest 10 unmatched transfers") + "</summary>" + state.reviews.map((x) => "<p>#" + esc(x.transaction_id) + " · " + esc(x.ref || "—") + " · " + currency(x.amount) + " · " + stamp(x.seen_at) + "</p>").join("") + "</details>" : ""}`,
    );
    const toggle = payForm.elements.qr;
    toggle.onchange = () => {
      payForm.querySelector("fieldset").disabled = !toggle.checked;
      payForm.elements.instructions.required = toggle.checked;
    };
    toggle.onchange();
  }
  function lesson(l = {}) {
    return (
      '<fieldset class="unit"><legend>' +
      t("Bài học", "Lesson") +
      "</legend>" +
      field(t("Tiêu đề", "Title"), "unit", l.title) +
      field(t("Nội dung", "Content"), "body", l.body, "area") +
      "<label>Video HTTPS (" +
      t("tùy chọn", "optional") +
      ')<input name="video" type="url" value="' +
      esc(l.video) +
      '"></label>' +
      field(t("Câu hỏi", "Question"), "question", l.question) +
      [0, 1, 2]
        .map((i) => field("ABC"[i], "answer" + i, l.options?.[i]))
        .join("") +
      "<label>" +
      t("Đáp án đúng", "Correct choice") +
      select(
        "correct",
        [
          [0, "A"],
          [1, "B"],
          [2, "C"],
        ],
        l.correct || 0,
      ) +
      "</label>" +
      B("remove", t("Xóa bài", "Remove lesson")) +
      "</fieldset>"
    );
  }
  function edit(p = {}) {
    const editor = root.querySelector("#editor");
    editor.innerHTML =
      '<form id="product" class="card" data-id="' +
      esc(p.id) +
      '"><h2>' +
      t("Thông tin sản phẩm", "Product details") +
      "</h2><label>" +
      t("Loại", "Category") +
      select(
        "category",
        ["SOP", "CAPA", "OOS", "Excel", "Academy"].map((x) => [x, x]),
        p.category,
      ) +
      "</label>" +
      field(t("Tên", "Title"), "title", p.title) +
      field(
        t("Mô tả công khai", "Public description"),
        "summary",
        p.summary,
        "area",
      ) +
      field(
        t("Giá VND (0 = miễn phí)", "VND price (0 = free)"),
        "price",
        p.price || 0,
        "number",
      ) +
      "<label>" +
      t("Hiển thị", "Visibility") +
      select(
        "visibility",
        ["draft", "preview", "live"].map((x) => [x, statuses[x]]),
        p.visibility,
      ) +
      '</label><label id="asset">PDF, DOCX, XLSX, PPTX, ZIP · 5 MB ' +
      (p.asset
        ? t("· Để trống để giữ tệp cũ", "· Leave blank to retain file")
        : "") +
      '<input name="upload" type="file" accept=".pdf,.docx,.xlsx,.pptx,.zip"></label><div id="curriculum"><div id="units">' +
      (p.lessons || []).map(lesson).join("") +
      "</div>" +
      B("add", t("＋ Thêm bài", "＋ Add lesson")) +
      "</div><p>" +
      t(
        "Thay đổi chỉ áp dụng cho đơn mới.",
        "Changes apply to new orders only.",
      ) +
      '</p><button class="primary">' +
      t("Lưu sản phẩm", "Save product") +
      "</button></form>";
    const f = editor.querySelector("form");
    if (p.sku) {
      f.elements.category.disabled = true;
      if (!p.price && p.visibility === "draft") f.elements.price.value = "";
    }
    f.elements.price.parentElement.insertAdjacentHTML(
      "afterend",
      "<label>" +
        t(
          "Giá gốc cao hơn giá bán (tùy chọn)",
          "Original price above selling price (optional)",
        ) +
        '<input type="number" name="list_price" max="2000000000" min="1" value="' +
        esc(p.list_price ?? "") +
        '"></label><label>Tên tiếng Việt<input name="title_vi" maxlength="150" value="' +
        esc(p.title_vi || "") +
        '"></label><label>Mô tả tiếng Việt<textarea name="summary_vi" maxlength="1200">' +
        esc(p.summary_vi || "") +
        "</textarea></label>",
    );
    f.elements.price.parentElement.insertAdjacentHTML(
      "afterend",
      "<label>" +
        t(
          "Ảnh xem trước công khai · PNG tối đa 1 MB",
          "Public preview image · PNG up to 1 MB",
        ) +
        '<input type="file" accept="image/png" name="cover"></label>' +
        (p.preview_id
          ? B(
              "preview:" + p.preview_id,
              t("Kiểm tra ảnh", "Check current image"),
            )
          : ""),
    );
    f.elements.price.min = 0;
    f.elements.price.max = 2000000000;
    f.elements.category.onchange = () => {
      const course = f.elements.category.value === "Academy";
      el("asset").hidden = course;
      el("curriculum").hidden = !course;
      if (course && !el("units").children.length)
        el("units").innerHTML = lesson();
      f.querySelectorAll(
        "#curriculum input,#curriculum textarea,#curriculum select",
      ).forEach((x) => (x.disabled = !course));
      f.elements.upload.required = !course && !p.asset;
    };
    f.elements.category.onchange();
    editor.scrollIntoView({ block: "start" });
  }
  root.onclick = async (e) => {
    const b = e.target.closest("[data-sale]");
    if (!b) return;
    const [a, id] = b.dataset.sale.split(":");
    b.disabled = true;
    try {
      if (a === "receipt") {
        const r = await api({ action: a, id }),
          modal = document.createElement("dialog");
        modal.innerHTML =
          '<button type="button">×</button><p>' +
          t(
            "Đối chiếu tài khoản ngân hàng trước khi cấp quyền.",
            "Verify the bank transaction before granting access.",
          ) +
          '</p><img alt="Receipt" style="width:100%">';
        modal.querySelector("img").src = "data:image/jpeg;base64," + r.image;
        modal.querySelector("button").onclick = () => modal.close();
        modal.onclose = () => modal.remove();
        document.body.append(modal);
        modal.showModal();
        return;
      }
      if (a === "preview") return await api({ action: a, id });
      if (a === "new" || a === "edit")
        return edit(state.items.find((p) => p.id === id));
      if (a === "add")
        return el("units").insertAdjacentHTML("beforeend", lesson());
      if (a === "remove") {
        if (confirm(t("Xóa bài này?", "Remove lesson?")))
          b.closest("fieldset").remove();
        return;
      }
      if (a === "next") offset += 50;
      if (a === "prev") offset -= 50;
      if (id) {
        const o = state.orders.find((x) => x.id === id);
        if (
          !confirm(
            statuses[a] +
              " · " +
              o.email +
              " · " +
              currency(o.amount) +
              " · " +
              (o.payment_ref || "HTQC-" + id.slice(0, 8).toUpperCase()) +
              "?",
          )
        )
          return;
        await api({ action: "decision", id, state: a });
      }
      await load();
    } catch (err) {
      show(err.message, true);
    } finally {
      b.disabled = false;
    }
  };
  root.onsubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const f = e.target,
      b = e.submitter;
    b.disabled = true;
    try {
      const d = Object.fromEntries(new FormData(f));
      if (f.id === "payment")
        await api({
          action: "payment",
          instructions: d.instructions,
          bank: d.qr
            ? {
                name: d.bank_name.trim(),
                bin: d.bank_bin,
                account: d.bank_account,
                holder: d.bank_holder.trim(),
              }
            : null,
        });
      else {
        const p = state.items.find((x) => x.id === f.dataset.id);
        d.category = f.elements.category.value;
        const data = {
          action: "save",
          title_vi: d.title_vi,
          summary_vi: d.summary_vi,
          list_price: d.list_price ? Number(d.list_price) : null,
          id: p?.id,
          rev: p?.revision,
          asset: p?.asset,
          category: d.category,
          title: d.title,
          summary: d.summary,
          price: Number(d.price),
          visibility: d.visibility,
        };
        if (d.category === "Academy") {
          data.lessons = Array.from(f.querySelectorAll("fieldset"), (unit) => {
            const val = (k) => unit.querySelector('[name="' + k + '"]').value;
            return {
              title: val("unit"),
              body: val("body"),
              video: val("video"),
              question: val("question"),
              options: [0, 1, 2].map((i) => val("answer" + i)),
              correct: Number(val("correct")),
            };
          });
          if (!data.lessons.length)
            throw Error(t("Thêm bài học trước.", "Add a lesson first."));
        } else if (d.upload.size) {
          if (d.upload.size > 5242880)
            throw Error(t("Tệp vượt quá 5 MB.", "File exceeds 5 MB."));
          data.file = {
            name: d.upload.name,
            data: await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result.split(",")[1]);
              reader.onerror = reject;
              reader.readAsDataURL(d.upload);
            }),
          };
        }
        if (d.cover?.size && d.category !== "Academy") {
          if (d.cover.size > 1048576 || d.cover.type !== "image/png")
            throw Error("PNG · 1 MB");
          data.png = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result.split(",")[1]);
            r.onerror = reject;
            r.readAsDataURL(d.cover);
          });
        }
        if (
          data.visibility === "live" &&
          !confirm(
            t("Công bố với giá ", "Publish at ") + currency(data.price) + "?",
          )
        )
          return;
        await api(data);
      }
      await load();
      show(t("Đã lưu.", "Saved."));
    } catch (err) {
      show(err.message, true);
    } finally {
      b.disabled = false;
    }
  };
  load().catch((e) => show(e.message, true));
}
