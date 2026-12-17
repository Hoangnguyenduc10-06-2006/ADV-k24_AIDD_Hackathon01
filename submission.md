# PHIẾU NỘP BÀI – HACKATHON 01

- **Mã đề:** 01
- **Họ và tên:** Hoàng Nguyễn Đức
- **Lớp:** ADV-k24
- **Link repository GitHub:** https://github.com/Hoangnguyenduc10-06-2006/ADV-k24_AIDD_Hackathon01
- **Hệ điều hành:** Windows
- **Phiên bản Java, Node.js:** Java 21.0.12.1 (Gradle toolchain Java 17), Node.js v22.19.0

---

## 1. Tài liệu chuẩn bị trước khi giao việc cho agent (mục 4.5)

Ghi đường dẫn các tệp quy ước dự án, đặc tả và kế hoạch trong repository (giảng viên chấm trực tiếp trên các tệp này):

```text
AGENTS.md       (quy ước dự án: lệnh chạy, cấu trúc thư mục, quy tắc đặt tên/mã lỗi/TODAY/sức chứa, điều không được làm)
docs/spec.md    (đặc tả chi tiết 4.1–4.3, trường hợp biên 400/404/409, ngoài phạm vi)
docs/plan.md    (kế hoạch 4 task: 4.1, 4.2, 4.3, ghép nối Frontend; mỗi task có danh sách file và cách kiểm)
```

---

## 2. Bằng chứng chạy thật – mục 4.1 (Lọc theo tên, huỷ đơn)

Ghi đầu vào và kết quả chạy thật: ca thành công và ca lỗi (VD: lọc `" milo "`, trạng thái `UNKNOWN`, huỷ đơn đã huỷ, huỷ đơn không tồn tại).

```shell
GET /api/stays?petName=%20milo%20
GET /api/stays?status=UNKNOWN
PATCH /api/stays/4/cancel
PATCH /api/stays/5/cancel
PATCH /api/stays/999/cancel
PATCH /api/stays/15/cancel
# Giao diện http://localhost:5173: nhập " milo " -> Lọc; bấm nút "Huỷ" trên #11 Mun
```

```text
GET /api/stays?petName=%20milo%20 -> 200: ["1:Milo:BOOKED"]
GET /api/stays?status=UNKNOWN -> 400: {"error":"Invalid status: UNKNOWN"}
PATCH /api/stays/4/cancel (CANCELLED) -> 409: {"error":"Only BOOKED stays can be cancelled"}
PATCH /api/stays/5/cancel (COMPLETED) -> 409: {"error":"Only BOOKED stays can be cancelled"}
PATCH /api/stays/999/cancel -> 404: {"error":"Stay not found"}
PATCH /api/stays/15/cancel (BOOKED) -> 200: {"stay":{"id":15,"petName":"Lu",...,"status":"CANCELLED"}}
Giao diện: lọc " milo " hiện đúng 1 dòng #1 Milo; bấm "Huỷ" trên #11 Mun -> banner "Đã huỷ đơn #11", trạng thái đổi sang CANCELLED và dòng vẫn còn trong MySQL.
```

---

## 3. Bằng chứng chạy thật – mục 4.2 (Đổi lịch và lịch sử)

Ghi các ca: phí 0, phí 15%, phí 30%, đổi quá 2 lần, ngày mới đủ chỗ, ngày mới sai, đơn đã qua ngày nhận chuồng, xem lịch sử.

```shell
PATCH /api/stays/1/reschedule {"newDate":"2026-12-27"}   # daysBefore=5 -> phí 0
PATCH /api/stays/2/reschedule {"newDate":"2026-12-29"}   # daysBefore=2 -> phí 15%
PATCH /api/stays/3/reschedule {"newDate":"2026-12-26"}   # daysBefore=0 -> phí 30%, LARGE sang ngày SMALL đã đủ 4 đơn
PATCH /api/stays/10/reschedule {"newDate":"2026-12-29"}  # rescheduleCount=2
PATCH /api/stays/11/reschedule {"newDate":"2026-12-26"}  # SMALL đủ 4 đơn (#6-#9)
PATCH /api/stays/11/reschedule {"newDate":"2026-02-31"}  # ngày không có thật
PATCH /api/stays/14/reschedule {"newDate":"2026-12-25"}  # checkInDate=2026-12-16 < TODAY
GET /api/stays/1/reschedules
# Giao diện: đổi #17 Ben sang 2026-12-29, tải lại trang (F5) và bấm "Lịch sử"
```

