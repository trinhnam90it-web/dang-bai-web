const $ = (sel) => document.querySelector(sel);

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

async function api(path, options = {}) {
  let res;
  try {
    res = await fetch(path, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error(
      "Mất kết nối với phần mềm: cửa sổ đen đã bị đóng hoặc phần mềm đã dừng. Hãy mở lại bằng biểu tượng \"Dang bai web\" trên Desktop rồi tải lại trang.",
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Lỗi ${res.status}`);
  return data;
}

function setMsg(el, text, ok) {
  el.textContent = text;
  el.className = `msg ${ok ? "ok" : "err"}`;
}

const splitList = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);

// ---------------- Tabs ----------------
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${btn.dataset.tab}`));
    if (btn.dataset.tab === "history") loadHistory();
  });
});

function openTab(name) {
  document.querySelector(`.tab[data-tab="${name}"]`).click();
}

// ---------------- Trình soạn thảo ----------------
const editor = $("#editor");
const htmlEditor = $("#html-editor");
let htmlMode = false;

function getContent() {
  return htmlMode ? htmlEditor.value : editor.innerHTML;
}
function setContent(html) {
  editor.innerHTML = html;
  htmlEditor.value = html;
}

document.querySelectorAll(".toolbar [data-cmd]").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (htmlMode) return;
    const cmd = btn.dataset.cmd;
    let val = btn.dataset.val ?? null;
    if (cmd === "createLink") val = prompt("Nhập đường link:", "https://");
    if (cmd === "insertImage") val = prompt("Nhập link ảnh (https://...):", "https://");
    if ((cmd === "createLink" || cmd === "insertImage") && !val) return;
    editor.focus();
    document.execCommand(cmd, false, val);
    saveDraft();
  });
});

$("#toggle-html").addEventListener("click", () => {
  if (htmlMode) {
    editor.innerHTML = htmlEditor.value;
  } else {
    htmlEditor.value = editor.innerHTML;
  }
  htmlMode = !htmlMode;
  editor.classList.toggle("hidden", htmlMode);
  htmlEditor.classList.toggle("hidden", !htmlMode);
});

// Tự lưu bản nháp trong trình duyệt để không mất bài khi lỡ đóng tab.
const DRAFT_KEY = "dang-bai-web:draft";
function saveDraft() {
  localStorage.setItem(
    DRAFT_KEY,
    JSON.stringify({
      title: $("#title").value,
      content: getContent(),
      excerpt: $("#excerpt").value,
      tags: $("#tags").value,
      categories: $("#categories").value,
    }),
  );
}
function loadDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
    if (!d) return;
    $("#title").value = d.title || "";
    setContent(d.content || "");
    $("#excerpt").value = d.excerpt || "";
    $("#tags").value = d.tags || "";
    $("#categories").value = d.categories || "";
  } catch {}
}
["#title", "#excerpt", "#tags", "#categories"].forEach((s) => $(s).addEventListener("input", saveDraft));
editor.addEventListener("input", saveDraft);
htmlEditor.addEventListener("input", saveDraft);

// ---------------- AI viết bài ----------------
$("#ai-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = new FormData(e.target);
  const btn = $("#ai-btn");
  const msg = $("#ai-msg");
  if (getContent().trim() && !confirm("Bài AI viết sẽ thay thế nội dung đang soạn. Tiếp tục?")) return;
  btn.disabled = true;
  setMsg(msg, "AI đang viết bài, có thể mất 1-2 phút...", true);
  try {
    const article = await api("/api/ai/write", { method: "POST", body: Object.fromEntries(form) });
    $("#title").value = article.title;
    setContent(article.content);
    $("#excerpt").value = article.excerpt || "";
    $("#tags").value = (article.tags || []).join(", ");
    saveDraft();
    setMsg(msg, "Xong! Hãy đọc lại và chỉnh sửa trước khi đăng.", true);
  } catch (err) {
    setMsg(msg, err.message, false);
  } finally {
    btn.disabled = false;
  }
});

// ---------------- Website ----------------
let sites = [];

async function loadSites() {
  sites = await api("/api/sites");
  renderSiteChecks();
  renderSitesTable();
}

function renderSiteChecks() {
  const box = $("#site-checks");
  $("#no-sites").classList.toggle("hidden", sites.length > 0);
  if (!sites.length) {
    box.innerHTML = "";
    return;
  }
  box.innerHTML =
    `<label class="select-all"><input type="checkbox" id="check-all" checked /> Chọn tất cả</label>` +
    sites
      .map((s) => `<label><input type="checkbox" class="site-check" value="${esc(s.id)}" checked /> ${esc(s.name)}</label>`)
      .join("");
  $("#check-all").addEventListener("change", (e) => {
    document.querySelectorAll(".site-check").forEach((c) => (c.checked = e.target.checked));
  });
}

