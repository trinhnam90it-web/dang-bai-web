# Nhật ký thay đổi

Mỗi lần phát hành bản mới: tăng số "version" trong package.json và ghi thay đổi lên đầu danh sách dưới đây.
Phần mềm đã cài sẽ hiển thị phần ghi chú này khi báo có bản mới.

## 1.1.0 - 2026-12-06

- MỚI: Đăng bài tự động mỗi ngày (tab Tự động). AI viết theo danh sách từ khóa; hết từ khóa thì tự chọn chủ đề mới theo web, không trùng bài cũ. Bám theo thông tin doanh nghiệp bạn nhập.
- MỚI: Email báo cáo sau mỗi lần đăng tự động, kèm link bài hoặc lý do lỗi.
- MỚI: Tab Cài đặt: nhập khóa AI ngay trong phần mềm, cài email, bật tự chạy khi bật máy.
- Lỡ giờ đăng (máy tắt) thì đăng bù khi mở phần mềm trong ngày.

## 1.0.5 - 2026-12-04

- Tự bỏ các đuôi như /wp-login.php, /wp-admin khi dán địa chỉ web.
- Tự thử cách kết nối dự phòng (?rest_route=) khi web tắt đường dẫn /wp-json.
- Thông báo lỗi kết nối WordPress rõ ràng hơn.

## 1.0.4 - 2026-12-04

- Thêm nút Hiện / Ẩn mật khẩu ứng dụng khi thêm website.
- Báo ngay khi nhập nhầm mật khẩu đăng nhập thường thay vì Mật khẩu ứng dụng.
- Thông báo dễ hiểu khi phần mềm bị tắt (thay cho lỗi "Failed to fetch").

## 1.0.3 - 2026-12-04

- Bộ cài báo lỗi và dừng lại khi cài thư viện thất bại, thay vì chạy tiếp.
- Cảnh báo khi thư mục phần mềm nằm trong Google Drive / OneDrive / Dropbox (gây lỗi cài đặt).
- Hướng dẫn cài đặt bổ sung lưu ý này.

## 1.0.2 - 2026-12-04

- Sửa lỗi bộ cài không tự cài được Node.js trên máy không có winget: nay tự tải và cài Node.js từ nodejs.org.
- Sửa link tải Node.js thủ công bị lỗi 404.

## 1.0.1 - 2026-12-04

- Hướng dẫn cài đặt mới dạng trang web (HUONG-DAN-CAI-DAT.html), mở bằng trình duyệt.
- Tự động tạo bản phát hành kèm file cài đặt trên GitHub.

## 1.0.0 - 2026-12-04

- Phiên bản đầu tiên.
- Quản lý nhiều website WordPress (kết nối bằng Mật khẩu ứng dụng).
- Soạn bài với trình soạn thảo, tự lưu bản nháp.
- AI viết bài (Claude): theo chủ đề, từ khóa SEO, độ dài, giọng văn.
- Đăng ngay / hẹn giờ / lưu nháp lên nhiều web cùng lúc, kèm thẻ và chuyên mục.
- Lịch sử đăng bài.
- Kiểm tra phiên bản và tự cập nhật từ GitHub.
- Bộ cài đặt cho Windows (CAI-DAT.bat) và biểu tượng mở nhanh trên Desktop.
