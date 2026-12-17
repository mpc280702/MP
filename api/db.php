<?php
declare(strict_types=1);

/**
 * api/db.php — Kết nối MySQL (PDO) và cấu trúc bảng dùng chung.
 */

require_once __DIR__ . '/config.php';

/** Cấu trúc bảng tin nhắn liên hệ (dùng cho tự tạo bảng, migrate.php và backup.php). */
const CONTACT_MESSAGES_SCHEMA = <<<'SQL'
CREATE TABLE IF NOT EXISTS `contact_messages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `purpose` VARCHAR(255) DEFAULT 'Liên hệ trao đổi',
  `message` TEXT NOT NULL,
  `ip_address` VARCHAR(45) NULL,
  `user_agent` TEXT NULL,
  `status` ENUM('unread', 'read', 'replied') DEFAULT 'unread',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL;

/**
 * Trả về kết nối PDO dùng chung, hoặc null nếu MySQL không chạy
 * (khi đó các API tự chuyển sang lưu file JSON).
 */
function getDBConnection(): ?PDO
{
    static $pdo = null;
    static $failed = false;

    if ($pdo !== null || $failed) {
        return $pdo;
    }

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
        PDO::ATTR_TIMEOUT            => 3,
        PDO::MYSQL_ATTR_INIT_COMMAND => 'SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci',
    ];
    $dsn = sprintf('mysql:host=%s;dbname=%s;charset=%s', DB_HOST, DB_NAME, DB_CHARSET);

    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    } catch (PDOException $e) {
        // MySQL không chạy (không phải lỗi "Unknown database"): bỏ qua ngay, khỏi thử kết nối lần hai.
        if ((int) ($e->errorInfo[1] ?? $e->getCode()) !== 1049) {
            error_log('Database connection error: ' . $e->getMessage());
            $failed = true;
            return null;
        }
        // Chưa có database: thử tạo database và bảng tin nhắn.
        try {
            $root = new PDO(sprintf('mysql:host=%s;charset=%s', DB_HOST, DB_CHARSET), DB_USER, DB_PASS, $options);
            $root->exec('CREATE DATABASE IF NOT EXISTS `' . DB_NAME . '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
            $pdo->exec(CONTACT_MESSAGES_SCHEMA);
        } catch (Throwable $e) {
            error_log('Database connection error: ' . $e->getMessage());
            $failed = true;
            return null;
        }
    }

    return $pdo;
}
