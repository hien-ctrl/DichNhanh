# Dịch Nhanh 1.1.0 · Web & PDF

Bôi đen một từ hoặc một đoạn văn trên web để xem bản dịch ngay bên cạnh. Với PDF, mở tài liệu trong tab riêng để đọc bản gốc và bản dịch song song. Bạn có thể dịch từng đoạn, một trang hoặc nhiều trang, kể cả bản scan tiếng Anh và tiếng Việt.

**[Tải Dịch Nhanh 1.1.0 cho Chrome và Edge](https://github.com/hien-ctrl/DichNhanh/archive/e1f4d873d8d3a0e374d923e8a44d9360c32f197e.zip)** · [Hướng dẫn chi tiết](HUONG-DAN.txt) · [PDF mẫu](sample.pdf)

## Cài đặt và nâng cấp

1. Tải ZIP, giải nén và giữ thư mục ở vị trí cố định. Nếu đã dùng 1.0.0, tắt bản cũ để tránh hai khung dịch cùng xuất hiện.
2. Mở `chrome://extensions` hoặc `edge://extensions` và bật **Chế độ dành cho nhà phát triển**.
3. Chọn **Tải tiện ích đã giải nén** (Load unpacked), rồi chọn thư mục chứa `manifest.json`. Nếu thư mục vừa giải nén chỉ chứa một thư mục con, hãy mở thư mục con đó.
4. Ghim Dịch Nhanh lên thanh công cụ và tải lại các trang đang đọc bằng **Ctrl + R**.

## Đọc và dịch PDF

Bấm biểu tượng tiện ích → **Mở và dịch PDF**. Kéo thả tệp vào tab mới, bấm **Chọn tệp PDF** hoặc chọn **Thử với tài liệu mẫu**. Nếu đang xem một liên kết HTTPS trực tiếp đến tệp PDF, bạn cũng có thể thấy nút **Mở PDF từ tab hiện tại**.

| Bạn muốn | Cách thực hiện |
| --- | --- |
| Tra một câu | Bôi đen câu ở trang gốc. Bản dịch hiện ở cột bên phải. |
| Dịch cả tài liệu | Chọn **Nhiều trang → Chọn tất cả → Bắt đầu**. Bạn có thể nhập khoảng trang và dừng giữa chừng. |
| Đọc bản scan | Chọn **Quét chữ**. Đợi nhận dạng xong rồi bôi đen trên ảnh. Mở **Văn bản gốc** để sửa lỗi trước khi dịch. |
| Lưu kết quả | Chọn **Xuất bản dịch**, sau đó tải TXT hoặc chọn **In / Lưu PDF**. Có thể giữ cả văn bản gốc. |

**Hãy xuất kết quả trước khi đóng tab, tải lại hoặc mở tệp khác.** Bản xuất giữ văn bản theo thứ tự trang. Hình ảnh, bảng và bố cục phức tạp có thể khác bản gốc. Với bản scan, hãy kiểm tra lại tên riêng, dấu tiếng Việt, số và công thức.

## Dịch trên web

- Khi chọn **Tự nhận diện** và đích là tiếng Việt, tiện ích dịch sang tiếng Việt. Nếu văn bản gốc đã là tiếng Việt, tùy chọn **Tự đảo chiều Anh ↔ Việt** sẽ dịch sang tiếng Anh. Có thể tắt tùy chọn này hoặc chỉ định một cặp ngôn ngữ.
- Kéo dấu **⠿** để di chuyển và ghim khung dịch. Bấm **Nghe** để nghe bản gốc bằng giọng cục bộ nếu máy có hỗ trợ, hoặc **Sao chép** để lấy bản dịch.
- Mở **Tùy chỉnh và phím tắt** để chọn dịch tự động hoặc chỉ khi nhấn phím, điều chỉnh độ trễ, cỡ chữ và tốc độ đọc. Bạn cũng có thể tắt dịch theo từng trang.

| Phím mặc định | Tác dụng |
| --- | --- |
| Alt + Shift + P | Mở trình đọc PDF |
| Alt + Shift + D | Bật hoặc tắt dịch trên web |
| Alt + Shift + X | Dịch đoạn đang chọn trên web khi tiện ích đang bật |
| Giữ Alt khi bôi đen | Bỏ qua một lần |
| Esc | Đóng khung dịch hoặc dừng tác vụ PDF |
| Page Up / Page Down | Chuyển trang trong trình đọc PDF |

Nếu phím bị trùng, bạn có thể gán lại ở `chrome://extensions/shortcuts` hoặc `edge://extensions/shortcuts`.

## Cách dịch và quyền riêng tư

**Trên máy** là mặc định. Trình duyệt có thể cần tải gói ngôn ngữ lần đầu. Danh sách có 39 ngôn ngữ, khả năng dịch tùy trình duyệt và cặp ngôn ngữ. Bộ nhận dạng chữ trên ảnh (OCR) cho tiếng Anh và tiếng Việt đi kèm tiện ích và chạy trên máy.

**Google Dịch** chỉ được bật khi bạn đồng ý. Google sẽ nhận văn bản bạn chọn hoặc yêu cầu dịch và mã ngôn ngữ. Khi dịch nhiều trang, phần chữ của cả khoảng trang đã chọn có thể được gửi đi. Tệp PDF gốc, ảnh quét và mật khẩu mở tệp được xử lý trên máy. Mỗi PDF mới bắt đầu ở chế độ **Trên máy**, độc lập với tùy chọn dịch web. Tiện ích dùng giao diện Google không chính thức nên có thể gặp giới hạn lượt dịch.

Tiện ích lưu tùy chọn và tên miền bị tắt trên máy. Các đoạn dịch gần đây được giữ tạm trong bộ nhớ để tra lại nhanh hơn. Tiện ích không ghi lịch sử dịch ra đĩa.

## Khi không thấy bản dịch

- Kiểm tra công tắc chính, quyền truy cập website, chế độ dùng phím tắt và công tắc của trang đang mở.
- Trên web, hãy chọn tối đa 4.000 ký tự có chữ cái. Tiện ích bỏ qua mật khẩu và vùng soạn thảo.
- Với PDF, dùng **Mở và dịch PDF** trong tiện ích. Nếu tài liệu trực tuyến yêu cầu đăng nhập, hãy tải PDF về máy rồi mở lại trong Dịch Nhanh.
- Nếu bộ dịch trên máy chưa hỗ trợ cặp ngôn ngữ, hãy chọn cặp khác hoặc cân nhắc Google Dịch cho nội dung có thể chia sẻ.

Mã nguồn có thể nạp trực tiếp từ thư mục gốc. Xem [thư viện và giấy phép](lib/NOTICE.txt).
