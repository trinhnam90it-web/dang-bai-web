// Hệ thống kiểm tra phiên bản và tự cập nhật từ GitHub.
// Phiên bản mới nhất = trường "version" trong package.json trên nhánh chính của kho GitHub.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import AdmZip from "adm-zip";

const APP_DIR = path.resolve(".");
export const RESTART_EXIT_CODE = 42;
const GITHUB_API = process.env.GITHUB_API_URL || "https://api.github.com";

// Những thứ thuộc về người dùng: không bao giờ bị ghi đè khi cập nhật.
const PROTECTED = new Set([".env", "data", "node_modules", "backups", ".git", "dist"]);

async function readPackage(dir = APP_DIR) {
  return JSON.parse(await fs.readFile(path.join(dir, "package.json"), "utf8"));
}

export async function currentVersion() {
  return (await readPackage()).version;
}

async function updateSource() {
  const pkg = await readPackage();
  const repo = process.env.UPDATE_REPO || pkg.updateSource?.repo;
  const branch = process.env.UPDATE_BRANCH || pkg.updateSource?.branch || "main";
  if (!repo) throw new Error("Chưa cấu hình kho GitHub để cập nhật (updateSource trong package.json).");
  return { repo, branch };
}

function githubHeaders(accept) {
  const headers = { Accept: accept, "User-Agent": "dang-bai-web-updater", "X-GitHub-Api-Version": "2022-11-28" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return headers;
}

async function githubFetch(url, accept) {
  let res;
  try {
    res = await fetch(url, { headers: githubHeaders(accept), signal: AbortSignal.timeout(60_000) });
  } catch (err) {
    throw new Error(`Không kết nối được GitHub: ${err.cause?.message || err.message}`);
  }
  if (res.status === 404 || res.status === 401) {
    throw new Error(
      process.env.GITHUB_TOKEN
        ? "GitHub từ chối truy cập: mã GITHUB_TOKEN sai, hết hạn hoặc không có quyền đọc kho."
        : "Không đọc được kho GitHub. Nếu kho đang để Riêng tư (Private), hãy thêm GITHUB_TOKEN vào file .env (xem HUONG-DAN-CAI-DAT.md).",
    );
  }
  if (res.status === 403 || res.status === 429) {
    throw new Error("GitHub tạm giới hạn số lần kiểm tra, vui lòng thử lại sau ít phút.");
  }
  if (!res.ok) throw new Error(`GitHub báo lỗi ${res.status}.`);
  return res;
}

async function fetchRepoFile(repo, branch, file) {
  const url = `${GITHUB_API}/repos/${repo}/contents/${file}?ref=${encodeURIComponent(branch)}`;
  const res = await githubFetch(url, "application/vnd.github.raw+json");
  return res.text();
}

// So sánh phiên bản dạng 1.2.3. Trả về >0 nếu a mới hơn b.
export function compareVersions(a, b) {
  const pa = String(a).split(/[.-]/).map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split(/[.-]/).map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
  }
  return 0;
}

// Lấy phần ghi chú của các phiên bản mới hơn bản hiện tại trong CHANGELOG.md
function changelogSince(changelog, current) {
  const sections = changelog.split(/^## /m).slice(1);
  return sections
    .filter((s) => {
      const v = s.match(/^\[?v?(\d+\.\d+\.\d+)/)?.[1];
      return v && compareVersions(v, current) > 0;
    })
    .map((s) => `## ${s.trim()}`)
    .join("\n\n");
}

export async function checkForUpdate() {
  const { repo, branch } = await updateSource();
  const current = await currentVersion();
  const remotePkg = JSON.parse(await fetchRepoFile(repo, branch, "package.json"));
  const latest = remotePkg.version;
  const hasUpdate = compareVersions(latest, current) > 0;
  let notes = "";
  if (hasUpdate) {
    try {
      notes = changelogSince(await fetchRepoFile(repo, branch, "CHANGELOG.md"), current);
    } catch {
      notes = "";
    }
  }
  return { current, latest, hasUpdate, notes, checkedAt: new Date().toISOString() };
}

async function copyTree(src, dest) {
  for (const entry of await fs.readdir(src, { withFileTypes: true })) {
    if (PROTECTED.has(entry.name)) continue;
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await fs.mkdir(to, { recursive: true });
      await copyTree(from, to);
    } else {
      await fs.copyFile(from, to);
    }
  }
}

function runNpmInstall(cwd) {
  return new Promise((resolve, reject) => {
    const npm = process.platform === "win32" ? "npm.cmd" : "npm";
    const child = spawn(npm, ["install", "--omit=dev", "--no-audit", "--no-fund"], {
      cwd,
      shell: process.platform === "win32",
      stdio: "inherit",
    });
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`Cài thư viện thất bại (npm install mã lỗi ${code}).`)),
    );
  });
}

let updating = false;

/**
 * Tải bản mới nhất từ GitHub, sao lưu bản cũ vào backups/, chép đè mã nguồn
 * (giữ nguyên .env và data/), rồi cài lại thư viện.
 */
export async function applyUpdate() {
  if (updating) throw new Error("Đang cập nhật, vui lòng đợi.");
  updating = true;
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "dang-bai-web-update-"));
  try {
    const { repo, branch } = await updateSource();
    const current = await currentVersion();

    console.log(`[cập nhật] Đang tải bản mới từ ${repo} (${branch})...`);
    const res = await githubFetch(
      `${GITHUB_API}/repos/${repo}/zipball/${encodeURIComponent(branch)}`,
      "application/vnd.github+json",
    );
    const zip = new AdmZip(Buffer.from(await res.arrayBuffer()));
    const extractDir = path.join(tmp, "src");
    zip.extractAllTo(extractDir, true);

    // File zip của GitHub có 1 thư mục gốc dạng owner-repo-sha/
    const roots = await fs.readdir(extractDir, { withFileTypes: true });
    const rootDir = roots.length === 1 && roots[0].isDirectory() ? path.join(extractDir, roots[0].name) : extractDir;
    const newPkg = await readPackage(rootDir).catch(() => null);
    if (!newPkg?.version) throw new Error("Bản tải về không hợp lệ (thiếu package.json).");
    if (compareVersions(newPkg.version, current) <= 0) {
      throw new Error(`Bạn đang dùng bản mới nhất (${current}).`);
    }

    // Sao lưu bản hiện tại để có thể quay lại khi cần
    const backupDir = path.join(APP_DIR, "backups", `v${current}-${Date.now()}`);
    await fs.mkdir(backupDir, { recursive: true });
    await copyTree(APP_DIR, backupDir);
    console.log(`[cập nhật] Đã sao lưu bản ${current} vào ${backupDir}`);

    await copyTree(rootDir, APP_DIR);
    console.log("[cập nhật] Đang cài thư viện...");
    await runNpmInstall(APP_DIR);
    console.log(`[cập nhật] Đã cập nhật ${current} -> ${newPkg.version}`);

    return {
      from: current,
      to: newPkg.version,
      autoRestart: process.env.LAUNCHER === "1",
    };
  } finally {
    updating = false;
    await fs.rm(tmp, { recursive: true, force: true }).catch(() => {});
  }
}
