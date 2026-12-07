# TickTick Lite (Electron + React + TypeScript)

Ứng dụng quản lý công việc cá nhân local-first lấy cảm hứng từ TickTick, chạy trực tiếp như một Desktop App trên Windows (hỗ trợ **Mini Sticky Note Widget** thu gọn ở góc màn hình + System Tray) và có thể mở nhanh qua Shortcut ngoài Desktop.

## Tính năng chính
- **To-Do List / Days:** `Hôm nay`, `7 ngày tới`, `Tất cả`, `Đã hoàn thành`, danh sách tùy chỉnh (`Lists`), `Subtasks`, mức ưu tiên và lặp lại (`daily`, `weekly`, `monthly`).
- **Calendar:** Xem theo **Tháng**, **Tuần**, và **Ngày** (lưới khung giờ), hỗ trợ kéo-thả task đổi ngày/giờ và click vào ô để tạo nhanh.
- **Nhắc nhở lịch (Reminders):** Kiểm tra định kỳ mỗi 15 giây, hiển thị thông báo nổi trong app (`Xong` / `Hoãn 10 phút`), phát âm chuông nhẹ và gửi **Windows Native Notification**.
- **Pomodoro Timer + White Noise (Offline):** Bộ đếm tập trung gắn với từng công việc, trộn 6 kênh âm thanh tổng hợp bằng `Web Audio API` (Mưa rơi, Sóng biển, Gió rừng, Brown/Pink/White Noise).
- **Mini Sticky Note Mode & System Tray:** Thu gọn về cửa sổ nhỏ (`330x440`) ở góc màn hình, ghim nổi (`Always on Top`), kéo di chuyển, phím tắt `Ctrl+Shift+Space`, giữ nguyên âm thanh và bộ đếm khi chuyển chế độ.

## Lệnh phát triển & cập nhật nhanh

```powershell
# Cài dependencies (1 lần đầu)
npm install

# Chạy Desktop App kèm hot-reload khi đang phát triển
npm run dev:electron

# Cập nhật bản chạy cho Desktop Shortcut sau khi sửa code
npm run build

# Chạy kiểm tra TypeScript & toàn bộ unit/UI tests
npm run typecheck
npm run test:run
```
