# HƯỚNG DẪN CÀI ĐẶT PHẦN MỀM "ĐĂNG BÀI WEB"

Hướng dẫn này dành cho người mới, không cần biết lập trình. Làm lần lượt từng bước, mất khoảng 10 phút.

**Yêu cầu:** máy tính Windows 10 hoặc 11, có mạng Internet.

---

## PHẦN 1. CÀI ĐẶT

### Bước 1: Tải file cài đặt

1. Mở trang GitHub của phần mềm, vào mục **Releases** ở cột bên phải.
2. Tải file **dang-bai-web-v1.0.0.zip** (số phiên bản có thể mới hơn).

> Nếu bạn nhận file zip qua Zalo, email hoặc USB thì bỏ qua bước này.

### Bước 2: Giải nén

1. Bấm chuột phải vào file zip, chọn **Extract All...** (Giải nén tất cả).
2. Chọn nơi lưu cố định, ví dụ `C:\dang-bai-web` hoặc `D:\dang-bai-web`.
   - **Không** để trong thư mục Downloads hay Desktop vì dễ bị xóa nhầm.
3. Bấm **Extract**.

### Bước 3: Chạy file cài đặt

1. Mở thư mục vừa giải nén, vào thư mục **dang-bai-web**.
2. Bấm đúp vào file **CAI-DAT.bat**.
   - Nếu Windows hiện bảng xanh "Windows protected your PC", bấm **More info**, rồi **Run anyway**.
3. Cửa sổ đen hiện ra và tự làm các việc sau:
   - **[1/4]** Kiểm tra và tự cài **Node.js** nếu máy chưa có. Có thể hiện bảng hỏi quyền, hãy bấm **Yes**.
   - **[2/4]** Cài thư viện, mất 1-3 phút.
   - **[3/4]** Hỏi bạn 3 thông tin, xem Bước 4.
   - **[4/4]** Tạo biểu tượng **"Dang bai web"** trên màn hình Desktop.

> Nếu cửa sổ báo không tự cài được Node.js: trang nodejs.org sẽ tự mở ra. Bấm tải bản **LTS**, mở file vừa tải và bấm **Next** đến khi xong, rồi chạy lại **CAI-DAT.bat**.

### Bước 4: Nhập thông tin

Cửa sổ cài đặt sẽ hỏi:

| Câu hỏi | Nhập gì |
|---|---|
| 1) Mật khẩu vào phần mềm | Tự đặt một mật khẩu, ví dụ `MatKhau@2026`. **Ghi lại để nhớ.** |
| 2) ANTHROPIC_API_KEY | Khóa để dùng tính năng AI viết bài. Chưa có thì nhấn **Enter** để bỏ qua. Xem Phần 4. |
| 3) GITHUB_TOKEN | Chỉ cần khi kho GitHub để **Private**. Chưa có thì nhấn **Enter**. Xem Phần 5. |

Gõ xong mỗi câu thì nhấn **Enter**. Cuối cùng, chương trình hỏi có mở phần mềm luôn không: nhấn **Y** để mở.

---

## PHẦN 2. SỬ DỤNG HẰNG NGÀY

### Mở phần mềm

1. Bấm đúp biểu tượng **"Dang bai web"** trên Desktop.
2. Một cửa sổ đen hiện ra. **Đừng đóng cửa sổ này** khi đang dùng phần mềm. Thu nhỏ xuống là được.
3. Trình duyệt tự mở trang **http://localhost:3000**.
4. Bảng đăng nhập hiện ra:
   - **Tên đăng nhập:** gõ gì cũng được, ví dụ `admin`.
   - **Mật khẩu:** mật khẩu bạn đặt ở Bước 4.

Muốn tắt phần mềm thì đóng cửa sổ đen.

### Thêm website WordPress (làm 1 lần cho mỗi web)

Trước tiên, lấy **Mật khẩu ứng dụng** trên WordPress:

1. Đăng nhập trang quản trị web: `https://tenmien-cua-ban.com/wp-admin`
2. Vào **Thành viên → Hồ sơ** (Users → Profile).
3. Kéo xuống cuối trang, tới mục **Mật khẩu ứng dụng** (Application Passwords).
4. Ô "Tên mật khẩu ứng dụng mới": gõ `Dang bai web`, rồi bấm **Thêm mật khẩu ứng dụng mới**.
5. Sao chép dãy ký tự hiện ra, dạng `abcd EFGH 1234 ijkl MNOP 5678`.

Sau đó, trong phần mềm:

1. Vào tab **Website**.
2. Điền địa chỉ web, tên đăng nhập WordPress và dán mật khẩu ứng dụng vừa sao chép.
3. Bấm **Kiểm tra & lưu**. Thấy dòng chữ xanh "Đã lưu!" là thành công.

### Đăng bài

1. Vào tab **Soạn & đăng bài**.
2. Tự viết bài, **hoặc** mở mục **"Nhờ AI viết bài"**, nhập chủ đề và bấm **Viết bài**.
3. Đọc lại và sửa bài nếu cần.
4. Tích chọn các website muốn đăng.
5. Chọn cách đăng: **Đăng ngay**, **Hẹn giờ đăng** hoặc **Lưu nháp trên web**.
6. Bấm **Đăng bài**.

