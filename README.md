# Dịch Nhanh

**Đọc tài liệu tiếng nước ngoài mà vẫn giữ nguyên vị trí trên trang.** Bôi đen một từ hoặc một đoạn văn để xem bản dịch ngay cạnh vùng chọn. Bạn có thể đổi ngôn ngữ, nghe cách đọc bản gốc và sao chép kết quả trong cùng một khung.

**[Tải Dịch Nhanh 1.0.0](https://github.com/hien-ctrl/DichNhanh/releases/download/v1.0.0/DichNhanh-1.0.0.zip)** · Chrome và Edge · 39 ngôn ngữ trong danh sách · Manifest V3

## Cài đặt

1. Tải và giải nén tệp ZIP. Giữ thư mục này ở một vị trí cố định.
2. Mở `chrome://extensions` trên Chrome hoặc `edge://extensions` trên Edge. Bật **Chế độ dành cho nhà phát triển**.
3. Chọn **Tải tiện ích đã giải nén** (Load unpacked) và mở thư mục chứa `manifest.json`.
4. Tải lại trang đang đọc bằng **Ctrl + R**. Ghim biểu tượng Dịch Nhanh nếu bạn thường xuyên đổi ngôn ngữ.

## Dịch thử

Mở một bài viết tiếng Anh, bôi đen cụm *renewable energy* rồi thả chuột. Tiện ích mặc định tự nhận diện ngôn ngữ nguồn và dịch sang tiếng Việt. Với cụm quá ngắn, hãy chọn **Tiếng Anh** ở mục **Dịch từ** để tránh nhầm ngôn ngữ.

| Bạn muốn | Cách thực hiện |
| --- | --- |
| Đổi hướng dịch cho đoạn đang chọn | Đổi ngôn ngữ ở đầu khung dịch. |
| Đổi mặc định cho những lần sau | Mở biểu tượng tiện ích và đặt **Dịch từ** cùng **Dịch sang**. |
| Nghe hoặc lấy kết quả | Bấm **Nghe** để nghe văn bản gốc bằng giọng có sẵn trên máy, hoặc **Sao chép** để lấy bản dịch. |
| Chỉ chọn văn bản | Giữ **Alt** khi bôi đen. |
| Đóng khung hoặc tắt trên một website | Nhấn **Esc**, bấm ra ngoài hoặc tắt **Dịch trên trang này** trong tiện ích. |

## Chọn cách dịch

**Trên máy** là mặc định. Trình duyệt xử lý văn bản trên thiết bị và có thể tải gói ngôn ngữ ở lần đầu. Khả năng dịch tùy thuộc phiên bản trình duyệt, trang web và cặp ngôn ngữ.

**Google Dịch** là tùy chọn trực tuyến. Chọn **Google Dịch → Đồng ý và bật** nếu muốn dùng. Khi bật, các đoạn được chọn trên trang cho phép cùng mã ngôn ngữ sẽ được gửi đến `translate.googleapis.com`. Tích hợp này dùng giao diện không chính thức, có thể gặp giới hạn lượt dịch hoặc thay đổi từ phía dịch vụ. Để dừng gửi dữ liệu, chọn lại **Trên máy**.

Tiện ích không tự chuyển sang dịch trực tuyến nếu bộ dịch trên máy gặp lỗi. Cài đặt và danh sách tên miền bị tắt được lưu cục bộ. Tiện ích không lưu lịch sử dịch.

## Khi khung dịch không xuất hiện

- Kiểm tra công tắc chính, quyền truy cập website và công tắc theo trang.
- Chọn văn bản thường có chữ cái, tối đa 4.000 ký tự. Ảnh, ô mật khẩu và vùng soạn thảo không thuộc phạm vi dịch.
- Thử trên trang HTTPS thông thường. Trang nội bộ, cửa hàng tiện ích và trình đọc PDF tích hợp có thể hạn chế tiện ích.

Xem thêm [hướng dẫn dạng văn bản](HUONG-DAN.txt). Mã nguồn có thể nạp trực tiếp từ thư mục gốc.
