// Hỏi người dùng vài thông tin và tạo file .env (chạy bởi CAI-DAT.bat hoặc "npm run setup").
import fs from "node:fs";
import readline from "node:readline";
import { stdin as input, stdout as output } from "node:process";

const ENV_FILE = ".env";

function parseEnv(text) {
  const env = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/);
    if (m) env[m[1]] = m[2];
  }
  return env;
}

const existing = fs.existsSync(ENV_FILE) ? parseEnv(fs.readFileSync(ENV_FILE, "utf8")) : {};
const rl = readline.createInterface({ input, output });
// Hàng đợi dòng nhập: hoạt động cả khi gõ tay lẫn khi dữ liệu được dán/đưa vào một lần.
const lines = [];
const waiters = [];
let closed = false;
rl.on("line", (line) => (waiters.length ? waiters.shift()(line) : lines.push(line)));
rl.on("close", () => {
  closed = true;
  while (waiters.length) waiters.shift()("");
});
function question(prompt) {
  output.write(prompt);
  if (lines.length) return Promise.resolve(lines.shift());
  if (closed) return Promise.resolve("");
  return new Promise((resolve) => waiters.push(resolve));
}

console.log("\n=== CÀI ĐẶT THÔNG TIN PHẦN MỀM ĐĂNG BÀI WEB ===\n");
if (existing.APP_PASSWORD) {
  console.log("Đã có file .env. Nhấn Enter để giữ nguyên giá trị cũ.\n");
}

async function ask(label, current, { required = false, minLength = 0 } = {}) {
  while (true) {
    const hint = current ? " [Enter = giữ nguyên]" : required ? "" : " [Enter = bỏ qua]";
    const answer = (await question(`${label}${hint}: `)).trim();
    if (answer && answer.length < minLength) {
      console.log(`  -> Cần ít nhất ${minLength} ký tự.`);
      if (closed) process.exit(1);
      continue;
    }
    if (answer) return answer;
    if (current) return current;
    if (!required) return "";
    console.log("  -> Mục này bắt buộc, vui lòng nhập.");
    if (closed) process.exit(1);
  }
}

const appPassword = await ask(
  "1) Đặt MẬT KHẨU để vào phần mềm (tự nghĩ, ít nhất 6 ký tự)",
  existing.APP_PASSWORD,
  { required: true, minLength: 6 },
);
console.log("\n2) Khóa API Claude để dùng tính năng AI viết bài (lấy tại https://platform.claude.com).");
console.log("   Chưa có thì nhấn Enter để bỏ qua, sau này thêm vào file .env cũng được.");
const anthropicKey = await ask("   ANTHROPIC_API_KEY", existing.ANTHROPIC_API_KEY);
console.log("\n3) Mã GitHub để tự cập nhật (CHỈ cần nếu kho GitHub đang để Riêng tư - Private).");
console.log("   Xem cách lấy trong file HUONG-DAN-CAI-DAT. Không cần thì nhấn Enter.");
const githubToken = await ask("   GITHUB_TOKEN", existing.GITHUB_TOKEN);
rl.close();

const envLines = [
  "# File cấu hình của phần mềm - KHÔNG chia sẻ file này cho người khác.",
  `PORT=${existing.PORT || 3000}`,
  `APP_PASSWORD=${appPassword}`,
  `ANTHROPIC_API_KEY=${anthropicKey}`,
  `GITHUB_TOKEN=${githubToken}`,
  "",
];
fs.writeFileSync(ENV_FILE, envLines.join("\n"), "utf8");
console.log("\nĐã lưu cấu hình vào file .env\n");
