<?php
/**
 * api/admin_auth.php — Đăng nhập / đăng xuất / đổi mật khẩu quản trị.
 *
 * Mật khẩu quản trị được lưu dưới dạng hash trong api/data/admin_config.json
 * (không commit lên git). Tạo lần đầu bằng lệnh:
 *     php scripts/set-admin-password.php
 * hoặc đặt biến môi trường ADMIN_PASSWORD_HASH (giá trị của password_hash()).
 *
 * Không còn mật khẩu mặc định. Đăng nhập sai quá 5 lần trong 15 phút sẽ bị khóa tạm thời.
 */

require_once __DIR__ . '/auth_guard.php';
require_once __DIR__ . '/rate_limit.php';

sendAdminJsonHeaders();
startAdminSession();

const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_WINDOW_SECONDS = 15 * 60;
const MIN_PASSWORD_LENGTH = 10;

function loadAdminPasswordHash(): ?string {
    if (is_file(ADMIN_CONFIG_FILE)) {
        $cfg = json_decode((string) file_get_contents(ADMIN_CONFIG_FILE), true);
        if (is_array($cfg) && !empty($cfg['password_hash'])) {
            return $cfg['password_hash'];
        }
    }
    $envHash = getenv('ADMIN_PASSWORD_HASH');
    return $envHash ? $envHash : null;
}

function saveAdminPasswordHash(string $hash): bool {
    if (!is_dir(DATA_DIR)) {
        @mkdir(DATA_DIR, 0750, true);
    }
    $ok = @file_put_contents(
        ADMIN_CONFIG_FILE,
        json_encode(['password_hash' => $hash, 'updated_at' => date('c')], JSON_PRETTY_PRINT),
        LOCK_EX
    );
    if ($ok !== false) {
        @chmod(ADMIN_CONFIG_FILE, 0600);
    }
    return $ok !== false;
}

function jsonOut(array $data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$raw = file_get_contents('php://input');
$input = json_decode($raw ?: '', true);
if (!is_array($input)) {
    $input = $_POST;
}
$action = $input['action'] ?? ($_GET['action'] ?? 'check');

// Kiểm tra trạng thái đăng nhập (trả về CSRF token cho phiên hiện tại)
if ($action === 'check') {
    $loggedIn = isAdminLoggedIn();
    jsonOut([
        'success'    => true,
        'logged_in'  => $loggedIn,
        'user'       => $loggedIn ? ($_SESSION['admin_user'] ?? 'Admin') : null,
        'csrf_token' => $loggedIn ? adminCsrfToken() : null,
        'configured' => loadAdminPasswordHash() !== null,
    ]);
}

// Các hành động còn lại chỉ nhận POST
if ($method !== 'POST') {
    adminJsonError(405, 'Phương thức không được hỗ trợ.');
}

if ($action === 'login') {
    $retry = rateLimitRetryAfter('admin_login', LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_SECONDS);
    if ($retry > 0) {
        header('Retry-After: ' . $retry);
        adminJsonError(429, 'Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau ' . ceil($retry / 60) . ' phút.');
    }

    $password = (string) ($input['password'] ?? '');
    if ($password === '') {
        adminJsonError(400, 'Vui lòng nhập mật khẩu quản trị.');
    }

    $hash = loadAdminPasswordHash();
    if ($hash === null) {
        adminJsonError(503, 'Chưa thiết lập mật khẩu quản trị. Hãy chạy lệnh: php scripts/set-admin-password.php');
    }

    if (!password_verify($password, $hash)) {
        rateLimitHit('admin_login', LOGIN_WINDOW_SECONDS);
        usleep(300000); // làm chậm dò mật khẩu
        adminJsonError(401, 'Mật khẩu quản trị không chính xác.');
    }

    rateLimitReset('admin_login');
    session_regenerate_id(true);
    $_SESSION['admin_logged_in'] = true;
    $_SESSION['admin_user'] = 'Cao Ngọc Minh (Admin)';
    $_SESSION['login_time'] = time();
    $_SESSION['last_activity'] = time();
    unset($_SESSION['csrf_token']);

    if (password_needs_rehash($hash, PASSWORD_DEFAULT) && is_file(ADMIN_CONFIG_FILE)) {
        saveAdminPasswordHash(password_hash($password, PASSWORD_DEFAULT));
    }

    jsonOut([
        'success'    => true,
        'message'    => 'Đăng nhập trang quản trị thành công!',
        'user'       => $_SESSION['admin_user'],
        'csrf_token' => adminCsrfToken(),
    ]);
}

if ($action === 'logout') {
    if (isAdminLoggedIn()) {
        verifyAdminCsrf();
    }
    destroyAdminSession();
    jsonOut(['success' => true, 'message' => 'Đã đăng xuất an toàn.']);
}

if ($action === 'change_password') {
    requireAdmin();

    $currentPass = (string) ($input['current_password'] ?? '');
    $newPass = (string) ($input['new_password'] ?? '');

    if (mb_strlen($newPass) < MIN_PASSWORD_LENGTH) {
        adminJsonError(400, 'Mật khẩu mới phải có ít nhất ' . MIN_PASSWORD_LENGTH . ' ký tự.');
    }

    $hash = loadAdminPasswordHash();
    if ($hash === null || !password_verify($currentPass, $hash)) {
        adminJsonError(400, 'Mật khẩu hiện tại không đúng.');
    }

    if (!saveAdminPasswordHash(password_hash($newPass, PASSWORD_DEFAULT))) {
        adminJsonError(500, 'Không ghi được file cấu hình mật khẩu. Kiểm tra quyền ghi thư mục api/data/.');
    }

    session_regenerate_id(true);
    jsonOut(['success' => true, 'message' => 'Đã thay đổi mật khẩu quản trị thành công!']);
}

adminJsonError(400, 'Hành động không hợp lệ.');