```text
PATCH /api/stays/1/reschedule -> 200: fee=0, checkInDate="2026-12-27", rescheduleCount=1, history=[{"id":1,"stayId":1,"oldDate":"2026-12-25","newDate":"2026-12-27","daysBefore":5,"fee":0,"createdAt":"2026-12-20"}]
PATCH /api/stays/2/reschedule -> 200: fee=90000, totalFee=90000, rescheduleCount=1, daysBefore=2
PATCH /api/stays/3/reschedule -> 200: fee=150000, totalFee=150000, rescheduleCount=1, daysBefore=0 (cho phép LARGE sang 2026-12-26 vì SMALL và LARGE đếm riêng)
PATCH /api/stays/10/reschedule -> 409: {"error":"Maximum reschedule limit (2) reached"}
PATCH /api/stays/11/reschedule (2026-12-26) -> 409: {"error":"No available kennels of this type on the new date"}
PATCH /api/stays/11/reschedule (2026-02-31) -> 400: {"error":"newDate is not a valid calendar date"}
PATCH /api/stays/14/reschedule -> 409: {"error":"Cannot reschedule a stay whose check-in date has passed"}
GET /api/stays/1/reschedules -> 200: {"history":[{"id":1,"stayId":1,"oldDate":"2026-12-25","newDate":"2026-12-27","daysBefore":5,"fee":0,"createdAt":"2026-12-20"}]}
Giao diện: sau khi tải lại trang, bấm "Lịch sử" trên #17 Ben vẫn hiện "2026-12-30 → 2026-12-29 (báo trước 10 ngày, phí 0 VND, thực hiện 2026-12-20)".
```

---

## 4. Bằng chứng chạy thật – mục 4.3 (Hoàn tất đơn và báo cáo)

Ghi các ca: hoàn tất có `PAW10`, giảm chạm mức 100.000, không nhập mã, mã sai hoặc đơn 1 đêm, đơn chưa tới ngày nhận chuồng, đổi/huỷ sau khi hoàn tất, báo cáo một ngày, báo cáo thiếu ngày.

```shell
PATCH /api/stays/16/complete {"loyaltyCode":"PAW10"}     # 2 đêm, totalPrice=400000, totalFee=60000
PATCH /api/stays/14/complete {"loyaltyCode":"PAW10"}     # 5 đêm, totalPrice=1250000 -> chạm trần 100.000
PATCH /api/stays/12/complete {}                          # không nhập mã
PATCH /api/stays/13/complete {"loyaltyCode":"PAW10"}     # 1 đêm dùng PAW10
PATCH /api/stays/20/complete {"loyaltyCode":"BADCODE"}   # mã sai
PATCH /api/stays/11/complete {}                          # checkInDate=2026-12-23 > TODAY
PATCH /api/stays/16/cancel                               # huỷ sau COMPLETED
PATCH /api/stays/16/reschedule {"newDate":"2026-12-29"}  # đổi lịch sau COMPLETED
GET /api/reports/daily?date=2026-12-19
GET /api/reports/daily
```

```text
PATCH /api/stays/16/complete (PAW10) -> 200: discount=40000, finalAmount=420000, status="COMPLETED", completedDate="2026-12-20"
PATCH /api/stays/14/complete (PAW10) -> 200: discount=100000, finalAmount=1150000, status="COMPLETED", completedDate="2026-12-20"
PATCH /api/stays/12/complete ({}) -> 200: discount=0, finalAmount=750000, status="COMPLETED", completedDate="2026-12-20"
PATCH /api/stays/13/complete (1 đêm + PAW10) -> 400: {"error":"PAW10 requires at least 2 nights"}
PATCH /api/stays/20/complete (BADCODE) -> 400: {"error":"Invalid loyaltyCode"}
PATCH /api/stays/11/complete (chưa tới ngày) -> 409: {"error":"Cannot complete stay before check-in date"}
PATCH /api/stays/16/cancel -> 409: {"error":"Only BOOKED stays can be cancelled"}
PATCH /api/stays/16/reschedule -> 409: {"error":"Only BOOKED stays can be rescheduled"}
GET /api/reports/daily?date=2026-12-19 -> 200: capacity={"maxPerType":4,"smallBooked":1,"smallAvailable":3,"largeBooked":1,"largeAvailable":3}, revenue={"completedCount":2,"totalPrice":650000,"totalFee":60000,"totalDiscount":40000,"totalFinalAmount":670000}
GET /api/reports/daily -> 400: {"error":"date must be a valid YYYY-MM-DD date"}
```

---

## 5. Phản biện mã agent – mục 4.4 (`sample-agent.diff`)

