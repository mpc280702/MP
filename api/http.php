<?php
declare(strict_types=1);

/**
 * api/http.php — Hàm dùng chung cho mọi API: đọc request JSON và trả response JSON.
 */

function requestMethod(): string
{
    return strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
}

/**
 * Đọc body JSON; nếu không phải JSON thì dùng dữ liệu form ($_POST).
 *
 * @return array<string, mixed>
 */
function readJsonBody(): array
{
    static $body = null;
    if ($body === null) {
        $decoded = json_decode((string) file_get_contents('php://input'), true);
        $body = is_array($decoded) && $decoded !== [] ? $decoded : $_POST;
    }
    return $body;
}

/** Lấy một giá trị dạng chuỗi đã trim từ mảng (số cũng được chuyển thành chuỗi). */
function inputString(array $input, string ...$keys): string
{
    foreach ($keys as $key) {
        $value = $input[$key] ?? null;
        if (is_string($value) || is_int($value) || is_float($value)) {
            return trim((string) $value);
        }
    }
    return '';
}

/** Gửi JSON và kết thúc request. */
function jsonResponse(array $data, int $status = 200): never
{
    http_response_code($status);
    if (!headers_sent()) {
        header('Content-Type: application/json; charset=UTF-8');
    }
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/** Gửi lỗi JSON (giữ cả khóa error và message cho tương thích với giao diện cũ). */
function jsonError(int $status, string $message): never
{
    jsonResponse(['success' => false, 'error' => $message, 'message' => $message], $status);
}
