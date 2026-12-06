import "dotenv/config";
import crypto from "node:crypto";
import express from "express";
import * as store from "./src/storage.js";
import { testConnection, createPost, listCategories, normalizeUrl } from "./src/wordpress.js";
import { writeArticle, aiAvailable, describeAiError } from "./src/ai.js";
import { checkForUpdate, applyUpdate, currentVersion, RESTART_EXIT_CODE } from "./src/updater.js";
import { exec, execFile } from "node:child_process";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import { getSettings, saveSettings, publicSettings } from "./src/settings.js";
import { sendEmail } from "./src/notify.js";
import { getAutomation, updateAutomation, runAutomation, startScheduler } from "./src/automation.js";

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "127.0.0.1";
const APP_PASSWORD = process.env.APP_PASSWORD || "";

// ---- Đăng nhập đơn giản bằng mật khẩu (APP_PASSWORD trong .env) ----
function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

app.use((req, res, next) => {
  if (!APP_PASSWORD) return next();
  const header = req.headers.authorization || "";
  const [scheme, encoded] = header.split(" ");
  if (scheme === "Basic" && encoded) {
    const decoded = Buffer.from(encoded, "base64").toString();
    const password = decoded.slice(decoded.indexOf(":") + 1);
    if (safeEqual(password, APP_PASSWORD)) return next();
  }
  res.set("WWW-Authenticate", 'Basic realm="Dang bai web", charset="UTF-8"');
  res.status(401).send("Cần đăng nhập. Tên đăng nhập: bất kỳ, mật khẩu: APP_PASSWORD trong file .env");
});

app.use(express.json({ limit: "5mb" }));
app.use(express.static("public"));

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    console.error(err);
    res.status(400).json({ error: err.message });
  });

// ---- Thông tin chung ----
app.get(
  "/api/status",
  wrap(async (req, res) => {
    res.json({ aiAvailable: aiAvailable(), version: await currentVersion() });
  }),
);

// ---- Phiên bản & cập nhật ----
app.get(
  "/api/update/check",
  wrap(async (req, res) => {
    res.json(await checkForUpdate());
  }),
);

app.post(
  "/api/update/apply",
  wrap(async (req, res) => {
    const result = await applyUpdate();
    res.json(result);
    if (result.autoRestart) {
      // Trình khởi động (Chay-phan-mem.bat) thấy mã thoát này sẽ tự chạy lại phần mềm.
      setTimeout(() => process.exit(RESTART_EXIT_CODE), 500);
    }
  }),
);

// ---- Quản lý website ----
app.get(
  "/api/sites",
  wrap(async (req, res) => {
    res.json((await store.listSites()).map(store.publicSite));
  }),
);

app.post(
  "/api/sites",
  wrap(async (req, res) => {
    const { name, url, username, appPassword } = req.body ?? {};
    if (!url || !username || !appPassword) {
      throw new Error("Cần nhập đủ địa chỉ web, tên đăng nhập và mật khẩu ứng dụng.");
    }
    const candidate = { name: name?.trim() || normalizeUrl(url).replace(/^https?:\/\//, ""), url: normalizeUrl(url), username: username.trim(), appPassword };
    const info = await testConnection(candidate); // kiểm tra trước khi lưu
    if (!info.canPublish) {
      throw new Error(`Tài khoản "${info.user}" không có quyền đăng bài trên web này.`);
    }
    const site = await store.addSite(candidate);
    res.json({ site: store.publicSite(site), info });
  }),
);

app.post(
  "/api/sites/:id/test",
  wrap(async (req, res) => {
    const site = await store.getSite(req.params.id);
    if (!site) throw new Error("Không tìm thấy website.");
    res.json(await testConnection(site));
  }),
);

app.get(
  "/api/sites/:id/categories",
  wrap(async (req, res) => {
    const site = await store.getSite(req.params.id);
    if (!site) throw new Error("Không tìm thấy website.");
    res.json(await listCategories(site));
  }),
);

app.delete(
  "/api/sites/:id",
  wrap(async (req, res) => {
    res.json({ ok: await store.removeSite(req.params.id) });
  }),
);

// ---- AI viết bài ----
app.post("/api/ai/write", async (req, res) => {
  if (!aiAvailable()) {
    return res.status(400).json({ error: "Chưa có khóa AI. Vào tab Cài đặt để nhập khóa AI." });
  }
  const { topic, keywords, length, tone, notes } = req.body ?? {};
  if (!topic?.trim()) return res.status(400).json({ error: "Hãy nhập chủ đề bài viết." });
  try {
    res.json(await writeArticle({ topic: topic.trim(), keywords, length, tone, notes }));
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: describeAiError(err) });
  }
});

