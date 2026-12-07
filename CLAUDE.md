# Ghi nhớ cho Claude về dự án "Đăng bài web"

File này để Claude (hoặc người hỗ trợ) đọc khi bắt đầu một cuộc trò chuyện mới về dự án.
Khi giúp chủ dự án, luôn đọc file này trước. Khi gặp và xử lý xong một lỗi mới, ghi thêm vào mục "Nhật ký sự cố".

## Về chủ dự án

- Không phải lập trình viên. Trả lời bằng tiếng Việt, ngắn gọn, đánh số từng bước bấm.
- Dùng Windows. Thường gửi ảnh chụp màn hình khi gặp lỗi.
- Muốn mỗi lần làm xong một phần thì được cập nhật lên GitHub ngay.
- Thích hướng dẫn dạng trang web, mở bằng trình duyệt (file .html).

## Phần mềm là gì

Phần mềm chạy trên máy tính, mở bằng trình duyệt tại http://localhost:3000. Dùng để soạn bài (tự viết hoặc nhờ AI) rồi đăng lên nhiều website WordPress qua REST API và Mật khẩu ứng dụng (Application Password).
Code viết bằng Node.js + Express. Cấu trúc xem ở README.md.

## CÁCH CÀI ĐẶT CHUẨN (chỉ một cách duy nhất, không bày cách khác)

1. Tải file zip mới nhất tại: https://github.com/trinhnam90it-web/dang-bai-web/releases/latest (mục Assets).
2. Giải nén vào **C:\dang-bai-web**. KHÔNG để trong Google Drive, OneDrive, Dropbox, Downloads hay Desktop.
3. Bấm đúp **CAI-DAT.bat**. File này tự cài Node.js (qua winget, nếu không có winget thì tải file .msi), cài thư viện, hỏi mật khẩu và tạo biểu tượng "Dang bai web" trên Desktop.
   - Câu hỏi ANTHROPIC_API_KEY và GITHUB_TOKEN: nhấn Enter để bỏ qua là được.
4. Mở phần mềm bằng biểu tượng **"Dang bai web"** trên Desktop. Giữ nguyên cửa sổ đen trong lúc dùng.
5. Đăng nhập trên trình duyệt: tên bất kỳ, mật khẩu là mật khẩu đã đặt ở bước 3. Mật khẩu này lưu trong file `.env`, dòng `APP_PASSWORD=`.

Hướng dẫn đầy đủ cho người mới: **HUONG-DAN-CAI-DAT.html**, có trong file zip.

Cập nhật lên bản mới: trong phần mềm, vào tab **Cập nhật** và bấm **Cập nhật ngay**. Không cần cài lại.

## Tính năng đăng bài tự động (từ bản 1.1.0)

- Tab **Tự động**: mỗi ngày 1 bài cho mỗi web vào giờ đã chọn. Dùng từ khóa theo hàng đợi; hết thì AI tự chọn chủ đề (tránh trùng tiêu đề bài đã có). Chủ dự án chọn **đăng luôn**, không duyệt.
- Báo cáo qua **email Gmail** (Mật khẩu ứng dụng của Google). Khóa AI và email nhập ở tab **Cài đặt**, lưu trong `data/settings.json`.
- Chỉ chạy khi phần mềm đang mở. Có tùy chọn tự chạy khi bật Windows (lối tắt trong thư mục Startup, tham số `an` = không mở trình duyệt).
- Code: `src/automation.js` (lịch + chạy), `src/ai.js` (`pickTopic`, `writeArticle`), `src/notify.js` (email), `src/settings.js`.
- Phần mềm máy tính này CHƯA đăng được Google Maps. Việc đăng Google Maps / Facebook / web đã chuyển sang công cụ online (xem mục dưới).
- Web chính: mubaohiemlion.com (mũ bảo hiểm thương hiệu Lion).

## Công cụ online "Công cụ Nam Hồng" (artifact trên claude.ai) – tab "3. Đăng bài"

