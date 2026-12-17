# Đặc tả nghiệp vụ PawCare Clinic (Hackathon 01 - Đề 01)

## 1. Mục tiêu
Hoàn thiện 3 nhóm chức năng cho `pawcare-clinic` trên Backend (Spring Boot 3 + MySQL 8) và Frontend (React + Vite), giữ nguyên các chức năng sẵn có (`GET /api/stays`, `POST /api/stays`, `GET /api/health`).

## 2. Yêu cầu chi tiết & Trường hợp biên

### 2.1. Lọc theo tên thú cưng và huỷ đơn
- `GET /api/stays?status=<STATUS>&petName=<KEYWORD>`:
  - `petName`: tìm gần đúng (chứa chuỗi con), không phân biệt hoa/thường, bỏ khoảng trắng thừa hai đầu (`trim`). Ví dụ `" milo "` tìm thấy `"Milo"`. Dùng kết hợp được với `status`.
  - `status`: chỉ chấp nhận rỗng hoặc `BOOKED`, `CANCELLED`, `COMPLETED`. Giá trị khác (ví dụ `UNKNOWN`) phải trả `400 {"error": "..."}` thay vì `500`.
- `PATCH /api/stays/{id}/cancel`:
  - Không tồn tại `{id}` → `404`.
  - `status != BOOKED` (`CANCELLED` hoặc `COMPLETED`) → `409`.
  - `status == BOOKED` → đổi thành `CANCELLED` (không xóa dòng trong MySQL), trả `200 {"stay": ...}`.
- Giao diện: thêm ô nhập tìm theo tên thú cưng (lọc cùng lúc với trạng thái) và nút `Huỷ` trên mỗi dòng đơn `BOOKED`.

### 2.2. Đổi ngày nhận chuồng có tính phí và lưu lịch sử
- `PATCH /api/stays/{id}/reschedule` nhận `{ "newDate": "YYYY-MM-DD" }`:
  - Không tồn tại `{id}` → `404`.
  - `status != BOOKED` → `409`.
  - `newDate`: đúng định dạng `YYYY-MM-DD`, là ngày lịch hợp lệ (ví dụ `2026-02-31` → `400`), khác `checkInDate` hiện tại (`==` → `400`), không trước `TODAY` (`< TODAY` → `400`).
  - `rescheduleCount >= 2` → `409`.
  - `daysBefore = ChronoUnit.DAYS.between(TODAY, stay.getCheckInDate())`:
    - `daysBefore < 0` (đã qua ngày nhận chuồng cũ) → `409`.
    - `daysBefore >= 3` → `fee = 0`.
    - `daysBefore == 1 || daysBefore == 2` → `fee = Math.round(totalPrice * 0.15)`.
    - `daysBefore == 0` → `fee = Math.round(totalPrice * 0.30)`.
  - Sức chứa ngày mới: đếm đơn `BOOKED` có `checkInDate == newDate` và cùng `kennelType` (`SMALL`/`LARGE` đếm riêng); nếu `>= 4` → `409`.
  - Thành công: cập nhật `checkInDate = newDate`, `rescheduleCount + 1`, `totalFee + fee`; lưu bản ghi mới vào bảng `reschedule_logs` (`stay_id`, `old_date`, `new_date`, `days_before`, `fee`, `created_at = TODAY`); trả `200 {"stay": ..., "fee": ..., "history": [...]}`.
- `GET /api/stays/{id}/reschedules`: trả `200 {"history": [...]}` (nếu không có `{id}` → `404`).
- Giao diện: có nút `Đổi ngày` và chỗ xem lịch sử đổi lịch của từng đơn (tải lại trang vẫn còn).

### 2.3. Hoàn tất đơn (có mã ưu đãi) và báo cáo theo ngày
- `PATCH /api/stays/{id}/complete` nhận `{ "loyaltyCode": "..." }` (có thể rỗng/`null`):
  - Không tồn tại `{id}` → `404`.
  - `status != BOOKED` → `409`.
  - `checkInDate > TODAY` (chưa tới ngày nhận chuồng) → `409`.
  - `loyaltyCode`: bỏ khoảng trắng hai đầu; nếu rỗng/null → `discount = 0`. Nếu là `"PAW10"`: yêu cầu `nights >= 2` (`nights < 2` → `400`), `discount = Math.min(100000, Math.round(totalPrice * 0.10))`. Mã khác `"PAW10"` → `400`.
  - `finalAmount = totalPrice + totalFee - discount`.
  - Lưu `discount`, `finalAmount`, `status = COMPLETED`, `completedDate = TODAY`; trả `200 {"stay": ...}`.
  - Sau khi `COMPLETED`, mọi thao tác `cancel` hoặc `reschedule` lên đơn đó đều trả `409`.
- `GET /api/reports/daily?date=YYYY-MM-DD`:
  - Thiếu `date` hoặc sai định dạng/ngày không có thật → `400`.
  - Công suất ngày `D`: số đơn `BOOKED` có `checkInDate == D` tách riêng `SMALL` và `LARGE`, kèm `available = 4 - booked` trên tổng sức chứa `4` mỗi loại.
  - Doanh thu ngày `D`: các đơn `COMPLETED` có `completedDate == D`, tính `completedCount`, `totalPrice`, `totalFee`, `totalDiscount`, `totalFinalAmount`.
- Giao diện: có thao tác `Hoàn tất` (nhập mã ưu đãi tùy chọn) và mục xem báo cáo theo ngày `D`.

## 3. Ngoài phạm vi
- Không sửa `database/init.sql` và không sửa `sample-agent.diff`.
- Không thêm tính năng đăng nhập/phân quyền, thanh toán trực tuyến hoặc quản lý danh mục loại chuồng mới.
- Không cho phép hoàn tác đơn đã `CANCELLED` hoặc `COMPLETED`.
