<?php
declare(strict_types=1);

/**
 * api/rate_limit.php — Bộ giới hạn tần suất đơn giản dựa trên file (theo IP + khóa hành động).
 */

require_once __DIR__ . '/config.php';

function rateLimitFile(): string {
    return DATA_DIR . '/rate_limits.json';
}

/**
 * Thực thi một thao tác trên bảng đếm với khóa file độc quyền.
 */
function withRateLimitStore(callable $fn) {
    if (!is_dir(DATA_DIR)) {
        @mkdir(DATA_DIR, 0750, true);
    }
    $fh = @fopen(rateLimitFile(), 'c+');
    if (!$fh) {
        // Không ghi được file: không chặn người dùng, chỉ ghi log.
        error_log('rate_limit: cannot open store');
        return $fn([])[1] ?? null;
    }
    flock($fh, LOCK_EX);
    $raw = stream_get_contents($fh);
    $store = json_decode($raw ?: '[]', true);
    if (!is_array($store)) {
        $store = [];
    }
    [$store, $result] = $fn($store);
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, json_encode($store));
    fflush($fh);
    flock($fh, LOCK_UN);
    fclose($fh);
    return $result;
}

function rateLimitKey(string $action): string {
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    return $action . ':' . hash('sha256', $ip);
}

/**
 * Trả về số giây còn bị khóa (0 nếu chưa vượt giới hạn).
 */
function rateLimitRetryAfter(string $action, int $maxAttempts, int $windowSeconds): int {
    $key = rateLimitKey($action);
    return (int) withRateLimitStore(function (array $store) use ($key, $maxAttempts, $windowSeconds) {
        $now = time();
        $hits = array_values(array_filter($store[$key] ?? [], fn($t) => $t > $now - $windowSeconds));
        $store[$key] = $hits;
        if (count($hits) >= $maxAttempts) {
            return [$store, max(1, min($hits) + $windowSeconds - $now)];
        }
        return [$store, 0];
    });
}

function rateLimitHit(string $action, int $windowSeconds): void {
    $key = rateLimitKey($action);
    withRateLimitStore(function (array $store) use ($key, $windowSeconds) {
        $now = time();
        // Dọn các khóa đã hết hạn để file không phình to.
        foreach ($store as $k => $hits) {
            $store[$k] = array_values(array_filter((array) $hits, fn($t) => $t > $now - 86400));
            if (!$store[$k]) {
                unset($store[$k]);
            }
        }
        $hits = array_values(array_filter($store[$key] ?? [], fn($t) => $t > $now - $windowSeconds));
        $hits[] = $now;
        $store[$key] = $hits;
        return [$store, null];
    });
}

function rateLimitReset(string $action): void {
    $key = rateLimitKey($action);
    withRateLimitStore(function (array $store) use ($key) {
        unset($store[$key]);
        return [$store, null];
    });
}
