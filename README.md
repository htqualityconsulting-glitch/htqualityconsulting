# HT Quality Consulting V4 • Hướng dẫn nâng cấp bản Workers V2

Dùng cho https://htqualityconsulting.htqualityconsulting.workers.dev và kho htqualityconsulting-glitch/htqualityconsulting. Bản này dùng Cloudflare Workers, Supabase Auth, PostgreSQL và Resend. Giữ nguyên tài khoản quản trị và 4 biến môi trường đang hoạt động. Bản nâng cấp không tạo lại tài khoản, không đặt lại số liệu và không gửi thư cho các yêu cầu V2 đã có.

## 1. Cập nhật cơ sở dữ liệu trước

- Lưu bản sao dữ liệu hiện tại và ghi lại commit đang hoạt động. Chọn đúng project Supabase của HT Quality Consulting.
- Vào SQL Editor → New query. Dán toàn bộ nội dung của supabase/03-v4.sql và chọn Run. Đây là file SQL duy nhất cần chạy khi nâng cấp V2. File HT-V4-Supabase.sql tải rời có nội dung giống hệt. Không dán JavaScript vào SQL Editor.
- Kiểm tra dòng HT V4 OK và số yêu cầu hiện có. SQL bổ sung notes, slot_id, ht_slots, ht_daily và ht_outbox. Các hàm RPC chỉ cấp cho service_role. Không tắt RLS. Không chạy lại setup.sql hoặc 02-profile.sql khi nâng cấp V2.
- Nếu có lỗi, dừng triển khai, kiểm tra đúng project và quyền SQL Editor. Giữ nguyên Worker V2 đến khi SQL thành công.

## 2. Cập nhật GitHub và Cloudflare

1. Giải nén ZIP bằng Extract All. Trên https://github.com/htqualityconsulting-glitch/htqualityconsulting chọn Add file → Upload files. Kéo đồng thời các thư mục dist, functions, supabase và các file ở gốc vào một lần. Không tải ZIP hay lồng cả thư mục ngoài. Kiểm tra dist/admin/portal.js, dist/admin/portal.css, dist/booking.js, operations.mjs, mail.mjs, worker.mjs, profile.mjs, bindings.mjs, wrangler.jsonc.
2. File wrangler.jsonc dùng tên htqualityconsulting theo tên miền Worker đã cung cấp. Kiểm tra tên khớp Worker đang chạy, giữ cấu hình domain và binding riêng nếu đã tùy chỉnh. Giữ keep_vars=true và lịch */5 * * * * để kiểm tra hàng đợi 5 phút/lần. Nếu đã có Cron riêng thì giữ lại và tích hợp thêm.
3. Commit vào nhánh Production đang kết nối. Để Cloudflare triển khai với npx wrangler deploy từ thư mục gốc. Không dùng chế độ static-only. Không cần npm install cho mã trang.
4. Kiểm tra Production → Runtime variables and secrets. Giữ SUPABASE_URL, SUPABASE_SECRET_KEY (Secret), SUPABASE_PUBLISHABLE_KEY, ADMIN_USER_ID. Không đưa khóa bí mật lên GitHub. Nếu khóa cũ từng lộ, thu hồi sau khi đã thay thế.
5. Sau khi deploy thành công, mở /api/profile để kiểm tra chỉ số, /api/slots để kiểm tra lịch (mảng rỗng [] khi chưa tạo giờ), /admin/ để đăng nhập. Dùng Ctrl+F5 nếu còn giao diện cũ. Kiểm tra mục Triggers/Cron của Worker để chắc chắn lịch 5 phút đã được cài đặt.

## 3. Email tự động

- Tạo tài khoản ở https://resend.com và xác minh miền gửi mà anh kiểm soát tại https://resend.com/domains. Cập nhật bản ghi DNS theo Resend. Gmail cá nhân có thể nhận thông báo nhưng không dùng địa chỉ Gmail để giả làm người gửi trên Resend. Địa chỉ workers.dev không phải miền gửi riêng của anh.
- Tạo API key có quyền gửi tại https://resend.com/api-keys rồi đặt ba biến Runtime Production trong Cloudflare và chọn Deploy.

| Tên | Loại | Giá trị |
|---|---|---|
| RESEND_API_KEY | Secret | Khóa gửi của Resend |
| MAIL_FROM | Text | Địa chỉ thuộc miền đã xác minh, ví dụ bookings@your-domain.com |
| ADMIN_EMAIL | Text | htqualityconsulting@gmail.com hoặc hộp thư anh chọn |