function renderSitesTable() {
  const tbody = $("#sites-table tbody");
  if (!sites.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="hint">Chưa có website nào.</td></tr>`;
    return;
  }
  tbody.innerHTML = sites
    .map(
      (s) => `<tr>
        <td>${esc(s.name)}</td>
        <td><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a></td>
        <td>${esc(s.username)}</td>
        <td style="white-space:nowrap">
          <button class="small" data-test="${esc(s.id)}">Kiểm tra</button>
          <button class="small danger" data-del="${esc(s.id)}">Xóa</button>
          <div class="hint" id="test-${esc(s.id)}"></div>
        </td>
      </tr>`,
    )
    .join("");
}

$("#sites-table").addEventListener("click", async (e) => {
  const testId = e.target.dataset.test;
  const delId = e.target.dataset.del;
  if (testId) {
    const out = document.getElementById(`test-${testId}`);
    out.textContent = "Đang kiểm tra...";
    try {
      const info = await api(`/api/sites/${testId}/test`, { method: "POST" });
      out.innerHTML = `<span class="ok">Kết nối tốt (${esc(info.user)})${info.canPublish ? "" : " – nhưng không có quyền đăng bài"}</span>`;
    } catch (err) {
      out.innerHTML = `<span class="err">${esc(err.message)}</span>`;
    }
  }
  if (delId) {
    const site = sites.find((s) => s.id === delId);
    if (!confirm(`Xóa website "${site?.name}" khỏi phần mềm?`)) return;
    await api(`/api/sites/${delId}`, { method: "DELETE" });
    await loadSites();
  }
});

$("#pw-toggle").addEventListener("click", () => {
  const input = $("#app-password");
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  $("#pw-toggle").textContent = show ? "🙈 Ẩn" : "👁 Hiện";
});

// Mật khẩu ứng dụng WordPress luôn là 24 chữ/số, chia 6 nhóm 4 ký tự.
const APP_PASSWORD_RE = /^[A-Za-z0-9]{4}( ?[A-Za-z0-9]{4}){5}$/;

$("#site-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("#site-msg");
  const pw = $("#app-password").value.trim();
  if (!APP_PASSWORD_RE.test(pw)) {
    setMsg(
      msg,
      "Đây có vẻ là mật khẩu đăng nhập thường, không phải Mật khẩu ứng dụng. Bấm \"Lấy Mật khẩu ứng dụng ở đâu?\" bên dưới để tạo (dạng: abcd EFGH 1234 ijkl MNOP 5678).",
      false,
    );
    return;
  }
  const btn = e.target.querySelector("button");
  btn.disabled = true;
  setMsg(msg, "Đang kiểm tra kết nối...", true);
  try {
    const { info } = await api("/api/sites", { method: "POST", body: Object.fromEntries(new FormData(e.target)) });
    setMsg(msg, `Đã lưu! Kết nối thành công với tài khoản "${info.user}".`, true);
    e.target.reset();
    await loadSites();
  } catch (err) {
    setMsg(msg, err.message, false);
  } finally {
    btn.disabled = false;
  }
});

// ---------------- Đăng bài ----------------
$("#status").addEventListener("change", (e) => {
  $("#date-wrap").classList.toggle("hidden", e.target.value !== "future");
});

$("#publish-btn").addEventListener("click", async () => {
  const out = $("#publish-results");
  const siteIds = [...document.querySelectorAll(".site-check:checked")].map((c) => c.value);
  const body = {
    siteIds,
    title: $("#title").value,
    content: getContent(),
    excerpt: $("#excerpt").value,
    tags: splitList($("#tags").value),
    categories: splitList($("#categories").value),
    status: $("#status").value,
    date: $("#date").value,
  };
  if (!siteIds.length) return (out.innerHTML = `<div class="err">Hãy chọn ít nhất 1 website.</div>`);
  if (!body.title.trim() || !body.content.trim()) return (out.innerHTML = `<div class="err">Bài viết cần có tiêu đề và nội dung.</div>`);
  const action = { publish: "ĐĂNG NGAY", future: "HẸN GIỜ ĐĂNG", draft: "LƯU NHÁP" }[body.status];
  if (!confirm(`${action} bài "${body.title}" lên ${siteIds.length} website?`)) return;

  const btn = $("#publish-btn");
  btn.disabled = true;
  out.innerHTML = `<div>Đang đăng bài...</div>`;
  try {
    const { results } = await api("/api/publish", { method: "POST", body });
    out.innerHTML = results
      .map((r) =>
        r.ok
          ? `<div class="ok">✔ ${esc(r.siteName)}: thành công – <a href="${esc(r.link)}" target="_blank" rel="noopener">xem bài</a></div>`
          : `<div class="err">✘ ${esc(r.siteName)}: ${esc(r.error)}</div>`,
      )
      .join("");
    if (results.every((r) => r.ok) && confirm("Đăng thành công tất cả! Xóa nội dung để soạn bài mới?")) {
      $("#title").value = $("#excerpt").value = $("#tags").value = $("#categories").value = "";
      setContent("");
      localStorage.removeItem(DRAFT_KEY);
    }
  } catch (err) {
    out.innerHTML = `<div class="err">${esc(err.message)}</div>`;
  } finally {
    btn.disabled = false;
  }
});

// ---------------- Lịch sử ----------------
async function loadHistory() {
  const rows = await api("/api/history");
  const tbody = $("#history-table tbody");
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="hint">Chưa đăng bài nào.</td></tr>`;
    return;
  }
  const statusText = { publish: "Đã đăng", future: "Hẹn giờ", draft: "Nháp" };
  tbody.innerHTML = rows
    .map(
      (r) => `<tr>
        <td>${esc(new Date(r.time).toLocaleString("vi-VN"))}</td>
        <td>${esc(r.title)}</td>
        <td>${esc(r.siteName)}</td>
        <td>${
          r.ok
            ? `<span class="ok">${statusText[r.status] || r.status}${r.status === "future" && r.date ? ` (${esc(r.date.replace("T", " "))})` : ""}</span>${r.link ? ` – <a href="${esc(r.link)}" target="_blank" rel="noopener">xem</a>` : ""}`
            : `<span class="err">Lỗi: ${esc(r.error)}</span>`
        }</td>
      </tr>`,
    )
    .join("");
}

