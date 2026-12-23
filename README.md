# HT Quality Consulting • Triển khai trên Windows

Trang song ngữ Anh – Việt. GitHub giữ mã nguồn, Cloudflare Pages chạy giao diện và hàm tiếp nhận, Supabase lưu yêu cầu báo giá. Bản riêng trong ChatGPT dùng email. Bản Pages chuyển sang lưu dữ liệu khi cấu hình đủ hai biến. Không cần cài Node.js hay chạy lệnh.

## 1. Kiểm tra trước khi đăng

Giải nén bằng Extract All. Mở dist/app.js bằng Notepad, kiểm tra email truonghenryhien@gmail.com và nội dung. Đây là địa chỉ hiển thị công khai khi triển khai Pages. Nếu cần, thay địa chỉ trước khi tải lên. Kiểm tra quyền nhận công việc ngoài giờ và thông tin thương hiệu. Trang không tự động gửi thư, không nhận file đính kèm, không theo dõi danh tính người xem.

## 2. GitHub

1. Mở https://github.com/new và đăng nhập. Đặt tên ht-quality-consulting, chọn Private. Để trống phần khởi tạo README, chọn Create repository.
2. Chọn uploading an existing file trên trang kho mới. Nếu đã có file, chọn Add file → Upload files.
3. Từ thư mục đã giải nén, kéo đồng thời dist, functions, supabase và README.md vào khung tải. Không kéo file ZIP hay cả thư mục cha. Chọn Commit changes vào main.
4. Xác nhận dist/index.html, dist/style.css, dist/app.js, dist/lab.png, functions/api/inquiries.js và supabase/setup.sql giữ nguyên đường dẫn. Nếu thấy thư mục cha bao ngoài, sửa cấu trúc trước khi tiếp tục.

## 3. Supabase

1. Vào https://supabase.com/dashboard → New project. Dùng dự án riêng ht-quality-consulting. Chọn tổ chức, khu vực và mật khẩu cơ sở dữ liệu mạnh. Kiểm tra gói và chi phí trước khi tạo. Lưu mật khẩu riêng.
2. Trong dự án, mở SQL Editor → New query. Mở supabase/setup.sql bằng Notepad, sao chép toàn bộ nội dung, dán vào SQL Editor và chọn Run. Kiểm tra Table Editor → public → ht_inquiries. RLS phải bật. Không tạo quyền đọc cho anon.
3. Lấy Project URL từ Connect hoặc Data API. Dùng dạng https://PROJECT_REF.supabase.co, không thêm /rest/v1. Đảm bảo Data API được bật cho public.
4. Mở Settings → API Keys → Secret keys. Tạo khóa riêng cho Pages, tên ht-pages. Khóa có tiền tố sb_secret_. Chỉ nhập vào ô Secret trong Cloudflare Production. Không dùng mật khẩu database, khóa publishable hay legacy JWT. Không gửi khóa qua chat, ảnh chụp màn hình, email, mã nguồn hoặc GitHub. Khóa này có quyền cao, nếu lộ hãy tạo khóa thay thế, cập nhật Pages, triển khai lại rồi thu hồi khóa cũ.

## 4. Cloudflare Pages

1. Vào https://dash.cloudflare.com → Workers & Pages → Create application → tìm Get started hoặc Continue to Pages → Import an existing Git repository. Chọn GitHub và chỉ cấp quyền cho kho vừa tạo. Chọn kho → Begin setup. Không chọn tạo Worker riêng hoặc tải ZIP trực tiếp.
2. Project name dùng ht-quality-consulting hoặc tên còn trống. Production branch chọn main. Framework preset chọn None. Để trống Build command và Root directory. Build output directory nhập dist. Thư mục functions nằm cạnh dist ở gốc kho.
3. Save and Deploy sẽ công khai website tại tên miền pages.dev, dù GitHub là Private. Chỉ làm bước này khi sẵn sàng công khai. Nếu chưa có biến, biểu mẫu mở thư nháp.
4. Vào dự án Pages → Settings → Variables and Secrets (hoặc Environment variables) → Production. Thêm SUPABASE_URL loại Text và SUPABASE_SECRET_KEY loại Secret/Encrypt. Dán đúng hai giá trị ở bước 3. Không đặt khóa Production ở Preview. Lưu lại.
5. Deployments → chọn bản Production mới nhất → Retry deployment hoặc tạo commit mới trên main để triển khai lại. Đợi Success rồi mở URL Production thực tế.

## 5. Kiểm tra và nhận khách

- Mở đường dẫn /api/inquiries sau tên miền Production. {"ready":true} chỉ xác nhận định dạng hai biến. Không trả dữ liệu khách. Nếu false, kiểm tra chính tả, môi trường và triển khai lại. Nếu thấy trang chủ hoặc 404, kiểm tra vị trí functions/api/inquiries.js và loại dự án Pages.
- Tải lại trang. Chọn VI → Yêu cầu báo giá, điền tên Test, email test@example.com, dịch vụ CAPA và nội dung TEST 01. Tích đồng ý, chọn Gửi yêu cầu. Mở Supabase → Table Editor → ht_inquiries và xác nhận đúng một dòng TEST 01. Thử lại với EN và dịch vụ SOP. Nếu lỗi, kiểm tra URL, khóa, Data API và SQL. Không tắt RLS. Nếu chưa rõ đã gửi thành công hay chưa, kiểm tra bảng trước khi thử lại.
- Mỗi ngày lọc status = new và sắp xếp created_at giảm dần. Phản hồi qua email riêng rồi đổi status thành contacted, quoted hoặc closed. Không có email thông báo tự động. Xóa dữ liệu thử và thông tin không cần lưu theo chính sách của anh.
- Trước khi quảng bá rộng, cân nhắc giới hạn tần suất POST /api/inquiries hoặc bổ sung Turnstile. Hiện có xác thực trường, kiểm tra nguồn yêu cầu và trường bẫy spam cơ bản.
- Mỗi lần sửa nội dung trên GitHub và commit vào main, kiểm tra bản triển khai mới ở Cloudflare. Không chạy lại SQL để cập nhật nội dung.

## Tài liệu chính thức
https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository
https://developers.cloudflare.com/pages/get-started/git-integration/
https://developers.cloudflare.com/pages/functions/bindings/
https://supabase.com/docs/guides/api/api-keys
https://supabase.com/docs/guides/database/postgres/row-level-security
