<?php
/**
 * api/auth_guard.php — Phiên đăng nhập quản trị, kiểm tra quyền và chống CSRF.
 *
 * Mọi API quản trị phải gọi requireAdmin() trước khi xử lý.
 */

require_once __DIR__ . '/config.php';

const ADMIN_SESSION_TTL = 2 * 60 * 60; // 2 giờ không hoạt động thì hết phiên

function startAdminSession(): void {
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $secure = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
    session_name('MP_ADMIN_SESSION');
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => '/',
        'secure'   => $secure,
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    ini_set('session.use_strict_mode', '1');
    session_start();
}

function destroyAdminSession(): void {
    startAdminSession();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires'  => time() - 42000,
            'path'     => $p['path'],
            'secure'   => $p['secure'],
            'httponly' => $p['httponly'],
            'samesite' => $p['samesite'] ?? 'Strict',
        ]);
    }
    session_destroy();
}

function isAdminLoggedIn(): bool {
    startAdminSession();
    if (empty($_SESSION['admin_logged_in']) || $_SESSION['admin_logged_in'] !== true) {
        return false;
    }
    $last = (int) ($_SESSION['last_activity'] ?? 0);
    if (time() - $last > ADMIN_SESSION_TTL) {
        destroyAdminSession();
        return false;
    }
    $_SESSION['last_activity'] = time();
    return true;
}

function adminCsrfToken(): string {
    startAdminSession();
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function sendAdminJsonHeaders(): void {
    header('Content-Type: application/json; charset=UTF-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
}

function adminJsonError(int $code, string $message): void {
    http_response_code($code);
    if (!headers_sent()) {
        sendAdminJsonHeaders();
    }
    echo json_encode(['success' => false, 'error' => $message, 'message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

/**
 * Kiểm tra header X-CSRF-Token cho các request thay đổi dữ liệu.
 */
function verifyAdminCsrf(): void {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (in_array($method, ['GET', 'HEAD'], true)) {
        return;
    }
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $expected = $_SESSION['csrf_token'] ?? '';
    if ($expected === '' || !is_string($sent) || !hash_equals($expected, $sent)) {
        adminJsonError(403, 'Phiên làm việc không hợp lệ (CSRF). Vui lòng tải lại trang.');
    }
}

/**
 * Chặn request nếu chưa đăng nhập quản trị; với request thay đổi dữ liệu thì kiểm tra thêm CSRF.
 */
function requireAdmin(): void {
    if (!isAdminLoggedIn()) {
        adminJsonError(401, 'Bạn cần đăng nhập quản trị để thực hiện thao tác này.');
    }
    verifyAdminCsrf();
}
