// Đăng bài tự động theo lịch: mỗi ngày vào giờ đã chọn, AI viết 1 bài cho mỗi web đã chọn
// (ưu tiên từ khóa trong danh sách, hết thì tự chọn chủ đề), đăng lên web rồi gửi email báo cáo.
// Chỉ chạy khi phần mềm đang mở (máy tính bật). Nếu lỡ giờ thì chạy bù ngay khi mở phần mềm trong ngày.
import fs from "node:fs";
import path from "node:path";
import * as store from "./storage.js";
import { createPost, recentPostTitles } from "./wordpress.js";
import { writeArticle, pickTopic, aiAvailable, describeAiError } from "./ai.js";
import { sendEmail, buildReportEmail, emailConfigured } from "./notify.js";

const FILE = path.resolve("data", "automation.json");

const DEFAULTS = {
  enabled: false,
  time: "08:00", // giờ đăng mỗi ngày (giờ máy tính)
  siteIds: [],
  keywords: [], // hàng đợi từ khóa, dùng lần lượt từ trên xuống
  usedKeywords: [],
  autoTopic: true, // hết từ khóa thì AI tự chọn chủ đề
  businessInfo: "", // thông tin doanh nghiệp AI phải bám theo
  notes: "", // yêu cầu thêm về cách viết
  length: "vua",
  tone: "thân thiện, dễ hiểu",
  status: "publish",
  lastRunDate: "",
  lastRun: null, // { time, results }
};

let config = load();
let running = false;

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(FILE, "utf8")) };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(config, null, 2), "utf8");
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const nowHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export function getAutomation() {
  return { ...config, running, nextRun: nextRunText() };
}

function nextRunText() {
  if (!config.enabled) return "Đang tắt";
  const doneToday = config.lastRunDate === today();
  return doneToday || nowHHMM() >= config.time ? `${doneToday ? "Ngày mai" : "Ngay bây giờ"} lúc ${config.time}` : `Hôm nay lúc ${config.time}`;
}

export function updateAutomation(changes) {
  const next = { ...config };
  if (typeof changes.enabled === "boolean") next.enabled = changes.enabled;
  if (typeof changes.time === "string" && /^\d{2}:\d{2}$/.test(changes.time)) next.time = changes.time;
  if (Array.isArray(changes.siteIds)) next.siteIds = changes.siteIds.map(String);
  if (Array.isArray(changes.keywords)) {
    next.keywords = changes.keywords.map((k) => String(k).trim()).filter(Boolean);
  }
  if (typeof changes.autoTopic === "boolean") next.autoTopic = changes.autoTopic;
  for (const key of ["businessInfo", "notes", "tone"]) {
    if (typeof changes[key] === "string") next[key] = changes[key].trim();
  }
  if (["ngan", "vua", "dai"].includes(changes.length)) next.length = changes.length;
  if (["publish", "draft"].includes(changes.status)) next.status = changes.status;

  if (next.enabled) {
    if (!next.siteIds.length) throw new Error("Hãy chọn ít nhất 1 website để đăng tự động.");
    if (!aiAvailable()) throw new Error("Chưa có khóa AI. Vào tab Cài đặt để nhập khóa AI trước khi bật tự động.");
    if (!next.keywords.length && !next.autoTopic) {
      throw new Error("Hãy nhập từ khóa, hoặc tích \"AI tự chọn chủ đề\".");
    }
  }
  config = next;
  save();
  return getAutomation();
}

async function postForSite(site) {
  // Tiêu đề bài đã có để AI không viết trùng
  let existingTitles = [];
  try {
    existingTitles = await recentPostTitles(site);
  } catch {
    existingTitles = [];
  }

  let keyword = config.keywords[0];
  let topic = keyword;
  let fromQueue = Boolean(keyword);
  if (!keyword) {
    if (!config.autoTopic) throw new Error("Đã dùng hết từ khóa. Hãy thêm từ khóa mới trong tab Tự động.");
    const picked = await pickTopic({
      siteName: site.name,
      siteDescription: site.url,
      businessInfo: config.businessInfo,
      existingTitles,
      usedKeywords: config.usedKeywords,
    });
    topic = picked.topic;
    keyword = picked.keyword;
  } else {
    // Lấy khỏi hàng đợi ngay để web sau không dùng trùng; lỗi thì trả lại.
    config.keywords.shift();
    save();
  }

  try {
    const article = await writeArticle({
      topic,
      keywords: keyword,
      length: config.length,
      tone: config.tone,
      notes: config.notes,
      businessInfo: config.businessInfo,
      avoidTitles: existingTitles,
    });
    const created = await createPost(site, { ...article, status: config.status });
    config.usedKeywords.push(keyword);
    config.usedKeywords = config.usedKeywords.slice(-200);
    save();
    return { ...created, title: article.title, keyword };
  } catch (err) {
    if (fromQueue) {
      config.keywords.unshift(keyword);
      save();
    }
    throw err;
  }
}

/** Chạy một lượt đăng bài cho tất cả web đã chọn. */
export async function runAutomation({ scheduled = false } = {}) {
  if (running) throw new Error("Đang đăng bài, vui lòng đợi.");
  if (!aiAvailable()) throw new Error("Chưa có khóa AI. Vào tab Cài đặt để nhập khóa AI.");
  running = true;
  if (scheduled) {
    config.lastRunDate = today(); // đánh dấu trước để không chạy lặp nếu có lỗi
    save();
  }
  try {
    const sites = await store.listSites();
    const results = [];
    for (const id of config.siteIds) {
      const site = sites.find((s) => s.id === id);
      if (!site) continue;
      console.log(`[tự động] Đang viết và đăng bài cho ${site.name}...`);
      try {
        const r = await postForSite(site);
        results.push({ siteName: site.name, ok: true, ...r });
        console.log(`[tự động] Đã đăng: ${r.title} -> ${r.link}`);
      } catch (err) {
        const error = describeAiError(err);
        results.push({ siteName: site.name, ok: false, error });
        console.error(`[tự động] Lỗi ở ${site.name}: ${error}`);
      }
    }
    if (!results.length) results.push({ siteName: "-", ok: false, error: "Không có website nào được chọn." });

    const time = new Date().toISOString();
    await store.addHistory(
      results.map((r) => ({
        time,
        title: r.title || "(tự động)",
        status: config.status,
        siteName: r.siteName,
        ok: r.ok,
        link: r.link,
        error: r.error,
        auto: true,
      })),
    );

    let emailError = null;
    if (emailConfigured()) {
      const { subject, html } = buildReportEmail(results);
      try {
        await sendEmail(subject, html);
      } catch (err) {
        emailError = err.message;
        console.error(`[tự động] ${err.message}`);
      }
    }
    config.lastRun = { time, results, emailError, scheduled };
    save();
    return config.lastRun;
  } finally {
    running = false;
  }
}

/** Kiểm tra mỗi 30 giây xem đã tới giờ đăng chưa. */
export function startScheduler() {
  const tick = () => {
    if (!config.enabled || running) return;
    if (config.lastRunDate === today()) return;
    if (nowHHMM() < config.time) return;
    runAutomation({ scheduled: true }).catch((err) => console.error(`[tự động] ${err.message}`));
  };
  setInterval(tick, 30_000);
  setTimeout(tick, 5_000);
}
