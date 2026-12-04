# Đăng bài web

Phần mềm soạn bài (tự viết hoặc nhờ AI viết) rồi **đăng cùng lúc lên nhiều website WordPress**: đăng ngay, hẹn giờ hoặc lưu nháp.

## Tính năng

- **Quản lý nhiều website WordPress**: thêm web bằng "Mật khẩu ứng dụng" (Application Password). Phần mềm kiểm tra kết nối trước khi lưu.
- **Soạn bài** bằng trình soạn thảo (tiêu đề H2/H3, in đậm, danh sách, liên kết, ảnh) hoặc sửa trực tiếp mã HTML. Bản nháp được tự lưu trong trình duyệt.
- **AI viết bài** (Claude): nhập chủ đề, từ khóa SEO, độ dài và giọng văn, AI sẽ viết tiêu đề, mô tả, thẻ và nội dung.
- **Đăng lên nhiều web một lần**: chọn các web, chọn đăng ngay / hẹn giờ / nháp, gắn thẻ và chuyên mục.
- **Lịch sử đăng bài**: xem bài nào đã đăng lên web nào, thành công hay lỗi, kèm link bài viết.

## Cài đặt (Windows)

1. Cài **Node.js** bản LTS (20 trở lên) tại https://nodejs.org
2. Tải code về: bấm nút **Code → Download ZIP** trên GitHub rồi giải nén, hoặc dùng `git clone`.
3. Mở thư mục vừa giải nén, bấm vào thanh địa chỉ, gõ `cmd` rồi Enter để mở cửa sổ lệnh tại đó.
4. Cài thư viện:

   ```bash
   npm install
   ```

5. Sao chép file `.env.example` thành file `.env`, mở bằng Notepad và điền:
   - `APP_PASSWORD`: mật khẩu để vào phần mềm.
   - `ANTHROPIC_API_KEY`: khóa API Claude (lấy tại https://platform.claude.com). Bỏ trống nếu không dùng AI.
6. Chạy phần mềm:

   ```bash
   npm start
   ```

7. Mở trình duyệt vào **http://localhost:3000**. Khi được hỏi đăng nhập, gõ tên bất kỳ và mật khẩu là `APP_PASSWORD`.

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
public/            Giao diện (HTML, CSS, JS)
```
