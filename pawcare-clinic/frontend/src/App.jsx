import { useEffect, useState } from "react";
import {
  cancelStay,
  completeStay,
  createStay,
  fetchDailyReport,
  fetchHealth,
  fetchReschedules,
  fetchStays,
  rescheduleStay,
} from "./api/staysApi";

const INITIAL_FORM = {
  petName: "",
  ownerName: "",
  kennelType: "SMALL",
  checkInDate: "2026-12-24",
  nights: 2,
};

export default function App() {
  const [today, setToday] = useState("...");
  const [stays, setStays] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [statusFilter, setStatusFilter] = useState("");
  const [petNameFilter, setPetNameFilter] = useState("");
  const [banner, setBanner] = useState(null);

  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDateInput, setNewDateInput] = useState("");

  const [completeTarget, setCompleteTarget] = useState(null);
  const [loyaltyCodeInput, setLoyaltyCodeInput] = useState("");

  const [historyStayId, setHistoryStayId] = useState(null);
  const [historyLogs, setHistoryLogs] = useState([]);

  const [reportDate, setReportDate] = useState("2026-12-20");
  const [report, setReport] = useState(null);

  async function refreshList(nextStatus = statusFilter, nextPetName = petNameFilter) {
    try {
      const [healthData, staysData] = await Promise.all([
        fetchHealth(),
        fetchStays({ status: nextStatus, petName: nextPetName }),
      ]);
      setToday(healthData.today);
      setStays(staysData.stays);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function loadReport(targetDate = reportDate) {
    try {
      const data = await fetchDailyReport(targetDate);
      setReport(data);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  useEffect(() => {
    refreshList();
    loadReport("2026-12-20");
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    try {
      const data = await createStay({ ...form, nights: Number(form.nights) });
      setBanner({ type: "ok", text: `Đã tạo đơn #${data.stay.id}` });
      setForm(INITIAL_FORM);
      await refreshList();
      await loadReport();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleCancel(id) {
    try {
      await cancelStay(id);
      setBanner({ type: "ok", text: `Đã huỷ đơn #${id}` });
      await refreshList();
      await loadReport();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleRescheduleSubmit(event) {
    event.preventDefault();
    if (!rescheduleTarget) return;
    try {
      const data = await rescheduleStay(rescheduleTarget.id, newDateInput);
      setBanner({
        type: "ok",
        text: `Đã đổi ngày đơn #${rescheduleTarget.id} sang ${data.stay.checkInDate} (phí ${data.fee.toLocaleString("vi-VN")} VND)`,
      });
      setHistoryStayId(rescheduleTarget.id);
      setHistoryLogs(data.history || []);
      setRescheduleTarget(null);
      setNewDateInput("");
      await refreshList();
      await loadReport();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleCompleteSubmit(event) {
    event.preventDefault();
    if (!completeTarget) return;
    try {
      const data = await completeStay(completeTarget.id, loyaltyCodeInput);
      setBanner({
        type: "ok",
        text: `Đã hoàn tất đơn #${completeTarget.id} (thực thu ${data.stay.finalAmount.toLocaleString("vi-VN")} VND)`,
      });
      setCompleteTarget(null);
      setLoyaltyCodeInput("");
      await refreshList();
      await loadReport();
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  async function handleViewHistory(id) {
    try {
      const data = await fetchReschedules(id);
      setHistoryStayId(id);
      setHistoryLogs(data.history || []);
    } catch (err) {
      setBanner({ type: "err", text: err.message });
    }
  }

  return (
    <div>
      <h1>PawCare - Quản lý lịch lưu trú thú cưng</h1>
      <div className="meta">Ngày hệ thống (TODAY): {today}</div>

      {banner && <div className={`banner ${banner.type}`}>{banner.text}</div>}

      <div className="card">
        <h3>Tạo đơn lưu trú mới</h3>
        <form className="form-grid" onSubmit={handleCreate}>
          <input
            placeholder="Tên thú cưng"
            value={form.petName}
            onChange={(e) => setForm({ ...form, petName: e.target.value })}
            required
          />
          <input
            placeholder="Tên chủ nuôi"
            value={form.ownerName}
            onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
            required
          />
          <select
            value={form.kennelType}
            onChange={(e) => setForm({ ...form, kennelType: e.target.value })}
          >
            <option value="SMALL">Chuồng SMALL (200.000/đêm)</option>
            <option value="LARGE">Chuồng LARGE (250.000/đêm)</option>
          </select>
          <input
            type="date"
            value={form.checkInDate}
            onChange={(e) => setForm({ ...form, checkInDate: e.target.value })}
            required
          />
          <input
            type="number"
            min="1"
            max="30"
            value={form.nights}
            onChange={(e) => setForm({ ...form, nights: e.target.value })}
            required
          />
          <button type="submit">Đặt lịch</button>
        </form>
      </div>

      <div className="card">
        <h3>Báo cáo theo ngày</h3>
        <div className="filter-row">
          <input
            type="date"
            aria-label="Ngày báo cáo"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
          />
          <button type="button" onClick={() => loadReport(reportDate)}>
            Xem báo cáo
          </button>
        </div>
        {report && (
          <div className="report-grid">
            <div className="report-box">
              <strong>Công suất ngày {report.date}</strong>
              <div>
                SMALL: {report.capacity.smallBooked} / {report.capacity.maxPerType} đã đặt (còn trống{" "}
                {report.capacity.smallAvailable})
              </div>
              <div>
                LARGE: {report.capacity.largeBooked} / {report.capacity.maxPerType} đã đặt (còn trống{" "}
                {report.capacity.largeAvailable})
              </div>
            </div>
            <div className="report-box">
              <strong>Doanh thu hoàn tất ngày {report.date}</strong>
              <div>Số đơn hoàn tất: {report.revenue.completedCount}</div>
              <div>Tổng tiền phòng: {report.revenue.totalPrice.toLocaleString("vi-VN")} VND</div>
              <div>Tổng phí đổi: {report.revenue.totalFee.toLocaleString("vi-VN")} VND</div>
              <div>Tổng giảm giá: {report.revenue.totalDiscount.toLocaleString("vi-VN")} VND</div>
              <div>Tổng thực thu: {report.revenue.totalFinalAmount.toLocaleString("vi-VN")} VND</div>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Danh sách đơn lưu trú</h3>
        <div className="filter-row">
          <input
            placeholder="Tìm tên thú cưng..."
            value={petNameFilter}
            onChange={(e) => setPetNameFilter(e.target.value)}
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="BOOKED">BOOKED</option>
            <option value="CANCELLED">CANCELLED</option>
            <option value="COMPLETED">COMPLETED</option>
          </select>
          <button type="button" onClick={() => refreshList(statusFilter, petNameFilter)}>
            Lọc
          </button>
        </div>

        {rescheduleTarget && (
          <form className="inline-panel" onSubmit={handleRescheduleSubmit}>
            <strong>
              Đổi ngày cho đơn #{rescheduleTarget.id} ({rescheduleTarget.petName}, ngày cũ{" "}
              {rescheduleTarget.checkInDate}):
            </strong>
            <input
              type="date"
              aria-label="Ngày nhận mới"
              value={newDateInput}
              onChange={(e) => setNewDateInput(e.target.value)}
              required
            />
            <button type="submit">Xác nhận đổi</button>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setRescheduleTarget(null);
                setNewDateInput("");
              }}
            >
              Đóng
            </button>
          </form>
        )}

        {completeTarget && (
          <form className="inline-panel" onSubmit={handleCompleteSubmit}>
            <strong>
              Hoàn tất đơn #{completeTarget.id} ({completeTarget.petName}):
            </strong>
            <input
              placeholder="Mã ưu đãi (VD: PAW10, bỏ trống nếu không có)"
              value={loyaltyCodeInput}
              onChange={(e) => setLoyaltyCodeInput(e.target.value)}
            />
            <button type="submit">Xác nhận hoàn tất</button>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setCompleteTarget(null);
                setLoyaltyCodeInput("");
              }}
            >
              Đóng
            </button>
          </form>
        )}

        {historyStayId !== null && (
          <div className="inline-panel">
            <strong>Lịch sử đổi lịch đơn #{historyStayId}:</strong>
            {historyLogs.length === 0 ? (
              <span> Chưa có lần đổi lịch nào.</span>
            ) : (
              <ul>
                {historyLogs.map((log) => (
                  <li key={log.id}>
                    {log.oldDate} → {log.newDate} (báo trước {log.daysBefore} ngày, phí{" "}
                    {log.fee.toLocaleString("vi-VN")} VND, thực hiện {log.createdAt})
                  </li>
                ))}
              </ul>
            )}
            <button type="button" className="secondary" onClick={() => setHistoryStayId(null)}>
              Đóng lịch sử
            </button>
          </div>
        )}

        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Thú cưng</th>
              <th>Chủ nuôi</th>
              <th>Chuồng</th>
              <th>Ngày nhận</th>
              <th>Đêm</th>
              <th>Tổng tiền</th>
              <th>Phí đổi</th>
              <th>Giảm</th>
              <th>Thực thu</th>
              <th>Lần đổi</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {stays.map((stay) => (
              <tr key={stay.id}>
                <td>{stay.id}</td>
                <td>{stay.petName}</td>
                <td>{stay.ownerName}</td>
                <td>{stay.kennelType}</td>
                <td>{stay.checkInDate}</td>
                <td>{stay.nights}</td>
                <td>{stay.totalPrice.toLocaleString("vi-VN")}</td>
                <td>{(stay.totalFee || 0).toLocaleString("vi-VN")}</td>
                <td>{(stay.discount || 0).toLocaleString("vi-VN")}</td>
                <td>{(stay.finalAmount || 0).toLocaleString("vi-VN")}</td>
                <td>{stay.rescheduleCount || 0}</td>
                <td>{stay.status}</td>
                <td className="action-cell">
                  {stay.status === "BOOKED" && (
                    <>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => {
                          setCompleteTarget(null);
                          setRescheduleTarget(stay);
                          setNewDateInput(stay.checkInDate);
                        }}
                      >
                        Đổi ngày
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTarget(null);
                          setCompleteTarget(stay);
                          setLoyaltyCodeInput("");
                        }}
                      >
                        Hoàn tất
                      </button>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => handleCancel(stay.id)}
                      >
                        Huỷ
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => handleViewHistory(stay.id)}
                  >
                    Lịch sử
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