// ---- Đăng bài lên nhiều web cùng lúc ----
app.post(
  "/api/publish",
  wrap(async (req, res) => {
    const { siteIds, title, content, excerpt, status = "publish", date, tags, categories } = req.body ?? {};
    if (!Array.isArray(siteIds) || siteIds.length === 0) throw new Error("Hãy chọn ít nhất 1 website.");
    if (!title?.trim() || !content?.trim()) throw new Error("Bài viết cần có tiêu đề và nội dung.");
    if (!["publish", "draft", "future"].includes(status)) throw new Error("Trạng thái không hợp lệ.");
    if (status === "future" && !date) throw new Error("Hãy chọn ngày giờ hẹn đăng.");

    const post = {
      title: title.trim(),
      content,
      excerpt,
      status,
      date: status === "future" ? `${date}:00`.slice(0, 19) : undefined,
      tags: (tags || []).map((t) => t.trim()).filter(Boolean),
      categories: (categories || []).map((c) => c.trim()).filter(Boolean),
    };

    const sites = await store.listSites();
    const results = await Promise.all(
      siteIds.map(async (id) => {
        const site = sites.find((s) => s.id === id);
        if (!site) return { siteId: id, siteName: "?", ok: false, error: "Không tìm thấy website." };
        try {
          const created = await createPost(site, post);
          return { siteId: id, siteName: site.name, ok: true, ...created };
        } catch (err) {
          return { siteId: id, siteName: site.name, ok: false, error: err.message };
        }
      }),
    );

    const now = new Date().toISOString();
    await store.addHistory(
      results.map((r) => ({
        time: now,
        title: post.title,
        status: post.status,
        date: post.date,
        siteName: r.siteName,
        ok: r.ok,
        link: r.link,
        error: r.error,
      })),
    );
    res.json({ results });
  }),
);

// ---- Cài đặt ----
app.get("/api/settings", (req, res) => {
  res.json({ ...publicSettings(), autostart: autostartEnabled(), isWindows: process.platform === "win32" });
});

app.post(
  "/api/settings",
  wrap(async (req, res) => {
    res.json(saveSettings(req.body ?? {}));
  }),
);

app.post(
  "/api/settings/test-email",
  wrap(async (req, res) => {
    await sendEmail(
      "✅ Thử email từ phần mềm Đăng bài web",
      "<p>Email báo cáo đã được cài đặt đúng. Từ nay phần mềm sẽ gửi báo cáo về địa chỉ này mỗi khi đăng bài tự động.</p>",
    );
    res.json({ ok: true });
  }),
);

// ---- Tự khởi động cùng Windows ----
const STARTUP_LINK = path.join(
  process.env.APPDATA || os.homedir(),
  "Microsoft",
  "Windows",
  "Start Menu",
  "Programs",
  "Startup",
  "Dang bai web.lnk",
);

function autostartEnabled() {
  return process.platform === "win32" && fs.existsSync(STARTUP_LINK);
}

app.post(
  "/api/autostart",
  wrap(async (req, res) => {
    if (process.platform !== "win32") throw new Error("Chỉ hỗ trợ trên Windows.");
    if (req.body?.enable) {
      const bat = path.resolve("Chay-phan-mem.bat");
      // WindowStyle 7 = thu nhỏ; tham số "an" = không tự mở trình duyệt khi bật máy
      const ps = `$s=(New-Object -ComObject WScript.Shell).CreateShortcut($env:LNK); $s.TargetPath=$env:BAT; $s.Arguments='an'; $s.WorkingDirectory=$env:DIR; $s.WindowStyle=7; $s.IconLocation=$env:SystemRoot+'\\System32\\shell32.dll,13'; $s.Save()`;
      await new Promise((resolve, reject) =>
        execFile(
          "powershell",
          ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps],
          { env: { ...process.env, LNK: STARTUP_LINK, BAT: bat, DIR: path.resolve(".") } },
          (err) => (err ? reject(new Error("Không tạo được lối tắt khởi động: " + err.message)) : resolve()),
        ),
      );
    } else if (fs.existsSync(STARTUP_LINK)) {
      fs.unlinkSync(STARTUP_LINK);
    }
    res.json({ autostart: autostartEnabled() });
  }),
);

// ---- Đăng bài tự động ----
app.get("/api/automation", (req, res) => {
  res.json(getAutomation());
});

app.post(
  "/api/automation",
  wrap(async (req, res) => {
    res.json(updateAutomation(req.body ?? {}));
  }),
);

app.post(
  "/api/automation/run",
  wrap(async (req, res) => {
    res.json(await runAutomation());
  }),
);

app.get(
  "/api/history",
  wrap(async (req, res) => {
    res.json(await store.listHistory());
  }),
);

app.listen(PORT, HOST, async () => {
  const url = `http://${HOST === "0.0.0.0" || HOST === "127.0.0.1" ? "localhost" : HOST}:${PORT}`;
  console.log(`Đăng bài web phiên bản ${await currentVersion()}`);
  console.log(`Phần mềm đang chạy tại: ${url}  (đóng cửa sổ này để tắt phần mềm)`);
  if (process.env.OPEN_BROWSER === "1") {
    const cmd = process.platform === "win32" ? `start "" "${url}"` : process.platform === "darwin" ? `open "${url}"` : `xdg-open "${url}"`;
    exec(cmd, () => {});
  }
  if (!APP_PASSWORD) console.warn("CẢNH BÁO: chưa đặt APP_PASSWORD trong .env - ai truy cập được máy này đều dùng được phần mềm.");
  if (!aiAvailable()) console.warn("Chưa có khóa AI - tính năng AI viết bài đang tắt (nhập ở tab Cài đặt).");
  startScheduler();
});