- Email đến khách dùng ngôn ngữ khách đang xem. Thông báo cho quản trị viên bằng tiếng Việt. Mỗi yêu cầu, đặt lịch hoặc hủy lịch đã đặt tạo hai bản ghi chờ gửi. Email khách có thể trả lời về ADMIN_EMAIL. Email không đính kèm nội dung hồ sơ hoặc ghi chú nội bộ.
- Khi thiếu cấu hình, khách vẫn có thể gửi yêu cầu và đặt lịch. Anh cần liên hệ thủ công và gửi link họp. Thư V4 đang chờ có thể được gửi khi bật cấu hình sau đó. Để tránh gửi trùng các thư đã xử lý thủ công, đổi state của đúng bản ghi trong ht_outbox sang skipped trước khi bật.
- Hàng đợi được xử lý ngay sau yêu cầu và định kỳ 5 phút, tối đa 4 thư mỗi lượt. Sau 5 lần thử, thư chuyển sang failed và có nút gửi lại. accepted là dịch vụ đã nhận, chưa bảo đảm thư đã vào hộp thư. Xem kết quả phát thư trong Resend. Kiểm tra giới hạn gói Cloudflare và Resend trước khi quảng bá.
- Trước khi mở cho khách công cộng, nên cấu hình Cloudflare Turnstile cho đúng hostname. Đặt TURNSTILE_SITE_KEY (Text), TURNSTILE_SECRET (Secret) cùng lúc, hoặc để trống cả hai. Không dùng biến của Turnstile cho khóa Supabase. Bổ sung giới hạn tần suất ở Cloudflare nếu có lưu lượng lớn. Có trường bẫy spam và giới hạn 5 yêu cầu mỗi email trong một giờ.

## 4. Sử dụng

- Tổng quan đếm lượt tải trang chủ kể từ khi cài V4, bao gồm lần tải lại. Không lưu địa chỉ IP vào bảng thống kê và không tính người duy nhất. Đồng hồ dùng UTC+7. Biểu đồ 14 ngày, số liệu ngày/tháng/năm.
- Khách hàng hiển thị 1.000 yêu cầu gần nhất. Tìm theo tên, email, mã, dịch vụ. Chọn từng dòng để đổi trạng thái, ghi chú nội bộ và lưu. Nhiều yêu cầu cùng email vẫn giữ lịch sử riêng. Dữ liệu cũ hơn có trong Supabase.
- Lịch tư vấn → chọn ngày và giờ Việt Nam (phút 00 hoặc 30, trước hơn 15 phút), dán đường dẫn họp HTTPS do anh tạo trên Meet, Zoom hoặc Teams. Dùng phòng riêng cho từng lịch. Chọn Mở lịch. Anh có thể hủy, sau đó tạo lại giờ mới. Không có giờ tự động. Giao diện quản trị hiển thị tối đa 1.000 khung, trang khách tối đa 100 giờ trống gần nhất.
- Trang chủ → Đặt lịch tư vấn → khách chọn múi giờ, giờ trống và dịch vụ. Sau khi xác nhận, khách có thể tải lịch .ics. Link họp chỉ xuất hiện trong trang quản trị và email xác nhận. Không đồng bộ hai chiều với Google Calendar. Khi hủy, khách tự xóa sự kiện đã nhập vào lịch cá nhân.
- Email hiển thị 300 bản ghi gần nhất. Hồ sơ vẫn cho phép chỉnh số năm, dấu +, nhân sự và nhà máy bằng tài khoản cũ.

## 5. Kiểm tra sau triển khai

1. Tải trang chủ, vào Tổng quan → Làm mới. Lượt xem hôm nay tăng.
2. Mở lịch thử trong tương lai với link họp thử của anh. Mở trang chủ ở hai cửa sổ, chọn cùng giờ và dùng hai email do anh kiểm soát. Chỉ một lượt đặt được chấp nhận.
3. Kiểm tra khách hàng mới, trạng thái, ghi chú, thư khách và thư admin. Kiểm tra cả thư rác và nhật ký Resend. Hủy lịch thử để kiểm tra thư hủy. Đừng dùng địa chỉ thật của người khác để thử.
4. Nếu cần quay lại V2, khôi phục bản Worker đã lưu và gỡ lịch chạy V4 nếu còn. Giữ bảng dữ liệu để không mất yêu cầu. Kiểm tra thủ công các lịch đã đặt trước khi chuyển phiên bản.

Tài liệu chính thức: https://resend.com/docs/dashboard/domains/introduction • https://resend.com/docs/api-reference/emails/send-email • https://developers.cloudflare.com/workers/configuration/cron-triggers/
