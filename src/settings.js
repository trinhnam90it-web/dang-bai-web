// Cài đặt người dùng nhập trong giao diện (khóa AI, email báo cáo...).
// Lưu ở data/settings.json: nằm ngoài GitHub, không bị ghi đè khi cập nhật.
import fs from "node:fs";
import path from "node:path";

const FILE = path.resolve("data", "settings.json");

const DEFAULTS = {
  anthropicApiKey: "",
  email: {
    smtpUser: "", // địa chỉ Gmail dùng để gửi
    smtpPass: "", // Mật khẩu ứng dụng của Gmail (16 ký tự)
    to: "", // email nhận báo cáo
  },
};

let cache = load();

function load() {
  try {
    const saved = JSON.parse(fs.readFileSync(FILE, "utf8"));
    return { ...DEFAULTS, ...saved, email: { ...DEFAULTS.email, ...(saved.email || {}) } };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

export function getSettings() {
  return cache;
}

export function saveSettings(changes) {
  const next = structuredClone(cache);
  if (typeof changes.anthropicApiKey === "string" && changes.anthropicApiKey.trim()) {
    next.anthropicApiKey = changes.anthropicApiKey.trim();
  }
  if (changes.clearAnthropicApiKey) next.anthropicApiKey = "";
  if (changes.email) {
    for (const key of ["smtpUser", "to"]) {
      if (typeof changes.email[key] === "string") next.email[key] = changes.email[key].trim();
    }
    // Mật khẩu chỉ đổi khi người dùng nhập mới (ô trống = giữ nguyên)
    if (typeof changes.email.smtpPass === "string" && changes.email.smtpPass.trim()) {
      next.email.smtpPass = changes.email.smtpPass.replace(/\s+/g, "");
    }
  }
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(next, null, 2), "utf8");
  cache = next;
  return publicSettings();
}

const mask = (s) => (s ? `${s.slice(0, 7)}…${s.slice(-4)}` : "");

// Bản gửi ra trình duyệt: không lộ khóa và mật khẩu.
export function publicSettings() {
  return {
    anthropicApiKey: mask(cache.anthropicApiKey),
    anthropicFromEnv: !cache.anthropicApiKey && Boolean(process.env.ANTHROPIC_API_KEY),
    email: {
      smtpUser: cache.email.smtpUser,
      to: cache.email.to,
      hasPassword: Boolean(cache.email.smtpPass),
    },
  };
}