- Từ 2026-12-07, chủ dự án đăng bài qua tab **Đăng bài** trong artifact "Công cụ Nam Hồng" (slug 23b4ab65-e004-46be-ae95-892da7586025), không cần cài gì.
- Đăng qua **Windsor.ai** (connector trong claude.ai). Mỗi nơi đăng phải kết nối trong Windsor: Google Maps (google_my_business, 5 điểm) và Facebook (facebook_organic, 5 fanpage) đã kết nối; web WordPress (connector `wordpress`, nhập domain + user + Mật khẩu ứng dụng) đã kết nối 4 web ngày 2026-12-07 (mubaohiemquatang.com.vn, mubaohiemlion.com, kikivn.com, lionhelmet.vn).
- AI viết bài bằng capability `sample` (không cần khóa API). Ảnh phải là link https công khai (lấy từ WordPress Media → Sao chép URL) vì Windsor không nhận file tải lên từ trang.
- Đăng xong tự ghi một dòng loại "Đăng bài" vào Báo cáo công việc.
- Gói Windsor.ai của chủ dự án đang là dùng thử (trial). Gói Basic giới hạn 3 nguồn dữ liệu; đang dùng 3 (Facebook, Google Maps, TikTok), thêm WordPress là 4.

## Phát hành bản mới (việc của Claude)

1. Sửa code, tăng `version` trong `package.json` và `package-lock.json`, ghi thay đổi lên đầu `CHANGELOG.md`.
2. Đưa code lên nhánh `main`. GitHub Actions (`.github/workflows/release.yml`) tự đóng gói file zip và tạo bản phát hành.
3. Các máy đã cài tự thấy bản mới trong tab Cập nhật.
4. Kho đang để **Public**. Không bao giờ đưa `.env`, `data/` hay mật khẩu nào lên kho.

## Nhật ký sự cố (lỗi đã gặp và cách xử lý)

| Ngày | Hiện tượng | Nguyên nhân | Cách xử lý |
|---|---|---|---|
| 2026-12-04 | Bộ cài báo "Khong tu cai duoc Node.js", link nodejs.org/vi/download bị 404 | Máy không có winget; link tiếng Việt của nodejs.org không tồn tại | Từ bản 1.0.2, bộ cài tự tải file .msi. Cài tay: https://nodejs.org/en/download, chọn "Windows Installer (.msi)" |
| 2026-12-04 | Bước [2/4] có chữ đỏ `npm error EBADF`, `TAR_ENTRY_ERROR` | Thư mục phần mềm nằm trong Google Drive (`G:\My Drive\...`) | Giải nén lại vào `C:\dang-bai-web` rồi chạy CAI-DAT.bat. Từ bản 1.0.3, bộ cài cảnh báo và dừng lại |
| 2026-12-04 | Thêm web báo "Failed to fetch" | Cửa sổ đen (phần mềm) đã tắt khi đang dùng; đồng thời người dùng nhập mật khẩu đăng nhập WordPress thay vì Mật khẩu ứng dụng | Mở lại phần mềm. Tạo Mật khẩu ứng dụng trong WordPress (Thành viên → Hồ sơ). Từ bản 1.0.4, phần mềm báo rõ cả hai trường hợp |
| 2026-12-04 | Thêm web báo "không trả về dữ liệu WordPress hợp lệ" | Ô Địa chỉ web nhập kèm đuôi `/wp-login.php` | Nhập địa chỉ trang chủ `https://tenmien.com`. Từ bản 1.0.5, phần mềm tự bỏ đuôi này |
| 2026-12-04 | Trình duyệt báo "localhost đã từ chối kết nối" (ERR_CONNECTION_REFUSED) | Phần mềm chưa chạy: cửa sổ đen đã bị đóng, hoặc phần mềm lỗi khi khởi động | Mở bằng biểu tượng trên Desktop, giữ cửa sổ đen, đợi 5 giây rồi tải lại trang. Vẫn lỗi thì xem lỗi ghi trong cửa sổ đen |
| 2026-12-07 | Windsor.ai báo "the domain does not resolve" với mubaohiemlion.com, lionhelmet.vn, mubaohiemquatang.com.vn; riêng kikivn.com đọc được | Máy chủ Windsor (ở nước ngoài) không tra được tên miền, dù web vẫn mở bình thường ở Việt Nam. Nghi do cài đặt DNS của tên miền/nhà cung cấp hosting | Kiểm tra DNS toàn cầu tại dnschecker.org; nhờ bên hosting/tên miền sửa DNS cho phân giải được từ nước ngoài, hoặc hỏi hỗ trợ Windsor |
