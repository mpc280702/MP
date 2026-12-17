<?php
declare(strict_types=1);

/**
 * scripts/set-admin-password.php — Đặt (hoặc đặt lại) mật khẩu quản trị.
 *
 * Chạy từ dòng lệnh trong thư mục dự án:
 *     php scripts/set-admin-password.php
 * (XAMPP trên Windows: C:\xampp\php\php.exe scripts\set-admin-password.php)
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/../api/config.php';

function promptHidden(string $label): string {
    echo $label;
    if (DIRECTORY_SEPARATOR === '/') {
        system('stty -echo');
        $value = rtrim((string) fgets(STDIN), "\r\n");
        system('stty echo');
        echo PHP_EOL;
        return $value;
    }
    // Windows: không ẩn được ký tự trong console mặc định
    return rtrim((string) fgets(STDIN), "\r\n");
}

$pass = promptHidden('Nhập mật khẩu quản trị mới (tối thiểu 10 ký tự): ');
if (mb_strlen($pass) < 10) {
    fwrite(STDERR, "Mật khẩu quá ngắn.\n");
    exit(1);
}
$confirm = promptHidden('Nhập lại mật khẩu: ');
if (!hash_equals($pass, $confirm)) {
    fwrite(STDERR, "Hai lần nhập không khớp.\n");
    exit(1);
}

if (!is_dir(DATA_DIR)) {
    mkdir(DATA_DIR, 0750, true);
}
$ok = file_put_contents(
    ADMIN_CONFIG_FILE,
    json_encode(['password_hash' => password_hash($pass, PASSWORD_DEFAULT), 'updated_at' => date('c')], JSON_PRETTY_PRINT),
    LOCK_EX
);
if ($ok === false) {
    fwrite(STDERR, "Không ghi được " . ADMIN_CONFIG_FILE . "\n");
    exit(1);
}
@chmod(ADMIN_CONFIG_FILE, 0600);
echo "Đã lưu mật khẩu quản trị vào " . ADMIN_CONFIG_FILE . PHP_EOL;
