const htManifest = [
  {
    sku: "HTQ-01",
    filename: "HTQ-01-Assay.xlsx",
    title: "Assay trend and 95% confidence interval",
    title_vi: "Xu hướng hàm lượng và khoảng tin cậy 95%",
    summary:
      "Compare each assay with both inclusive specifications. Check dispersion before pooling batches.",
    summary_vi:
      "Đối chiếu hàm lượng từng lô với hai giới hạn. Kiểm tra độ phân tán trước khi gộp lô.",
    sample_n: 30,
    collection: "QC",
    price: 0,
  },
  {
    sku: "HTQ-02",
    filename: "HTQ-02-Stability-Assay.xlsx",
    title: "Long-term assay regression",
    title_vi: "Hồi quy hàm lượng theo thời gian",
    summary:
      "Use one lot and storage condition. Months must increase. The slope measures change per month, not shelf life.",
    summary_vi:
      "Dùng một lô và một điều kiện. Tháng tăng dần. Hệ số góc cho biết mức thay đổi mỗi tháng, không xác định hạn dùng.",
    sample_n: 9,
    collection: "QC",
    price: 0,
  },
  {
    sku: "HTQ-03",
    filename: "HTQ-03-Individuals-MR.xlsx",
    title: "Individual results and moving range",
    title_vi: "Biểu đồ cá thể và khoảng trượt",
    summary:
      "Use the first 20 stable observations as baseline. Review both individual and moving-range signals.",
    summary_vi:
      "Dùng 20 điểm ổn định đầu làm nền. Xem cả cảnh báo cá thể và khoảng trượt.",
    sample_n: 30,
    collection: "SPC",
    price: 0,
  },
  {
    sku: "HTQ-04",
    filename: "HTQ-04-OOS-OOT.xlsx",
    title: "Release assay OOS and OOT",
    title_vi: "OOS và OOT khi xuất xưởng",
    summary:
      "The first 20 points set the baseline. Later results beyond three sample SD trigger OOT. Check OOS separately.",
    summary_vi:
      "Dùng 20 điểm đầu làm nền. Các điểm sau vượt 3 SD mẫu được đánh dấu OOT. Xem OOS riêng.",
    sample_n: 28,
    collection: "QC",
    price: 0,
  },
  {
    sku: "HTQ-05",
    filename: "HTQ-05-Packaging-Yield.xlsx",
    title: "Packaging yield and reconciliation",
    title_vi: "Hiệu suất và đối chiếu đóng gói",
    summary:
      "Use the same unit for input and output. Overall yield uses totals. Investigate apparent gains.",
    summary_vi:
      "Dùng cùng đơn vị cho đầu vào và đầu ra. Hiệu suất chung tính từ tổng. Xem xét trường hợp tăng khối lượng.",
    sample_n: 18,
    collection: "Operations",
    price: 0,
  },
  {
    sku: "HTQ-06",
    filename: "HTQ-06-HPLC-ANOVA.xlsx",
    title: "HPLC comparison by one-way ANOVA",
    title_vi: "So sánh HPLC bằng ANOVA một yếu tố",
    summary:
      "Enter three instruments in repeating order A, B, C. Compare independent results under comparable conditions.",
    summary_vi:
      "Nhập luân phiên ba thiết bị A, B, C. So sánh các kết quả độc lập trong điều kiện tương đương.",
    sample_n: 60,
    collection: "Comparison",
    price: 0,
  },
  {
    sku: "HTQ-07",
    filename: "HTQ-07-Analyst-ANOVA.xlsx",
    title: "Analyst comparison by one-way ANOVA",
    title_vi: "So sánh kiểm nghiệm viên bằng ANOVA",
    summary:
      "Repeat analysts A, B, C in order. Review method, sample allocation and equipment before attributing differences.",
    summary_vi:
      "Nhập lần lượt kiểm nghiệm viên A, B, C. Xem phương pháp, phân mẫu và thiết bị trước khi quy nguyên nhân.",
    sample_n: 60,
    collection: "Comparison",
    price: 0,
  },
  {
    sku: "HTQ-08",
    filename: "HTQ-08-Dissolution-Histogram.xlsx",
    title: "Dissolution histogram and lower limit",
    title_vi: "Biểu đồ tần suất độ hòa tan và giới hạn dưới",
    summary:
      "Inspect the distribution and the count below the lower limit. This screen does not implement compendial stage rules.",
    summary_vi:
      "Xem phân bố và số điểm dưới giới hạn. Bảng này không đánh giá các giai đoạn thử theo dược điển.",
    sample_n: 60,
    collection: "QC",
    price: 0,
  },
  {
    sku: "HTQ-09",
    filename: "HTQ-09-Xbar-R.xlsx",
    title: "Fill volume X-bar and R",
    title_vi: "Thể tích chiết rót, biểu đồ X-bar và R",
    summary:
      "Use 12 consecutive subgroups of five. Inspect ranges before interpreting subgroup averages.",
    summary_vi:
      "Dùng 12 nhóm liên tiếp, mỗi nhóm 5 phép đo. Xem khoảng biến thiên trước khi đánh giá trung bình.",
    sample_n: 60,
    collection: "SPC",
    price: 0,
  },
  {
    sku: "HTQ-10",
    filename: "HTQ-10-Xbar-S.xlsx",
    title: "Seal strength X-bar and S",
    title_vi: "Độ bền đường hàn, biểu đồ X-bar và S",
    summary:
      "Use 12 consecutive subgroups of five. Inspect sample SD before interpreting subgroup averages.",
    summary_vi:
      "Dùng 12 nhóm liên tiếp, mỗi nhóm 5 phép đo. Xem SD mẫu trước khi đánh giá trung bình.",
    sample_n: 60,
    collection: "SPC",
    price: 0,
  },
  {
    sku: "HTQ-11",
    filename: "HTQ-11-EWMA.xlsx",
    title: "pH drift with EWMA",
    title_vi: "Theo dõi pH bằng EWMA",
    summary:
      "The first 20 observations set the center and MR estimate. Compare EWMA with its time-dependent limits.",
    summary_vi:
      "Dùng 20 điểm đầu để tính tâm và ước lượng độ lệch chuẩn từ MR. Đối chiếu EWMA với giới hạn theo thời gian.",
    sample_n: 60,
    collection: "SPC",
    price: 0,
  },
  {
    sku: "HTQ-12",
    filename: "HTQ-12-CUSUM.xlsx",
    title: "Torque shift with CUSUM",
    title_vi: "Thay đổi mô-men bằng CUSUM",
    summary:
      "The first 20 points set the baseline. Accumulate standardized deviations in both directions without resetting at alarms.",
    summary_vi:
      "Dùng 20 điểm đầu làm nền. Cộng dồn sai lệch chuẩn hóa hai chiều, không đặt lại khi có cảnh báo.",
    sample_n: 60,
    collection: "SPC",
    price: 0,
  },
  {
    sku: "HTQ-13",
    filename: "HTQ-13-Stability-Moisture.xlsx",
    title: "Moisture trend by month",
    title_vi: "Xu hướng độ ẩm theo tháng",
    summary:
      "Use increasing months for one pack and condition. Examine the fitted moisture slope and upper specification.",
    summary_vi:
      "Nhập tháng tăng dần cho một loại bao bì và điều kiện. Xem xu hướng độ ẩm và giới hạn trên.",
    sample_n: 9,
    collection: "QC",
    price: 0,
  },
  {
    sku: "HTQ-14",
    filename: "HTQ-14-Stability-Impurities.xlsx",
    title: "Impurity trend by month",
    title_vi: "Xu hướng tạp chất theo tháng",
    summary:
      "Track one impurity in one lot. Enter 0.5 for 0.5%. Review increases against the upper limit.",
    summary_vi:
      "Theo dõi một tạp chất của một lô. Nhập 0,5 cho 0,5%. So sánh mức tăng với giới hạn trên.",
    sample_n: 9,
    collection: "QC",
    price: 0,
  },
  {
    sku: "HTQ-15",
    filename: "HTQ-15-Material-Loss.xlsx",
    title: "Blending yield and material loss",
    title_vi: "Hiệu suất và hao hụt khi trộn",
    summary:
      "Use one mass unit throughout. Loss equals input less output. A negative value indicates apparent gain.",
    summary_vi:
      "Dùng cùng đơn vị khối lượng. Hao hụt bằng đầu vào trừ đầu ra. Giá trị âm cho thấy tăng khối lượng biểu kiến.",
    sample_n: 60,
    collection: "Operations",
    price: 0,
  },
  {
    sku: "HTQ-16",
    filename: "HTQ-16-Maintenance-Welch.xlsx",
    title: "Maintenance impact with Welch’s t-test",
    title_vi: "So sánh trước và sau bảo trì bằng kiểm định Welch",
    summary:
      "Rows 1–30 precede maintenance and 31–60 follow it. Use independent observations, not matched pairs.",
    summary_vi:
      "30 điểm đầu trước bảo trì, 30 điểm sau bảo trì. Dùng quan sát độc lập, không dùng dữ liệu ghép cặp.",
    sample_n: 60,
    collection: "Comparison",
    price: 0,
  },
  {
    sku: "HTQ-17",
    filename: "HTQ-17-p-Chart.xlsx",
    title: "Rejected fraction, p chart",
    title_vi: "Tỷ lệ đơn vị bị loại, biểu đồ p",
    summary:
      "Count rejected units once per sample with equal sample size. The p chart displays fractions from 0 to 1.",
    summary_vi:
      "Đếm mỗi đơn vị bị loại một lần, dùng cùng cỡ mẫu. Biểu đồ p thể hiện tỷ phần từ 0 đến 1.",
    sample_n: 60,
    collection: "Operations",
    price: 0,
  },
  {
    sku: "HTQ-18",
    filename: "HTQ-18-np-Chart.xlsx",
    title: "Nonconforming units, np chart",
    title_vi: "Số đơn vị không đạt, biểu đồ np",
    summary:
      "Count nonconforming packs for each equal-sized sample. Compare counts directly with np limits.",
    summary_vi:
      "Đếm số hộp không đạt trong mỗi mẫu cùng kích thước. Đối chiếu số hộp với giới hạn np.",
    sample_n: 60,
    collection: "Operations",
    price: 0,
  },
  {
    sku: "HTQ-19",
    filename: "HTQ-19-c-Chart.xlsx",
    title: "Defect count, c chart",
    title_vi: "Số lỗi, biểu đồ c",
    summary:
      "Count defects per equal inspection area. Multiple defects can occur on one item.",
    summary_vi:
      "Đếm số lỗi trên cùng diện tích kiểm tra. Một sản phẩm có thể có nhiều lỗi.",
    sample_n: 60,
    collection: "Operations",
    price: 0,
  },
  {
    sku: "HTQ-20",
    filename: "HTQ-20-u-Chart.xlsx",
    title: "Defects per unit, u chart",
    title_vi: "Số lỗi trên đơn vị, biểu đồ u",
    summary:
      "Count all defects across the same number of inspected units in each sample. Review defects per unit.",
    summary_vi:
      "Đếm tất cả lỗi trên cùng số đơn vị kiểm tra cho mỗi mẫu. Đánh giá số lỗi trên một đơn vị.",
    sample_n: 60,
    collection: "Operations",
    price: 0,
  },
  {
    sku: "HTQ-21",
    filename: "HTQ-21-Simple-Regression.xlsx",
    title: "Compression force and hardness regression",
    title_vi: "Hồi quy lực nén và độ cứng",
    summary:
      "Enter paired compression force X and hardness Y. Check residuals. Do not extrapolate beyond observed X.",
    summary_vi:
      "Nhập từng cặp lực nén X và độ cứng Y. Xem phần dư. Không ngoại suy ngoài khoảng X đã đo.",
    sample_n: 60,
    collection: "Statistics",
    price: 0,
  },
  {
    sku: "HTQ-22",
    filename: "HTQ-22-Filling-Welch.xlsx",
    title: "Filling change with Welch’s t-test",
    title_vi: "So sánh trước và sau thay đổi chiết rót bằng Welch",
    summary:
      "Compare the first 30 fills with the following 30. A shift alone does not establish the cause.",
    summary_vi:
      "So sánh 30 lần chiết đầu với 30 lần sau. Chênh lệch không tự chứng minh nguyên nhân.",
    sample_n: 60,
    collection: "Comparison",
    price: 0,
  },
  {
    sku: "HTQ-23",
    filename: "HTQ-23-Gage-RR.xlsx",
    title: "Crossed Gage R&R by ANOVA",
    title_vi: "Gage R&R chéo bằng ANOVA",
    summary:
      "Keep the exact design order. Each operator measures parts P1 to P10 twice in two rounds. Use three operators.",
    summary_vi:
      "Giữ đúng thứ tự mẫu. Mỗi người đo P1 đến P10 trong hai lượt. Dùng ba người đo.",
    sample_n: 60,
    collection: "Statistics",
    price: 0,
  },
  {
    sku: "HTQ-24",
    filename: "HTQ-24-Multiple-Regression.xlsx",
    title: "Two-predictor regression",
    title_vi: "Hồi quy hai biến dự báo",
    summary:
      "Use two predictors with independent variation. Examine predictor correlation, residuals and R².",
    summary_vi:
      "Hai biến dự báo cần có biến thiên độc lập. Xem tương quan giữa hai biến, phần dư và R².",
    sample_n: 60,
    collection: "Statistics",
    price: 0,
  },
  {
    sku: "HTQ-25",
    filename: "HTQ-25-Process-Capability.xlsx",
    title: "Process capability, Cp, Cpk, Pp and Ppk",
    title_vi: "Năng lực quá trình, Cp, Cpk, Pp và Ppk",
    summary:
      "Use time-ordered, comparable results. Check stability and approximate normality before interpreting capability.",
    summary_vi:
      "Dùng kết quả tương đồng theo thời gian. Kiểm tra độ ổn định và phân phối gần chuẩn trước khi đánh giá năng lực.",
    sample_n: 30,
    collection: "SPC",
    price: 0,
  },
  {
    sku: "HTQ-26",
    filename: "HTQ-26-Normality.xlsx",
    title: "Jarque–Bera normality screening",
    title_vi: "Đánh giá phân phối chuẩn bằng Jarque–Bera",
    summary:
      "Jarque–Bera uses population moments and an asymptotic p-value. A high p-value does not prove normality.",
    summary_vi:
      "Jarque–Bera dùng mômen tổng thể và giá trị p xấp xỉ. Giá trị p cao không chứng minh phân phối chuẩn.",
    sample_n: 30,
    collection: "Statistics",
    price: 0,
  },
  {
    sku: "HTQ-27",
    filename: "HTQ-27-Pareto.xlsx",
    title: "Defect Pareto and cumulative share",
    title_vi: "Pareto lỗi và tỷ lệ tích lũy",
    summary:
      "Use distinct defect types and whole counts in descending order. Review cumulative shares to prioritize actions.",
    summary_vi:
      "Dùng các loại lỗi riêng biệt, số đếm nguyên giảm dần. Xem tỷ lệ tích lũy để ưu tiên hành động.",
    sample_n: 8,
    collection: "Operations",
    price: 0,
  },
];
const kitHash =
  "513740a040d2476e14547084f81a322c9fe4fee0e7ab2a0fb6a1512b081403ff";
