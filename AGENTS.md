# Quy ước dự án PawCare Clinic (`pawcare-clinic`)

## Lệnh
- Chạy Backend (từ `pawcare-clinic/backend`): `.\gradlew.bat bootRun` (cổng `8080`, kiểm `GET http://localhost:8080/api/health` trả `{"ok":true,"today":"2026-12-20"}`)
- Chạy Frontend (từ `pawcare-clinic/frontend`): `npm run dev` (cổng `5173`)
- Build Frontend (từ `pawcare-clinic/frontend`): `npm run build`
- Nạp lại CSDL mẫu (dừng Backend trước): chạy `pawcare-clinic/database/init.sql` vào MySQL `pawcare_db`

## Cấu trúc thư mục
- `pawcare-clinic/backend/src/main/java/com/pawcare/model/`: Entity JPA (`Stay`, `KennelType`, `StayStatus`, `RescheduleLog`)
- `pawcare-clinic/backend/src/main/java/com/pawcare/repository/`: Spring Data JPA (`StayRepository`, `RescheduleLogRepository`)
- `pawcare-clinic/backend/src/main/java/com/pawcare/service/`: Nghiệp vụ (`StayService`)
- `pawcare-clinic/backend/src/main/java/com/pawcare/controller/`: REST API (`StayController`, `HealthController`)
- `pawcare-clinic/frontend/src/api/staysApi.js`: gọi API tới `/api/...`
- `pawcare-clinic/frontend/src/App.jsx`: giao diện React chính

## Quy ước code
- Tên tệp, lớp, biến, hàm, bảng, cột mới đặt bằng tiếng Anh có nghĩa (ví dụ `reschedule_logs`, `RescheduleLog`, `rescheduleStay`).
- Ngày hệ thống `TODAY` đọc từ `pawcare.today` (`PAWCARE_TODAY=2026-12-20` trong `.env`), không hardcode khác giá trị này.
- Giá chuồng: `SMALL` = `200000` VND/đêm, `LARGE` = `250000` VND/đêm.
- Sức chứa: mỗi loại chuồng (`SMALL`, `LARGE` đếm riêng) tối đa `4` đơn `BOOKED` trong cùng `checkInDate`.
- Phí đổi lịch và giảm giá tính theo phần trăm được làm tròn đến đồng (`Math.round`).
- Mọi lỗi trả về dạng `{"error": "..."}` qua `ApiException`: `400` (dữ liệu sai), `404` (không tìm thấy), `409` (vi phạm trạng thái hoặc quy tắc nghiệp vụ).
- Không xóa dòng trong bảng `stays` khi huỷ đơn; chỉ đổi `status = CANCELLED`.
- Bảng lịch sử đổi lịch `reschedule_logs` được JPA tự tạo/cập nhật (`spring.jpa.hibernate.ddl-auto=update`) để khi chạy lại `database/init.sql` gốc và bật Backend vẫn chạy được ngay.

## Không được làm
- Không sửa `sample-agent.diff`, không sửa `database/init.sql` gốc để tránh lệch dữ liệu chuẩn khi chấm.
- Không sửa `PAWCARE_TODAY` trong `.env`.
- Không commit `.env`, `backend/build/`, `backend/.gradle/`, `frontend/node_modules/`, `frontend/dist/`.
- Không làm hỏng các chức năng có sẵn (`GET /api/stays`, `POST /api/stays`, `GET /api/health`).