// ---------------- Cập nhật ----------------
async function checkUpdate({ silent = false } = {}) {
  const msg = $("#update-msg");
  if (!silent) setMsg(msg, "Đang kiểm tra...", true);
  try {
    const info = await api("/api/update/check");
    $("#current-version").textContent = info.current;
    $("#latest-version").textContent = info.latest;
    $("#update-btn").classList.toggle("hidden", !info.hasUpdate);
    $("#update-dot").classList.toggle("hidden", !info.hasUpdate);
    $("#update-banner").classList.toggle("hidden", !info.hasUpdate);
    $("#banner-version").textContent = info.latest;
    $("#update-notes").textContent = info.notes || "";
    $("#update-notes").classList.toggle("hidden", !(info.hasUpdate && info.notes));
    if (!silent) setMsg(msg, info.hasUpdate ? `Có bản mới ${info.latest}!` : "Bạn đang dùng bản mới nhất.", true);
  } catch (err) {
    if (!silent) setMsg(msg, err.message, false);
  }
}

$("#check-btn").addEventListener("click", () => checkUpdate());
$("#banner-open").addEventListener("click", () => openTab("update"));

$("#update-btn").addEventListener("click", async () => {
  if (!confirm("Cập nhật lên phiên bản mới? Phần mềm sẽ tự khởi động lại.")) return;
  const msg = $("#update-msg");
  const btn = $("#update-btn");
  btn.disabled = true;
  setMsg(msg, "Đang tải và cài bản mới, vui lòng không tắt phần mềm (1-3 phút)...", true);
  try {
    const result = await api("/api/update/apply", { method: "POST" });
    if (result.autoRestart) {
      setMsg(msg, `Đã cập nhật lên ${result.to}. Đang khởi động lại...`, true);
      waitForRestart();
    } else {
      setMsg(msg, `Đã cập nhật lên ${result.to}. Hãy tắt cửa sổ phần mềm và mở lại để dùng bản mới.`, true);
    }
  } catch (err) {
    setMsg(msg, err.message, false);
    btn.disabled = false;
  }
});

function waitForRestart() {
  let tries = 0;
  const timer = setInterval(async () => {
    tries++;
    try {
      await api("/api/status");
      clearInterval(timer);
      location.reload();
    } catch {
      if (tries > 60) {
        clearInterval(timer);
        setMsg($("#update-msg"), "Phần mềm chưa tự mở lại. Hãy mở lại bằng biểu tượng trên màn hình.", false);
      }
    }
  }, 2000);
}

// ---------------- Khởi động ----------------
(async () => {
  loadDraft();
  try {
    const status = await api("/api/status");
    $("#version-badge").textContent = `Phiên bản ${status.version}`;
    $("#current-version").textContent = status.version;
    checkUpdate({ silent: true });
    if (!status.aiAvailable) {
      $("#ai-off").classList.remove("hidden");
      $("#ai-btn").disabled = true;
    }
    await loadSites();
  } catch (err) {
    alert(`Không tải được dữ liệu: ${err.message}`);
  }
})();