async function openKit(file) {
  if (!file || file.size > 5000000) throw Error("HTQC-Excel-Seller-Kit.zip");
  const bytes = await file.arrayBuffer();
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
  if (digest !== kitHash)
    throw Error(
      t(
        "Chọn đúng tệp gốc HTQC-Excel-Seller-Kit.zip",
        "Choose the original HTQC-Excel-Seller-Kit.zip",
      ),
    );
  const z = await JSZip.loadAsync(bytes, { checkCRC32: true });
  return async (i) => ({
    ...i,
    payload: await z.file("Individual/" + i.filename).async("base64"),
    png: await z.file("Previews/" + i.sku + ".png").async("base64"),
  });
}
function marketAdmin(root, state, api, load) {
  const box = document.createElement("div");
  root.prepend(box);
  const money = (n) => n.toLocaleString("vi-VN") + " ₫",
    stats = state.stats || [],
    sum = (k) => stats.reduce((x, s) => x + s[k], 0);
  const label = (id) => {
    const p = state.items.find((p) => p.id === id);
    return p
      ? esc((p.sku || p.category) + " · " + p.title)
      : t("Tất cả", "All");
  };
  const pending = htManifest.filter(
    (i) => !state.items.some((p) => p.sku === i.sku),
  );
  box.innerHTML = `<div class="card"><h2>HTQC · ${t("Doanh số", "Sales overview")}</h2>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(158px,1fr));gap:10px">${[
   [t("Đã cấp quyền có phí", "Active paid orders"), sum("paid")],
   [
     t("Doanh thu đang hoạt động", "Active order revenue"),
     money(sum("revenue")),
   ],
   [t("Chờ thanh toán", "Pending value"), money(sum("awaiting"))],
   [t("Lượt tải từ V15", "Downloads since V15"), sum("downloads")],
 ]
   .map(
     ([k, v]) =>
       '<div style="padding:16px;background:#ecf6fa;border-radius:12px;color:#0b4354">' +
       k +
       '<br><strong style="font-size:21px">' +
       v +
       "</strong></div>",
   )
   .join("")}</div>
 <details><summary>${t("Chi tiết theo sản phẩm", "Product performance")}</summary><div style="overflow:auto"><table style="width:100%;text-align:left"><thead><tr>${t(
   "Tên|Có phí|Miễn phí|Đang chờ|Doanh thu|Tải",
   "Product|Paid|Free|Pending|Revenue|Downloads",
 )
   .split("|")
   .map((x) => "<th>" + x + "</th>")
   .join("")}</tr></thead><tbody>${stats
   .sort((a, b) => b.paid - a.paid)
   .map(
     (s) =>
       "<tr>" +
       [label(s.id), s.paid, s.free, s.pending, money(s.revenue), s.downloads]
         .map((v) => '<td style="padding:8px">' + v + "</td>")
         .join("") +
       "</tr>",
   )
   .join("")}</tbody></table></div></details></div>
 <div class="card"><h2>Excel · Seller Kit</h2><p>${27 - pending.length} / 27 · ${t("Đã có trong danh mục. Chọn tệp ZIP gốc để nhập bản nháp còn thiếu.", "Already in catalog. Choose the original ZIP to import missing drafts.")}</p>
 ${pending.length ? '<input type="file" accept=".zip" id="kit"><div id="choose"></div>' : ""}<p role="status" id="importStatus"></p></div>
 <div class="card"><details><summary>${t("Mã giảm giá", "Discount codes")} · ${state.promos?.length || 0}</summary>
 <form id="discount"><label>${t("Mã mới", "New code")}<input name="code" required pattern="[A-Za-z0-9_\\-]{3,32}" placeholder="HTQC20"></label>
 <label>%<input name="pct" type="number" required min="1" max="100"></label><label>${t("Đến hết ngày (VN)", "Valid through (Vietnam)")}<input name="expires" type="date" required></label>
 <select name="product"><option value="">${t("Tất cả sản phẩm", "All products")}</option>${state.items.map((p) => '<option value="' + p.id + '">' + label(p.id) + "</option>").join("")}</select>
 <button class="primary">${t("Tạo mã", "Create code")}</button></form>
 ${(state.promos || []).map((x, i) => '<div class="entry"><div><b>' + esc(x.code) + " · " + x.pct + "%</b> · " + x.expires + " · " + label(x.product) + '</div><button class="minor" data-toggle="' + i + '">' + (x.enabled ? t("Tắt", "Disable") : t("Bật", "Enable")) + "</button></div>").join("")}</details></div>`;
  const q = (s) => box.querySelector(s);
  async function promo(d) {
    try {
      await api({ action: "promo", ...d });
      await load();
      box.querySelector("#discount")?.parentElement.setAttribute("open", "");
      root.querySelector("#discount").parentElement.open = true;
    } catch (e) {
      show(e.message, true);
    }
  }
  q("#discount").onsubmit = (e) => {
    e.stopPropagation();
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    promo({ ...d, code: d.code.toUpperCase(), pct: +d.pct });
  };
  box.querySelectorAll("[data-toggle]").forEach(
    (b) =>
      (b.onclick = () => {
        const x = state.promos[b.dataset.toggle];
        promo({ code: x.code, enabled: !x.enabled });
      }),
  );
  if (!pending.length) return;
  const input = q("#kit"),
    status = q("#importStatus"),
    list = q("#choose");
  input.onchange = async () => {
    list.replaceChildren();
    status.textContent = "…";
    input.disabled = true;
    try {
      const read = await openKit(input.files[0]);
      status.textContent = "";
      list.innerHTML =
        '<div style="max-height:230px;overflow:auto">' +
        pending
          .map(
            (i) =>
              '<label style="display:flex;gap:10px"><input style="width:auto" type="checkbox" checked value="' +
              i.sku +
              '">' +
              i.sku +
              " · " +
              esc(t(i.title_vi, i.title)) +
              "</label>",
          )
          .join("") +
        '</div><button type="button" class="primary">' +
        t("Nhập bản nháp đã chọn", "Import selected drafts") +
        "</button>";
      list.querySelector("button").onclick = async () => {
        const items = pending.filter(
          (i) => list.querySelector('input[value="' + i.sku + '"]').checked,
        );
        if (!items.length) return;
        input.disabled = true;
        list.replaceChildren();
        const failed = [];
        let done = 0;
        for (const i of items) {
          status.textContent = i.sku + " · " + ++done + " / " + items.length;
          try {
            const r = await api({ action: "import", item: await read(i) });
            if (!["created", "skipped"].includes(r.status)) failed.push(i.sku);
          } catch {
            failed.push(i.sku);
          }
        }
        const msg = failed.length
          ? t("Thử lại các mã sau ", "Retry these SKUs ") + failed.join(", ")
          : t(
              "Đã nhập bản nháp. Kiểm tra giá trước khi bán.",
              "Drafts imported. Review prices before publishing.",
            );
        status.textContent = msg;
        input.disabled = false;
        try {
          await load();
          show(msg, !!failed.length);
        } catch (e) {
          show(e.message, true);
        }
      };
    } catch (e) {
      status.textContent = e.message;
    } finally {
      input.disabled = false;
    }
  };
}
