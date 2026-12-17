<?php
declare(strict_types=1);

/**
 * api/backup.php — Database Backup & Export Handler (SQL / JSON)
 */
require_once __DIR__ . '/auth_guard.php';
require_once __DIR__ . '/db.php';

requireAdmin();
header('Cache-Control: no-store');

$format = $_GET['format'] ?? 'sql';
$pdo = getDBConnection();

if (!$pdo) {
    http_response_code(500);
    echo "Database connection failed.";
    exit;
}

$filename = 'portfolio_db_backup_' . date('Y-m-d_His');

if ($format === 'json') {
    header('Content-Type: application/json; charset=UTF-8');
    header('Content-Disposition: attachment; filename="' . $filename . '.json"');
    
    $stmt = $pdo->query("SELECT * FROM `contact_messages` ORDER BY `id` ASC");
    $data = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'exported_at' => date('c'),
        'database' => DB_NAME,
        'table' => 'contact_messages',
        'total_rows' => count($data),
        'records' => $data
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    exit;
}

// SQL Export
header('Content-Type: text/plain; charset=UTF-8');
header('Content-Disposition: attachment; filename="' . $filename . '.sql"');

echo "-- Portfolio MySQL Database Backup\n";
echo "-- Database: `" . DB_NAME . "`\n";
echo "-- Generated at: " . date('Y-m-d H:i:s') . "\n\n";

echo "CREATE DATABASE IF NOT EXISTS `" . DB_NAME . "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\n";
echo "USE `" . DB_NAME . "`;\n\n";

echo "DROP TABLE IF EXISTS `contact_messages`;\n";
echo CONTACT_MESSAGES_SCHEMA . ";

";

$stmt = $pdo->query("SELECT * FROM `contact_messages` ORDER BY `id` ASC");
$rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (count($rows) > 0) {
    echo "INSERT INTO `contact_messages` (`id`, `name`, `email`, `purpose`, `message`, `ip_address`, `user_agent`, `status`, `created_at`, `updated_at`) VALUES\n";
    $sqlValue = static fn (mixed $v): string => $v === null ? 'NULL' : $pdo->quote((string) $v);
    $columns = ['name', 'email', 'purpose', 'message', 'ip_address', 'user_agent', 'status', 'created_at', 'updated_at'];
    $values = array_map(
        static fn (array $r): string => '(' . (int) $r['id'] . ', ' . implode(', ', array_map(static fn (string $c) => $sqlValue($r[$c] ?? null), $columns)) . ')',
        $rows
    );
    echo implode(",\n", $values) . ";\n";
}
