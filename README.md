# CAO NGỌC MINH — Graphic Designer Portfolio

Website portfolio cá nhân cao cấp dành cho **Cao Ngọc Minh (Graphic Designer & Digital Creator)**, được xây dựng với phong cách thiết kế hiện đại, typography táo bạo, dark mode sang trọng và tương tác mượt mà.

---

## 📁 Cấu trúc Thư mục Dự án

```text
MP/
│
├── index.html                       # Trang chủ (Home) - Hero, Selected Work Preview, About & CTA
├── 404.html                         # Trang báo lỗi 404 tùy biến chuyên nghiệp
├── robots.txt                       # Tệp chỉ mục công cụ tìm kiếm
├── sitemap.xml                      # Sơ đồ trang web hỗ trợ SEO
│
├── pages/                           # Thư mục các trang chức năng & Case Studies
│   ├── selected-work.html           # Bộ sưu tập dự án với bộ lọc phân loại tương tác (Filter)
│   ├── case-study-vortex.html       # Case study chi tiết dự án Vortex Kinetic Identity
│   ├── case-study-net-que.html      # Case study dự án Nét Quê F&B Branding
│   ├── case-study-lamee.html        # Case study dự án La Mée Paris
│   ├── case-study-portfolio.html    # Case study tổng thể quy trình thiết kế Portfolio
│   ├── about.html                   # Giới thiệu bản thân, kỹ năng, kinh nghiệm & triết lý thiết kế
│   ├── contact.html                 # Liên hệ, form đặt lịch phỏng vấn & đồng hồ múi giờ thời gian thực
│   └── privacy-security.html        # Chính sách bảo mật dữ liệu, thỏa thuận NDA & bản quyền tác phẩm
│
├── css/                             # Định kiểu giao diện toàn cục
│   ├── tokens.css                   # Hệ thống Design Tokens (Màu sắc, Typography, Spacing)
│   ├── components.css               # Định dạng các component (Buttons, Cards, Badges)
│   └── main.css                     # Custom scrollbar, animations, glassmorphism & utilities
│
├── js/                              # JavaScript (ES module, nạp bằng <script type="module">)
│   ├── lib/dom.js                   # Tiện ích dùng chung: escapeHtml, onReady, apiUrl
│   ├── lib/projects.js              # Đọc/đồng bộ dự án do quản trị viên thêm
│   ├── main.js                      # Hiệu ứng, điều hướng, dự án mới trên trang chủ
│   ├── filter.js                    # Trang Dự Án: lọc, xem nhanh (data-filter, data-project-modal)
│   └── contact.js                   # Form liên hệ: kiểm tra, bẫy Honeypot, gửi tới api/contact.php
│
├── api/                             # Backend PHP 8.1+ (strict_types) cho XAMPP/Apache
│   ├── http.php                     # Hàm JSON dùng chung (readJsonBody, jsonResponse, jsonError)
│   ├── config.php, db.php           # Cấu hình, kết nối MySQL và cấu trúc bảng
│   ├── auth_guard.php, admin_auth.php # Phiên đăng nhập quản trị, CSRF, đổi mật khẩu
│   ├── contact.php, projects.php, messages.php, backup.php, system_info.php
│   ├── data/                        # Dữ liệu riêng (mật khẩu, tin nhắn) — không commit, bị chặn truy cập web
│   └── vendor/                      # PHPMailer (khai báo trong composer.json)
│
├── admin/                           # Trang quản trị (cần PHP, đăng nhập)
│
├── assets/                          # Tài nguyên hình ảnh & tài liệu
│   ├── images/                      # Ảnh chụp màn hình, ảnh dự án & mockup giao diện
│   └── docs/                        # Tài liệu hướng dẫn thiết kế & chiến lược
│       ├── DESIGN.md                # Design System Reference
│       └── portfolio_strategy_hieu_designer.txt # Tài liệu chiến lược phát triển
│
├── scripts/                         # Kịch bản tự động hóa và tiện ích
│   ├── start-server.bat             # Script chạy server và tự mở trình duyệt
│   ├── push-to-github.bat           # Script tự động xác thực và đẩy code lên GitHub
│   ├── set-admin-password.php       # Đặt mật khẩu quản trị
│   ├── test_api_suite.php           # Kiểm thử form liên hệ: php scripts/test_api_suite.php [URL]
│   └── validate-site.js             # Kiểm tra liên kết và dữ liệu cấu trúc (npm run check)
│
├── server.js                        # Máy chủ Node.js chạy thử: security headers, gzip, cache, rate limit cho API
├── package.json                     # npm scripts: start, build, check (Node >= 20)
├── composer.json                    # Phụ thuộc PHP (PHPMailer)
├── start.bat                        # Phím tắt khởi động nhanh 1-click
└── README.md                        # Tài liệu hướng dẫn dự án
```

