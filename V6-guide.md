# HT Quality Consulting V6 | Combined V5 and V6 upgrade

## Install over V4.2

1. Back up Supabase and retain the current Worker revision. For an existing 4.2 project run only supabase/05-06-contact.sql in the Supabase SQL Editor. Check for “HTQC V6 ready”. If upgrading from 4.0 or 4.1, run supabase/04-calendar.sql first. Do not rerun earlier scripts after the new migration.
2. Extract this archive and merge its contents at the root of the existing Worker repository. Include dist/contact.js, both pages, dist/admin, the Worker modules, and the existing assets. Keep your current deployment settings. Deploy the full Worker through the existing Git integration or run npx wrangler deploy in the extracted root. Do not publish the ZIP or use a static-only deployment.
3. Keep SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY, ADMIN_USER_ID, existing Turnstile settings if used, and the Resend settings ADMIN_EMAIL, MAIL_FROM and RESEND_API_KEY. Check the scheduled trigger */5 * * * *. No messaging platform API keys are required. Refresh both pages after deploying.
4. Test a quote with an email and a phone number you control. Check the method and number in Clients, accept a proposed time through Calendar, inspect the Email queue and confirm delivery in Resend. Test a new Customer chooses slot, confirm it shows no private number before booking and cancel your test calls. Check real devices before directing customers to app links.

## V5 | Contact preferences

Quote requests accept Email, Phone, WhatsApp, Zalo, Viber and Video meeting. Email remains mandatory for receipts. The four call options require the customer's phone number. Vietnamese numbers beginning with a single 0 are converted to +84. Use +country code for other countries. Format checks cannot verify account ownership or app registration.

## V6 | Calendar and client tools

- Customer chooses lets the customer select one of the four call options. Henry calls the customer. For a fixed phone or app slot, leave Henry’s number blank for the same callback workflow. If you explicitly provide your business number, whoever books that slot will receive it in their confirmation email. Avoid publishing private numbers. Only video needs a secure meeting URL.
- Calendar → Pending shows customer proposals. Check the date, method and callback number, then accept. Customer details are prefilled. For an email-only lead, agree on a method and enter it before confirming. Clients also supports manual dates for earlier requests. Public slot bookings still confirm immediately. Appointments last 30 minutes, use Vietnam time in admin, and cannot overlap.
- Overview shows your next consultation, today’s count and pending requests. Clients supports channel filters and phone search. App links open manually and depend on device support, privacy settings and installed apps. Copy the number if a link fails. No app messages are sent automatically.
- Admin email reminders are queued at future 24-hour and 1-hour milestones, or 10 minutes ahead for bookings made more than 10 and up to 60 minutes before start. Later bookings receive confirmation only. The scheduler runs every five minutes. Cancel via Calendar to suppress remaining reminders. Closing a lead does not cancel the appointment.
- Refresh for new requests. The portal loads up to 1,000 recent inquiries, 1,000 slots and 300 email jobs. Existing video reservations and their reminder jobs are retained.

## Hướng dẫn nhanh

Trên phiên bản 4.2, chạy duy nhất supabase/05-06-contact.sql trước khi triển khai toàn bộ Worker. Giữ nguyên cấu hình Supabase, Resend và lịch chạy tự động 5 phút.

Trong Lịch tư vấn → Mở lịch tư vấn, chọn Khách tự chọn để khách nhập số và chọn điện thoại, WhatsApp, Zalo hoặc Viber. Nếu chọn một hình thức cụ thể, để trống số của Henry để gọi cho khách. Nếu nhập số của Henry, người đặt lịch sẽ nhận số đó qua email. Chỉ hình thức họp video yêu cầu link HTTPS.

Vào Đề xuất chờ duyệt để kiểm tra ngày giờ và xác nhận. Trong Khách hàng, lọc theo hình thức liên hệ, mở ứng dụng hoặc sao chép số. Email nhắc lịch được gửi tự động cho quản trị viên. Việc liên hệ qua các ứng dụng do Henry chủ động thực hiện.

## Local checks

Use Node 24 with @electric-sql/pglite 0.6.4 and jsdom 31.3.0 installed for tests only. Run node tests/calendar.cjs, node tests/contacts.mjs, node tests/mail.mjs and node tests/ui.cjs. Tests use simulated contacts, no live network or email.
