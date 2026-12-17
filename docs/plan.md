# Kế hoạch triển khai PawCare Clinic (`docs/plan.md`)

## Task 1: Mục 4.1 — Lọc theo tên thú cưng, sửa lỗi status 400 và huỷ đơn
- **Files:** `StayRepository.java`, `StayService.java`, `StayController.java`
- **Các bước:**
  1. Sửa `listStays(status, petName)` trong `StayService`: bắt `IllegalArgumentException` khi `StayStatus.valueOf(...)` để ném `ApiException(400, ...)`, lọc gần đúng `petName` (`trim().toLowerCase()`).
  2. Thêm `cancelStay(id)` trong `StayService` và `PATCH /api/stays/{id}/cancel` trong `StayController` (`404` nếu không thấy, `409` nếu không phải `BOOKED`, `200` trả `{"stay": ...}`).
- **Cách kiểm:**
  - `GET /api/stays?petName=%20milo%20` trả đơn `Milo`.
  - `GET /api/stays?status=UNKNOWN` trả `400`.
  - `PATCH /api/stays/4/cancel` (đơn `CANCELLED`) trả `409`; `PATCH /api/stays/999/cancel` trả `404`; `PATCH /api/stays/1/cancel` trả `200` với `status = CANCELLED`.

## Task 2: Mục 4.2 — Bảng lịch sử `reschedule_logs` và API đổi ngày nhận chuồng
- **Files:** `RescheduleLog.java`, `RescheduleLogRepository.java`, `RescheduleStayRequest.java`, `StayRepository.java`, `StayService.java`, `StayController.java`
- **Các bước:**
  1. Tạo entity `RescheduleLog` ánh xạ bảng `reschedule_logs` và `RescheduleLogRepository`.
  2. Cài `rescheduleStay(id, newDate)` tính `daysBefore = ChronoUnit.DAYS.between(TODAY, stay.getCheckInDate())`, kiểm tra sức chứa theo `(newDate, kennelType, BOOKED)`, tính phí `0` / `15%` / `30%`, lưu `RescheduleLog` và trả `{"stay", "fee", "history"}`.
  3. Thêm `PATCH /api/stays/{id}/reschedule` và `GET /api/stays/{id}/reschedules`.
- **Cách kiểm:**
  - Kiểm tra phí 0 (`>= 3` ngày), phí 15% (`1–2` ngày), phí 30% (`0` ngày).
  - Kiểm tra `409` khi quá 2 lần (đơn #10), ngày mới đủ 4 đơn cùng loại chuồng (đơn #6–#9 ngày `2026-12-26` `SMALL`), hoặc đơn đã qua ngày nhận (đơn #14 `2026-12-16`).
  - Kiểm tra `400` khi `newDate` là `2026-02-31` hoặc `< TODAY` hoặc trùng ngày cũ.

## Task 3: Mục 4.3 — Hoàn tất đơn (mã `PAW10`) và API báo cáo theo ngày
- **Files:** `CompleteStayRequest.java`, `StayRepository.java`, `StayService.java`, `StayController.java`, `ReportController.java`
- **Các bước:**
  1. Cài `completeStay(id, request)` kiểm tra `BOOKED`, `checkInDate <= TODAY`, mã `PAW10` (chỉ áp dụng `nights >= 2`, giảm `10%` tối đa `100000`), tính `finalAmount = totalPrice + totalFee - discount`, cập nhật `COMPLETED` và `completedDate = TODAY`.
  2. Tạo `getDailyReport(rawDate)` và `GET /api/reports/daily?date=YYYY-MM-DD` trả công suất (`SMALL`, `LARGE` trên 4 chỗ mỗi loại) và doanh thu (`completedCount`, `totalPrice`, `totalFee`, `totalDiscount`, `totalFinalAmount`).
- **Cách kiểm:**
  - Kiểm tra `PAW10` đơn 2+ đêm, giảm chạm trần `100.000`, không mã, mã sai / `PAW10` 1 đêm (`400`), chưa tới ngày (`409`), sau `COMPLETED` không huỷ/đổi lịch được (`409`).
  - Kiểm tra `GET /api/reports/daily?date=2026-12-19` và thiếu/sai ngày (`400`).

## Task 4: Giao diện React (`frontend/`) và kiểm thử ghép nối
- **Files:** `frontend/src/api/staysApi.js`, `frontend/src/App.jsx`, `frontend/src/styles.css`
- **Các bước:**
  1. Cập nhật `staysApi.js` thêm các hàm gọi `cancelStay`, `rescheduleStay`, `fetchReschedules`, `completeStay`, `fetchDailyReport` và hỗ trợ `petName` trong `fetchStays`.
  2. Cập nhật `App.jsx` thêm ô tìm tên, nút `Huỷ`, `Đổi ngày`, `Xem lịch sử`, `Hoàn tất` (kèm ô nhập mã ưu đãi), và khu vực `Báo cáo theo ngày`.
- **Cách kiểm:**
  - Chạy `npm run build` ở `frontend/` không lỗi.
  - Chạy Backend (`.\gradlew.bat bootRun`) + Frontend (`npm run dev`), thao tác trực tiếp toàn bộ 4.1–4.3 trên trình duyệt, tải lại trang kiểm dữ liệu bền vững trong MySQL và không có lỗi Console.