---

## 🚀 Cách Chạy & Xem Website

1. **Khởi động bằng 1 cú nhấp (Khuyến nghị trên Windows)**:
   - Nhấp đúp vào tệp `start.bat` ở thư mục gốc.

2. **Khởi động bằng Node.js / npm**:
   ```bash
   npm start
   # hoặc: node server.js
   ```
   Sau đó truy cập: `http://localhost:3000`

3. **Mở trực tiếp trong trình duyệt**:
   - Nhấp đúp vào tệp `index.html` trong thư mục gốc.

---

## 🛡️ Hệ Thống Bảo Mật Toàn Diện (Security Suite)
- **Chính Sách Bảo Mật & Bản Quyền (`pages/privacy-security.html`)**: Minh bạch hóa thu thập dữ liệu, cam kết thỏa thuận bảo mật NDA cho dự án doanh nghiệp, bảo hộ bản quyền tác phẩm sáng tạo của Designer.
- **OWASP Security Headers**: Tích hợp Content-Security-Policy (CSP), X-Frame-Options (Clickjacking defense), X-Content-Type-Options (MIME-sniffing defense), Referrer-Policy, Permissions-Policy.
- **Chống Path Traversal**: Kiểm soát chặt chẽ đường dẫn tệp tuyệt đối trong `server.js` ngăn chặn truy cập trái phép tệp hệ thống.
- **Form Security & Chống Spam**:
  - Tích hợp trường ẩn **Honeypot Trap** để phát hiện và ngăn chặn bot spam tự động.
  - Bộ lọc **XSS Sanitization & Escaping** cho tất cả dữ liệu người dùng nhập.
  - Cơ chế **Cooldown Rate Limiting** ngăn chặn gửi form liên tục (chống DoS / flooding).
- **In-Memory Server Rate Limiting**: Hạn chế số lượng request bất thường theo IP.

---

## 🎨 Điểm Nổi Bật Về Thiết Kế (UI/UX)
- **Design Tokens**: Đồng bộ chuẩn màu Dark Theme (`#05261F`), màu nhấn Primary (`#00DF89`), Accent Lime (`#A3E635`).
- **Typography cao cấp**: Sử dụng bộ font Roboto và Google Material Symbols Icons sắc nét.
- **Responsive 100%**: Tối ưu hiển thị hoàn hảo trên Desktop, Tablet và Mobile.


---

## 🔐 Trang Quản Trị (Admin) — Thiết lập bắt buộc

Trang quản trị (`/admin/`) và các API quản trị (`api/messages.php`, `api/backup.php`, `api/system_info.php`, thao tác ghi/xóa của `api/projects.php`) **chỉ hoạt động khi đã đăng nhập** và chỉ chạy trên máy chủ PHP (XAMPP). GitHub Pages chỉ phục vụ phần website tĩnh.

1. Đặt mật khẩu quản trị lần đầu (không còn mật khẩu mặc định):
   ```bash
   php scripts/set-admin-password.php
   # Windows/XAMPP: C:\xampp\php\php.exe scripts\set-admin-password.php
   ```
   Hash mật khẩu được lưu trong `api/data/admin_config.json` (không commit lên git). Có thể dùng biến môi trường `ADMIN_PASSWORD_HASH` thay thế.
2. Mở `http://localhost/<thu-muc>/admin/login.html` để đăng nhập.
3. Bảo mật đi kèm: phiên đăng nhập cookie `HttpOnly` + `SameSite=Strict`, chống CSRF bằng header `X-CSRF-Token`, khóa tạm 15 phút sau 5 lần nhập sai, phiên hết hạn sau 2 giờ không hoạt động.
4. Dữ liệu riêng tư (`messages.json`, giới hạn tần suất, hash mật khẩu) nằm trong `api/data/`, bị chặn truy cập HTTP bằng `.htaccess`.
5. Chạy chuyển đổi dữ liệu chỉ từ dòng lệnh: `php api/migrate.php`.
