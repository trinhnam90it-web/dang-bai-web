// Lưu danh sách website và lịch sử đăng bài vào thư mục data/ (đã được .gitignore bỏ qua,
// nên mật khẩu ứng dụng WordPress không bao giờ bị đẩy lên GitHub).
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const DATA_DIR = path.resolve("data");
const SITES_FILE = path.join(DATA_DIR, "sites.json");
const HISTORY_FILE = path.join(DATA_DIR, "history.json");
const HISTORY_LIMIT = 500;

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") return fallback;
    throw err;
  }
}

async function writeJson(file, value) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(value, null, 2), "utf8");
  await fs.rename(tmp, file);
}

export async function listSites() {
  return readJson(SITES_FILE, []);
}

export async function getSite(id) {
  const sites = await listSites();
  return sites.find((s) => s.id === id) ?? null;
}

export async function addSite({ name, url, username, appPassword }) {
  const sites = await listSites();
  const site = {
    id: crypto.randomUUID(),
    name,
    url,
    username,
    appPassword,
    createdAt: new Date().toISOString(),
  };
  sites.push(site);
  await writeJson(SITES_FILE, sites);
  return site;
}

export async function updateSite(id, changes) {
  const sites = await listSites();
  const site = sites.find((s) => s.id === id);
  if (!site) return null;
  for (const key of ["name", "url", "username", "appPassword"]) {
    if (changes[key]) site[key] = changes[key];
  }
  await writeJson(SITES_FILE, sites);
  return site;
}

export async function removeSite(id) {
  const sites = await listSites();
  const next = sites.filter((s) => s.id !== id);
  await writeJson(SITES_FILE, next);
  return next.length !== sites.length;
}

export async function listHistory() {
  return readJson(HISTORY_FILE, []);
}

export async function addHistory(entries) {
  const history = await listHistory();
  history.unshift(...entries);
  await writeJson(HISTORY_FILE, history.slice(0, HISTORY_LIMIT));
}

// Không bao giờ gửi mật khẩu ra trình duyệt.
export function publicSite(site) {
  const { appPassword, ...rest } = site;
  return { ...rest, hasPassword: Boolean(appPassword) };
}
