<?php
declare(strict_types=1);

/**
 * api/messages.php — Quản trị tin nhắn liên hệ: xem, đổi trạng thái, xóa.
 *
 *   GET ?status=&search=                     Danh sách (tối đa 200) kèm thống kê.
 *   POST {action: update_status, id, status}  Đổi trạng thái.
 *   POST {action: delete, id} | DELETE ?id=   Xóa một tin.
 *   POST {action: mark_all_read}              Đánh dấu tất cả đã đọc.
 */

require_once __DIR__ . '/auth_guard.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/http.php';

sendAdminJsonHeaders();
requireAdmin();

const MESSAGE_STATUSES = ['unread', 'read', 'replied'];

$method = requestMethod();
$pdo = getDBConnection();

// Không có MySQL: chỉ đọc được bản sao lưu messages.json.
if (!$pdo) {
    if ($method !== 'GET') {
        jsonError(500, 'Database connection failed.');
    }
    $items = is_file(MESSAGES_FILE) ? json_decode((string) file_get_contents(MESSAGES_FILE), true) : [];
    $items = is_array($items) ? $items : [];
    jsonResponse([
        'success'      => true,
        'source'       => 'json_fallback',
        'db_connected' => false,
        'data'         => $items,
        'total'        => count($items),
        'unread'       => count($items),
    ]);
}

function deleteMessage(PDO $pdo, int $id): never
{
    if ($id <= 0) {
        jsonError(400, 'ID không hợp lệ.');
    }
    $pdo->prepare('DELETE FROM `contact_messages` WHERE `id` = ?')->execute([$id]);
    jsonResponse(['success' => true, 'message' => 'Đã xóa tin nhắn thành công!']);
}

if ($method === 'GET') {
    $status = (string) ($_GET['status'] ?? 'all');
    $search = trim((string) ($_GET['search'] ?? ''));

    $where = [];
    $params = [];
    if (in_array($status, MESSAGE_STATUSES, true)) {
        $where[] = '`status` = ?';
        $params[] = $status;
    }
    if ($search !== '') {
        $where[] = '(`name` LIKE ? OR `email` LIKE ? OR `purpose` LIKE ? OR `message` LIKE ?)';
        array_push($params, ...array_fill(0, 4, "%{$search}%"));
    }
    $whereSql = $where ? 'WHERE ' . implode(' AND ', $where) : '';

    $stats = $pdo->query(
        "SELECT COUNT(*) AS total,
                SUM(`status` = 'unread') AS unread,
                SUM(`status` = 'read') AS `read`,
                SUM(`status` = 'replied') AS replied
         FROM `contact_messages`"
    )->fetch();

    $stmt = $pdo->prepare("SELECT * FROM `contact_messages` {$whereSql} ORDER BY `id` DESC LIMIT 200");
    $stmt->execute($params);

    jsonResponse([
        'success'      => true,
        'source'       => 'mysql',
        'db_connected' => true,
        'db_name'      => DB_NAME,
        'table'        => 'contact_messages',
        'stats'        => array_map('intval', [
            'total'   => $stats['total'] ?? 0,
            'unread'  => $stats['unread'] ?? 0,
            'read'    => $stats['read'] ?? 0,
            'replied' => $stats['replied'] ?? 0,
        ]),
        'data'         => $stmt->fetchAll(),
    ]);
}

if ($method === 'DELETE') {
    deleteMessage($pdo, (int) ($_GET['id'] ?? 0));
}

if ($method === 'POST') {
    $input = readJsonBody();
    $id = (int) ($input['id'] ?? 0);

    switch ($input['action'] ?? '') {
        case 'update_status':
            $newStatus = (string) ($input['status'] ?? 'unread');
            if ($id <= 0 || !in_array($newStatus, MESSAGE_STATUSES, true)) {
                jsonError(400, 'Dữ liệu không hợp lệ.');
            }
            $pdo->prepare('UPDATE `contact_messages` SET `status` = ?, `updated_at` = NOW() WHERE `id` = ?')
                ->execute([$newStatus, $id]);
            jsonResponse(['success' => true, 'message' => 'Đã cập nhật trạng thái thành công!']);

        case 'delete':
            deleteMessage($pdo, $id);

        case 'mark_all_read':
            $pdo->exec("UPDATE `contact_messages` SET `status` = 'read' WHERE `status` = 'unread'");
            jsonResponse(['success' => true, 'message' => 'Đã đánh dấu tất cả là đã đọc!']);
    }
}

jsonError(405, 'Phương thức không được hỗ trợ.');
