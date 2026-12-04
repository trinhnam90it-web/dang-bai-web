// Đóng gói phần mềm thành file zip cài đặt: dist/dang-bai-web-v<phiên bản>.zip
// Chạy: npm run build
import fs from "node:fs";
import path from "node:path";
import AdmZip from "adm-zip";

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const ROOT = "dang-bai-web";
const INCLUDE = [
  "CAI-DAT.bat",
  "Chay-phan-mem.bat",
  "HUONG-DAN-CAI-DAT.md",
  "README.md",
  "CHANGELOG.md",
  ".env.example",
  "package.json",
  "package-lock.json",
  "server.js",
  "src",
  "public",
  "scripts",
];

function addPath(zip, rel) {
  const stat = fs.statSync(rel);
  if (stat.isDirectory()) {
    for (const name of fs.readdirSync(rel)) addPath(zip, path.join(rel, name));
    return;
  }
  let data = fs.readFileSync(rel);
  // File .bat trên Windows cần xuống dòng kiểu CRLF
  if (rel.endsWith(".bat")) {
    data = Buffer.from(data.toString("utf8").replace(/\r?\n/g, "\r\n"), "utf8");
  }
  const zipPath = path.posix.join(ROOT, rel.split(path.sep).join("/"));
  zip.addFile(zipPath, data);
}

const zip = new AdmZip();
for (const item of INCLUDE) {
  if (!fs.existsSync(item)) throw new Error(`Thiếu file ${item}`);
  addPath(zip, item);
}
// Bản hướng dẫn dạng .txt để mở bằng Notepad
zip.addFile(
  `${ROOT}/HUONG-DAN-CAI-DAT.txt`,
  Buffer.from(fs.readFileSync("HUONG-DAN-CAI-DAT.md", "utf8").replace(/\r?\n/g, "\r\n"), "utf8"),
);

fs.mkdirSync("dist", { recursive: true });
const out = path.join("dist", `dang-bai-web-v${pkg.version}.zip`);
zip.writeZip(out);
console.log(`Đã tạo ${out} (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
