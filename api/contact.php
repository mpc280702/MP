<?php
declare(strict_types=1);

/**
 * api/contact.php — Nhận form liên hệ: kiểm tra dữ liệu, lưu MySQL (+ bản sao JSON), gửi email.
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/http.php';
require_once __DIR__ . '/mailer.php';
require_once __DIR__ . '/rate_limit.php';

const CONTACT_RATE_LIMIT = 5;          // lần gửi
const CONTACT_RATE_WINDOW = 600;       // trong 10 phút, mỗi IP
const CONTACT_BACKUP_LIMIT = 1000;     // số tin giữ lại trong file sao lưu

handleCors();

if (requestMethod() !== 'POST') {
    jsonError(405, 'Phương thức không được hỗ trợ. Vui lòng dùng POST.');
}

$input = readJsonBody();

// Bẫy bot: trường ẩn có giá trị thì giả vờ thành công và không lưu gì.
if (inputString($input, 'hp_check', 'honeypot', '_gotcha') !== '') {
    jsonResponse(['success' => true, 'message' => 'Gửi liên hệ thành công.']);
}

$retryAfter = rateLimitRetryAfter('contact_form', CONTACT_RATE_LIMIT, CONTACT_RATE_WINDOW);
if ($retryAfter > 0) {
    header('Retry-After: ' . $retryAfter);
    jsonError(429, 'Bạn đã gửi quá nhiều lần. Vui lòng thử lại sau ít phút.');
}

/**
 * Bỏ ký tự điều khiển (giữ xuống dòng cho nội dung nhiều dòng).
 * Dữ liệu được lưu nguyên bản và chỉ escape khi hiển thị, tránh mã hóa hai lần.
 */
function cleanText(string $value, bool $multiline = false): string
{
    $pattern = $multiline ? '/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u' : '/[\x00-\x1F\x7F]/u';
    return trim((string) preg_replace($pattern, '', $value));
}

$name = cleanText(inputString($input, 'name', 'Họ và tên'));
$email = inputString($input, 'email', 'Email', 'Email người gửi');
$purpose = cleanText(inputString($input, 'purpose', 'Mục đích', 'Mục đích hợp tác')) ?: 'Liên hệ trao đổi';
$message = cleanText(inputString($input, 'message', 'Lời nhắn', 'Nội dung lời nhắn'), true);

$error = match (true) {
    mb_strlen($name) < 2 || mb_strlen($name) > 120
        => 'Vui lòng nhập họ và tên hợp lệ (từ 2 - 120 ký tự).',
    !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 180
        => 'Địa chỉ Email không hợp lệ.',
    mb_strlen($purpose) > 180
        => 'Mục đích liên hệ quá dài.',
    mb_strlen($message) < 5 || mb_strlen($message) > 5000
        => 'Vui lòng nhập nội dung lời nhắn (từ 5 - 5000 ký tự).',
    default => null,
};
if ($error !== null) {
    jsonError(400, $error);
}

rateLimitHit('contact_form', CONTACT_RATE_WINDOW);

$ipAddress = (string) ($_SERVER['REMOTE_ADDR'] ?? '127.0.0.1');
$userAgent = mb_substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? 'Unknown'), 0, 500);

// 1. Lưu MySQL
$dbSaved = false;
$messageId = null;
try {
    $pdo = getDBConnection();
    if ($pdo) {
        $pdo->prepare(
            "INSERT INTO `contact_messages` (`name`, `email`, `purpose`, `message`, `ip_address`, `user_agent`, `status`, `created_at`)
             VALUES (?, ?, ?, ?, ?, ?, 'unread', NOW())"
        )->execute([$name, $email, $purpose, $message, $ipAddress, $userAgent]);
        $messageId = (int) $pdo->lastInsertId();
        $dbSaved = true;
    }
} catch (Throwable $e) {
    // Không trả lỗi SQL nội bộ cho người dùng.
    error_log('MySQL insertion error: ' . $e->getMessage());
}

// 2. Bản sao lưu cục bộ (api/data/messages.json — bị chặn truy cập HTTP)
if (!is_dir(DATA_DIR)) {
    @mkdir(DATA_DIR, 0750, true);
}
$backup = is_file(MESSAGES_FILE) ? json_decode((string) file_get_contents(MESSAGES_FILE), true) : [];
$backup = is_array($backup) ? $backup : [];
array_unshift($backup, [
    'id'         => $messageId,
    'Họ và tên'  => $name,
    'Email'      => $email,
    'Mục đích'   => $purpose,
    'Lời nhắn'   => $message,
    'ip_address' => $ipAddress,
    'timestamp'  => date('c'),
    'localTime'  => (new DateTimeImmutable('now', new DateTimeZone('Asia/Ho_Chi_Minh')))->format('H:i:s d/m/Y'),
]);
@file_put_contents(
    MESSAGES_FILE,
    json_encode(array_slice($backup, 0, CONTACT_BACKUP_LIMIT), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE),
    LOCK_EX
);

// 3. Gửi email thông báo
$mailResult = sendContactEmail([
    'id'      => $messageId,
    'name'    => $name,
    'email'   => $email,
    'purpose' => $purpose,
    'message' => $message,
]);

jsonResponse([
    'success'   => true,
    'message'   => 'Gửi liên hệ thành công.',
    'id'        => $messageId,
    'db_saved'  => $dbSaved,
    'mail_sent' => $mailResult['sent'] ?? false,
]);
