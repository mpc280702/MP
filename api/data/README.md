Thư mục này chứa dữ liệu riêng tư do server tạo ra (không commit lên git):

- `admin_config.json` — hash mật khẩu quản trị (tạo bằng `php scripts/set-admin-password.php`)
- `messages.json` — bản sao lưu tin nhắn liên hệ
- `rate_limits.json` — bộ đếm giới hạn đăng nhập / gửi form

Truy cập HTTP vào thư mục này bị chặn bởi `.htaccess`.
