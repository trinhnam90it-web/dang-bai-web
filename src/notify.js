// Gửi email báo cáo qua Gmail (dùng Mật khẩu ứng dụng của Google).
import nodemailer from "nodemailer";
import { getSettings } from "./settings.js";

export function emailConfigured() {
  const { smtpUser, smtpPass, to } = getSettings().email;
  return Boolean(smtpUser && smtpPass && to);
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

export async function sendEmail(subject, html) {
  const { smtpUser, smtpPass, to } = getSettings().email;
  if (!smtpUser || !smtpPass || !to) {
    throw new Error("Chưa cài đặt email (tab Cài đặt).");
  }
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: smtpUser, pass: smtpPass },
  });
  try {
    await transporter.sendMail({ from: `"Đăng bài web" <${smtpUser}>`, to, subject, html });
  } catch (err) {
    if (err.code === "EAUTH") {
      throw new Error(
        "Gmail từ chối đăng nhập. Cần dùng Mật khẩu ứng dụng của Google (16 ký tự), không phải mật khẩu Gmail thường.",
      );
    }
    throw new Error(`Không gửi được email: ${err.message}`);
  }
}

// Email báo kết quả một lần đăng bài tự động.
export function buildReportEmail(results) {
  const ok = results.filter((r) => r.ok);
  const failed = results.filter((r) => !r.ok);
  const subject =
    failed.length === 0
      ? `✅ Đã đăng ${ok.length} bài mới`
      : ok.length === 0
        ? `❌ Đăng bài tự động bị lỗi`
        : `⚠️ Đã đăng ${ok.length} bài, ${failed.length} lỗi`;

  const rows = results
    .map((r) =>
      r.ok
        ? `<li>✅ <b>${esc(r.siteName)}</b>: <a href="${esc(r.link)}">${esc(r.title)}</a>${r.keyword ? ` <i>(từ khóa: ${esc(r.keyword)})</i>` : ""}</li>`
        : `<li>❌ <b>${esc(r.siteName)}</b>: ${esc(r.error)}</li>`,
    )
    .join("");

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px">
    <p>Phần mềm <b>Đăng bài web</b> vừa chạy đăng bài tự động lúc ${esc(new Date().toLocaleString("vi-VN"))}:</p>
    <ul>${rows}</ul>
    ${failed.length ? "<p>Mở phần mềm, vào tab <b>Tự động</b> để xem chi tiết lỗi.</p>" : ""}
  </div>`;
  return { subject, html };
}