Bài đã đăng được ghi lại ở tab **Lịch sử**.

---

## PHẦN 3. CẬP NHẬT PHIÊN BẢN MỚI

- Phiên bản đang dùng hiển thị ở góc phải trên cùng, ví dụ **Phiên bản 1.0.0**.
- Mỗi lần mở, phần mềm tự kiểm tra bản mới. Nếu có, một **dải màu vàng** hiện ra báo "Đã có phiên bản mới".
- Cách cập nhật:
  1. Vào tab **Cập nhật**.
  2. Đọc phần ghi chú thay đổi.
  3. Bấm **Cập nhật ngay**.
  4. Đợi 1-3 phút. Phần mềm tự khởi động lại.
- Danh sách website, lịch sử và mật khẩu **được giữ nguyên**. Bản cũ được tự sao lưu trong thư mục `backups`.

---

## PHẦN 4. LẤY KHÓA AI (ANTHROPIC_API_KEY), KHÔNG BẮT BUỘC

1. Vào https://platform.claude.com và đăng ký tài khoản.
2. Nạp tiền vào mục **Billing**. Dịch vụ tính phí theo lượt dùng, mỗi bài viết thường tốn vài nghìn đồng.
3. Vào mục **API Keys**, bấm **Create Key** và sao chép khóa (bắt đầu bằng `sk-ant-`).
4. Thêm khóa vào phần mềm bằng 1 trong 2 cách:
   - Chạy lại **CAI-DAT.bat** và dán khóa ở câu hỏi số 2. Các câu khác nhấn Enter để giữ nguyên.
   - Hoặc mở file **.env** trong thư mục phần mềm bằng Notepad, dán khóa sau `ANTHROPIC_API_KEY=` rồi lưu lại.
5. Tắt và mở lại phần mềm.

---

## PHẦN 5. MÃ GITHUB (GITHUB_TOKEN), CHỈ CẦN KHI KHO ĐỂ PRIVATE

Nếu kho GitHub để **Public**, bỏ qua phần này. Nếu để **Private**, phần mềm cần mã này mới kiểm tra và tải được bản cập nhật:

1. Đăng nhập GitHub và mở: https://github.com/settings/personal-access-tokens/new
2. Điền các mục:
   - **Token name:** `dang-bai-web cap nhat`
   - **Expiration:** chọn thời hạn dài, ví dụ 1 năm.
   - **Repository access:** chọn **Only select repositories**, rồi chọn kho `dang-bai-web`.
   - **Permissions → Repository permissions → Contents:** chọn **Read-only**.
3. Bấm **Generate token** và sao chép mã (bắt đầu bằng `github_pat_`).
4. Thêm mã vào file **.env** sau `GITHUB_TOKEN=`, hoặc chạy lại **CAI-DAT.bat** và dán ở câu hỏi số 3.

> Mã này chỉ có quyền **đọc** đúng một kho, nên an toàn. Khi hết hạn, tạo mã mới và thay vào.

---

## PHẦN 6. XỬ LÝ LỖI THƯỜNG GẶP

| Hiện tượng | Cách xử lý |
|---|---|
| Bấm biểu tượng, cửa sổ đen hiện rồi tắt ngay | Chạy lại **CAI-DAT.bat** |
| Trình duyệt báo "Không thể truy cập trang web" | Kiểm tra cửa sổ đen còn mở không. Nếu đã đóng, mở lại phần mềm. |
| Quên mật khẩu vào phần mềm | Mở file **.env** bằng Notepad, xem hoặc sửa dòng `APP_PASSWORD=`, rồi mở lại phần mềm |
| Thêm web báo lỗi **401** hoặc **403** | Kiểm tra lại tên đăng nhập và mật khẩu ứng dụng. Plugin bảo mật (Wordfence, iThemes…) có thể đang chặn REST API. |
| Thêm web báo lỗi **404** | Địa chỉ web sai, hoặc REST API của WordPress bị tắt |
| Tab Cập nhật báo "Không đọc được kho GitHub" | Kho đang để Private: thêm GITHUB_TOKEN (Phần 5) |
| AI báo "Khóa ANTHROPIC_API_KEY không đúng" | Kiểm tra lại khóa trong file .env, hoặc tài khoản đã hết tiền |
| Báo cổng 3000 đang bận | Có thể phần mềm đã mở sẵn ở một cửa sổ khác. Hoặc sửa `PORT=3001` trong file .env. |

**Lưu ý bảo mật:** không gửi file **.env** và thư mục **data** cho người khác. Hai nơi này chứa mật khẩu các website của bạn.

---

## DÀNH CHO NGƯỜI PHÁT TRIỂN: CÁCH PHÁT HÀNH BẢN MỚI

1. Sửa code, rồi tăng số `"version"` trong `package.json`, ví dụ `1.0.0` thành `1.1.0`.
2. Ghi thay đổi lên đầu file `CHANGELOG.md` theo mẫu `## 1.1.0 - ngày`.
3. Đưa code lên nhánh `main` trên GitHub. Mọi máy đã cài sẽ tự thấy bản mới.
4. Để tạo file zip cài đặt cho máy mới, chạy `npm run build`. File nằm ở `dist/`. Tải file này lên mục **Releases** của GitHub.