| STT | Đoạn mã lỗi | Hậu quả khi chạy thật (ví dụ bằng dữ liệu mẫu) | Cách sửa đúng |
|---|---|---|---|
| 1 | Trong `cancelStay`: xóa bỏ khối `if (stay.getStatus() != StayStatus.BOOKED) { throw new ApiException(HttpStatus.CONFLICT, "Only BOOKED stays can be cancelled"); }` | Cho phép huỷ cả đơn đã `COMPLETED` hoặc `CANCELLED` (trả `200` thay vì `409`). Ví dụ: gọi huỷ đơn `#5` (`Max`, `COMPLETED`, thực thu `500.000`) hoặc đơn `#4` (`Kiki`, `CANCELLED`) vẫn thành công và đổi thành `CANCELLED`, làm sai lệch doanh thu. | Giữ nguyên kiểm tra `if (stay.getStatus() != StayStatus.BOOKED) { throw new ApiException(HttpStatus.CONFLICT, "Only BOOKED stays can be cancelled"); }` trước khi cập nhật trạng thái. |
| 2 | Trong `rescheduleStay`: `long daysBefore = ChronoUnit.DAYS.between(stay.getCheckInDate(), newDate);` | Tính `daysBefore` từ ngày nhận cũ đến ngày mới thay vì từ `TODAY` (`2026-12-20`) đến ngày nhận cũ. Ví dụ: đơn `#14` (`Rex`, ngày nhận `2026-12-16` đã qua) nếu đổi sang `2026-12-25` ra `daysBefore = 9` nên vẫn cho đổi với phí `0` thay vì chặn `409`; đơn `#3` (`Lucky`, ngày nhận `2026-12-20 == TODAY`) đáng ra phí `30%` (`150.000`) lại bị tính phí `0`. | Đổi thành `long daysBefore = ChronoUnit.DAYS.between(today, stay.getCheckInDate());`. |
| 3 | Trong `StayRepository` và `rescheduleStay`: `long usedCapacity = stayRepository.countByCheckInDateAndStatus(newDate, StayStatus.BOOKED);` | Đếm gộp cả chuồng `SMALL` và `LARGE` thay vì đếm riêng từng loại chuồng. Ví dụ: ngày `2026-12-26` đã có 4 đơn `SMALL` (`#6`–`#9`) và 0 đơn `LARGE`; nếu đổi đơn `#3` (`Lucky`, `LARGE`) sang `2026-12-26` sẽ bị báo lỗi `409` từ chối oan dù chuồng `LARGE` ngày đó vẫn trống `4/4`. | Dùng `stayRepository.countByCheckInDateAndKennelTypeAndStatus(newDate, stay.getKennelType(), StayStatus.BOOKED)` để đếm riêng từng loại chuồng. |

---

## 6. Git, phạm vi sửa và build (mục 4.5)

Dán kết quả `git log --oneline`, `git diff --stat <commit đầu> HEAD`, `git status` và `npm run build` (trong `frontend/`). Ghi 1–2 câu nhận xét: có tệp nào bị sửa ngoài phạm vi không.

```text
=== git log --oneline (trước commit submission.md) ===
4ae2852 Implement frontend 4.1, 4.2, 4.3 UI
6553c30 Implement backend 4.1, 4.2, 4.3 and CORS PATCH
6387af7 Add AGENTS.md, spec, and implementation plan
a15e261 Initial starter-kit

=== git diff --stat a15e261 HEAD ===
 AGENTS.md                                          |  31 +++
 docs/plan.md                                       |  40 ++++
 docs/spec.md                                       |  52 ++++
 .../main/java/com/pawcare/config/CorsConfig.java   |   2 +-
 .../com/pawcare/controller/ReportController.java   |  20 ++
 .../com/pawcare/controller/StayController.java     |  34 ++-
 .../java/com/pawcare/dto/CompleteStayRequest.java  |   8 +
 .../com/pawcare/dto/RescheduleStayRequest.java     |   8 +
 .../main/java/com/pawcare/model/RescheduleLog.java |  51 ++++
 .../repository/RescheduleLogRepository.java        |   9 +
 .../com/pawcare/repository/StayRepository.java     |   2 +
 .../main/java/com/pawcare/service/StayService.java | 176 +++++++++++++-
 pawcare-clinic/frontend/src/App.jsx                | 265 ++++++++++++++++++++-
 pawcare-clinic/frontend/src/api/staysApi.js        |  47 +++-
 pawcare-clinic/frontend/src/styles.css             |  16 ++
 15 files changed, 743 insertions(+), 18 deletions(-)

=== git status ===
On branch main — working tree clean (không chứa .env, backend/build/, backend/.gradle/, frontend/node_modules/, frontend/dist/).

=== npm run build (trong pawcare-clinic/frontend) ===
vite v5.4.21 building for production...
✓ 32 modules transformed.
dist/index.html                   0.42 kB │ gzip:  0.29 kB
dist/assets/index-HUZ8Gr8Q.css    1.47 kB │ gzip:  0.60 kB
dist/assets/index-eo6Ui-UV.js   151.51 kB │ gzip: 48.42 kB
✓ built in 1.01s

Nhận xét phạm vi: Không có tệp nào bị sửa ngoài phạm vi; `sample-agent.diff`, `database/init.sql` gốc và `.env` đều được giữ nguyên/không đưa vào Git, chỉ sửa đúng các tệp tài liệu, Backend và Frontend phục vụ 4.1–4.3 (kèm bổ sung `PATCH` trong `CorsConfig.java` để trình duyệt gọi được các API `PATCH`).
```
