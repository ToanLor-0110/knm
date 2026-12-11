# Nhóm 06 (ba sáu sáu bảy · 3667) — Thùng Rác AI Phân Loại Thông Minh

Website giới thiệu **Nhóm 06** và sản phẩm **Thùng Rác AI Phân Loại Thông Minh** cho đồ án cuối kỳ môn **Kỹ năng mềm (HK1-2627)** — Lớp **26C01**, Khoa Công nghệ Thông tin (`fit@hcmus`), Trường Đại học Khoa học tự nhiên, Đại học Quốc gia Thành phố Hồ Chí Minh.

- **Giảng viên hướng dẫn:** Thầy Đặng Hoài Thương & Cô Lê Nguyễn Tường Nhi
- **Thời gian thực hiện dự án:** 15/10/2026 – 03/12/2026 (50 ngày)
- **Thành viên Nhóm 06:**
  - **26127377 — Đỗ Thị Nam Phương** (Nhóm trưởng · Mua thiết bị, Poster, Kịch bản & Phân vai)
  - **26127493 — Vũ Minh Tuấn** (Website, Prototype, Poster & Thu âm)
  - **26127469 — Phan Gia Toàn** (Website, Prototype, Poster & Dựng video)
  - **26127217 — Đào Nguyễn Anh Khoa** (Prototype, Poster, Kịch bản phân cảnh & Thu âm)
  - **26127038 — Hồ Gia Bảo** (Mua thiết bị, Prototype & Quay thực tế)

---

## Tính năng & Cấu trúc trang

Website sử dụng kiến trúc đa trang (`HashRouter` — tương thích triển khai tĩnh trên GitHub Pages, Vercel, Netlify):

- **`/#/` (Trang chủ):** Tổng quan Nhóm 06, số liệu thực trạng rác thải 2025 (`72.341 tấn/ngày`, `~60% chôn lấp`), thanh khám phá cấu trúc 3 ngăn tách biệt (**Hữu cơ – Tái chế – Rác còn lại**) & cơ chế an toàn AI, poster sản phẩm và thư viện minh chứng hoạt động.
- **`/#/thanh-vien` & `/#/thanh-vien/:id` (Thành viên):** Danh sách 5 thành viên, bảng ma trận đóng góp và trang hồ sơ chi tiết riêng cho từng thành viên.
- **`/#/san-pham` (Sản phẩm & Demo AI):**
  - **Bộ mô phỏng quy trình 3 bước (`#mo-phong`):** Chọn 1 trong 8 mẫu rác thực tế (bao gồm ca ngoại lệ như Pin AA nguy hại và túi rác đen kín) → Camera AI phân tích & hiển thị độ tin cậy (%) → nắp ngăn tương ứng bật mở, loa đọc hướng dẫn tiếng Việt và màn hình OLED tạo mã QR đếm ngược 10 giây tích điểm thưởng.
  - **Chế độ thu gom (Bàn phím mật mã):** Nhập mật mã thử nghiệm `3667` để mở khóa và đặt lại mức đầy 3 ngăn về `0%`.
- **`/#/hoat-dong` (Hoạt động & Tiến độ):** Lộ trình 5 giai đoạn lọc theo từng thành viên (từ Biểu đồ Gantt & Cuốn báo cáo), tóm tắt 3 buổi họp tuần kèm nút xem/tải trực tiếp file PDF biên bản và thư viện ảnh minh chứng vẽ mindmap.
- **`/#/hop-dong` (Hợp đồng & Quy tắc):** Khung hợp đồng thành lập nhóm, quy tắc làm việc, kế hoạch giao tiếp và vị trí gắn kho Google Drive chia sẻ tài nguyên.

---

## Công nghệ sử dụng

- **React 19** + **TypeScript**
- **Vite 7** (`base: './'`)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router DOM v7** (`HashRouter`)
- **Lucide React**

---

## Cài đặt và chạy trên máy

Yêu cầu **Node.js >= 20** (khuyến nghị Node 22+):

```bash
# Cài đặt thư viện
npm install

# Chạy chế độ phát triển (development)
npm run dev

# Kiểm tra TypeScript và đóng gói production
npm run build

# Xem trước bản production
npm run preview
```

---

## Cấu trúc thư mục

```text
web/
├── index.html
├── package.json
├── vite.config.ts
├── public/
│   ├── assets/        # Logo, ảnh sản phẩm, poster, ảnh họp tuần & mindmap
│   └── docs/          # 3 file PDF biên bản họp tuần & Cuốn báo cáo PDF
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── index.css
    ├── styles/tokens.css
    ├── data/projectData.ts        # Tập trung toàn bộ dữ liệu nhóm, thành viên, tiến độ & link nhúng
    ├── hooks/useReveal.ts
    ├── components/
    │   ├── Navbar.tsx
    │   ├── Footer.tsx
    │   ├── ScrollToTop.tsx
    │   └── SmartBinSimulator.tsx
    └── pages/
        ├── HomePage.tsx
        ├── MembersPage.tsx
        ├── MemberDetailPage.tsx
        ├── ProductPage.tsx
        ├── ActivitiesPage.tsx
        └── ContractPage.tsx
```

---

## Cập nhật dữ liệu & tài nguyên bổ sung

Chỉnh sửa trực tiếp trong `src/data/projectData.ts`:
- **Ảnh chân dung thành viên:** Thêm ảnh vào `public/assets/` và điền đường dẫn vào trường `avatarUrl` của từng thành viên trong `TEAM_MEMBERS`.
- **Video giới thiệu & Google Drive:** Điền URL vào `SITE_CONFIG.youtubeEmbedUrl` (hỗ trợ `watch?v=...`, `youtu.be/...` hoặc `embed/...`) và `SITE_CONFIG.signedContractDriveUrl`.
