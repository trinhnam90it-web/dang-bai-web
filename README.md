# Đăng bài web

Phần mềm soạn bài (tự viết hoặc nhờ AI viết) rồi **đăng cùng lúc lên nhiều website WordPress**: đăng ngay, hẹn giờ hoặc lưu nháp.

## Tính năng

- **Quản lý nhiều website WordPress**: thêm web bằng "Mật khẩu ứng dụng" (Application Password). Phần mềm kiểm tra kết nối trước khi lưu.
- **Soạn bài** bằng trình soạn thảo (tiêu đề H2/H3, in đậm, danh sách, liên kết, ảnh) hoặc sửa trực tiếp mã HTML. Bản nháp được tự lưu trong trình duyệt.
- **AI viết bài** (Claude): nhập chủ đề, từ khóa SEO, độ dài và giọng văn, AI sẽ viết tiêu đề, mô tả, thẻ và nội dung.
- **Đăng lên nhiều web một lần**: chọn các web, chọn đăng ngay / hẹn giờ / nháp, gắn thẻ và chuyên mục.
- **Lịch sử đăng bài**: xem bài nào đã đăng lên web nào, thành công hay lỗi, kèm link bài viết.

## Cài đặt (Windows)

**Người mới: mở file `HUONG-DAN-CAI-DAT.html` (có sẵn trong file zip) bằng trình duyệt để xem hướng dẫn từng bước.**

Tóm tắt:

1. Tải file `dang-bai-web-vX.Y.Z.zip` ở mục **Releases**, rồi giải nén.
2. Bấm đúp **CAI-DAT.bat**. File này tự cài Node.js nếu thiếu, cài thư viện, hỏi mật khẩu và tạo biểu tượng trên Desktop.
3. Mở phần mềm bằng biểu tượng **"Dang bai web"** trên Desktop.

## Phiên bản và cập nhật

- Phiên bản hiện tại nằm trong `package.json` (`version`). Lịch sử thay đổi xem ở [CHANGELOG.md](CHANGELOG.md).
- Phần mềm so phiên bản đang chạy với `package.json` trên nhánh `main` của kho GitHub (`updateSource` trong `package.json`). Có bản mới thì báo và cho phép bấm **Cập nhật ngay**. Khi cập nhật, phần mềm sao lưu bản cũ vào `backups/`, giữ nguyên `.env` và `data/`, rồi tự khởi động lại.
- Kho để Private thì cần `GITHUB_TOKEN` trong `.env`: tạo tại https://github.com/settings/personal-access-tokens/new, chọn đúng kho này, quyền **Contents: Read-only**.
- Mỗi khi `version` trên `main` thay đổi, GitHub Actions (`.github/workflows/release.yml`) tự đóng gói file zip và tạo bản phát hành ở mục Releases.
- Phát hành bản mới: tăng `version`, ghi `CHANGELOG.md`, đưa code lên `main`. Chạy `npm run build` để tạo file zip trong `dist/`.

## Lấy "Mật khẩu ứng dụng" WordPress

1. Đăng nhập `tenmien.com/wp-admin`.
2. Vào **Thành viên → Hồ sơ** (Users → Profile).
3. Kéo xuống **Mật khẩu ứng dụng** (Application Passwords), nhập tên "Dang bai web", bấm **Thêm mật khẩu ứng dụng mới**.
4. Sao chép dãy ký tự hiện ra, dán vào tab **Website** của phần mềm.

Yêu cầu: WordPress 5.6 trở lên, web dùng HTTPS, và tài khoản có quyền đăng bài (Tác giả, Biên tập viên hoặc Quản trị viên). Nếu kết nối lỗi 401/403, kiểm tra plugin bảo mật (Wordfence, iThemes…) có đang chặn REST API hay Application Passwords không.

## Bảo mật

- Thông tin đăng nhập các web được lưu trong thư mục `data/` trên máy bạn. Thư mục này và file `.env` **không bao giờ được đưa lên GitHub** (đã khai báo trong `.gitignore`).
- Mặc định phần mềm chỉ mở được trên chính máy đang chạy (`127.0.0.1`).

## Cấu trúc code

```
server.js          Máy chủ web + các API
src/wordpress.js   Kết nối và đăng bài lên WordPress REST API
src/ai.js          AI viết bài (Claude API)
src/storage.js     Lưu danh sách web và lịch sử (thư mục data/)
src/updater.js     Kiểm tra phiên bản và tự cập nhật từ GitHub
scripts/           Cài đặt (.env) và đóng gói file zip
CAI-DAT.bat        Bộ cài đặt cho Windows
Chay-phan-mem.bat  Mở phần mềm (tự khởi động lại sau khi cập nhật)
public/            Giao diện (HTML, CSS, JS)
```
