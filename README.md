# HT Quality Consulting 4.2

## Upgrade from 4.0 or 4.1

1. Back up the existing Supabase project and keep the previous Worker revision handy. In the same project, run only supabase/04-calendar.sql in SQL Editor. Look for “HT calendar ready”. Earlier installations need the V4 tables first. See V4-setup.md for the original setup.
2. Deploy this folder from the root of the existing Cloudflare Worker repository, including dist/admin, static assets, all root modules and wrangler.jsonc. Use the existing Git integration or run npx wrangler deploy from the extracted directory. Keep the current Worker name, domain, environment settings and secrets. Do not upload the ZIP itself to GitHub.
3. Check the existing SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY and ADMIN_USER_ID. Verify ADMIN_EMAIL, MAIL_FROM and RESEND_API_KEY in production. Use a verified sender. Check the scheduled trigger */5 * * * *. Emails can arrive several minutes after their scheduled time. The portal can be closed.
4. Refresh /admin/ and the public page. Submit a test proposal with an address you control. In Calendar, review the pending time, add a private HTTPS meeting URL with a path and choose Accept schedule. Check the selected day and Email queue. Confirm delivery in Resend. Cancel the test appointment and verify remaining reminders are skipped.

## Scheduling

The calendar uses Vietnam time (UTC+7). Customers can propose a time in their own zone. A proposal does not block availability until accepted. Acceptance confirms a 30-minute call, reuses an exact open slot when available and prevents overlaps. For another pending request at the same time, contact the customer and close the request in Clients. An old text-only request needs its agreed date and time entered in Clients before acceptance. Closing an inquiry does not cancel a booked call. Use Cancel in Calendar.

The existing public slots still book immediately. Both new bookings and accepted proposals queue confirmation for the customer and admin. The admin alone receives reminders at future 24-hour and 1-hour milestones. Calls booked more than 10 minutes and up to 60 minutes ahead get one 10-minute reminder. At 10 minutes or less, only confirmation is queued. Existing confirmed appointments are unchanged. No prior reminders are backfilled. The dashboard loads the latest 1,000 inquiries and 1,000 slots ordered by start time. Refresh to load new requests.

## Kiểm tra sau khi nâng cấp

Chạy supabase/04-calendar.sql trên dự án V4 hiện tại, sau đó triển khai Worker và kiểm tra cấu hình email cùng lịch chạy mỗi 5 phút. Vào Quản trị → Lịch tư vấn → Đề xuất chờ duyệt. Kiểm tra giờ Việt Nam, nhập link họp riêng rồi chọn Chấp nhận lịch. Với đề xuất cũ lưu trong tin nhắn, vào Khách hàng để nhập ngày giờ đã thống nhất. Mở Email để xem thư chờ gửi. Khi cần hủy, chọn Hủy tại Lịch tư vấn.

## Local tests

With Node 24, install @electric-sql/pglite@0.6.4 and jsdom@31.3.0 locally for tests only. Run node tests/calendar.cjs, node tests/ui.cjs and node tests/mail.mjs. Tests use local fixtures and send no mail.
