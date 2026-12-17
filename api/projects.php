<?php
declare(strict_types=1);

/**
 * api/projects.php — Dự án portfolio do quản trị viên thêm (MySQL, dự phòng bằng projects.json).
 *
 *   GET                         Công khai: danh sách dự án cho website.
 *   POST {name, ...}            Quản trị: thêm dự án.
 *   POST {action: "delete", id|name} hoặc DELETE ?id=|name=   Quản trị: xóa dự án.
 */

require_once __DIR__ . '/auth_guard.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/http.php';

const PROJECTS_JSON_FILE = __DIR__ . '/../projects.json';
const DEFAULT_PROJECT_IMAGE = 'assets/images/ulibee-product-campaign-kv.jpg';
const DEFAULT_PROJECT_LINK = 'pages/selected-work.html';

const PROJECTS_SCHEMA = <<<'SQL'
CREATE TABLE IF NOT EXISTS `portfolio_projects` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `category` VARCHAR(255) NOT NULL,
  `client` VARCHAR(255) NOT NULL,
  `role` VARCHAR(255) DEFAULT 'Graphic Designer',
  `status` VARCHAR(100) DEFAULT 'Hoàn thành',
  `badge` VARCHAR(100) DEFAULT 'Branding',
  `tags` VARCHAR(255) DEFAULT 'Brand Identity, Portfolio',
  `description` TEXT NULL,
  `image` LONGTEXT NULL,
  `year` VARCHAR(20) DEFAULT '2026',
  `link` VARCHAR(255) DEFAULT 'pages/selected-work.html',
  `is_featured` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL;

/** Tạo bảng nếu chưa có và bổ sung các cột mới cho bảng cũ. */
function ensureProjectsTable(PDO $pdo): void
{
    try {
        $pdo->exec(PROJECTS_SCHEMA);
    } catch (Throwable $e) {
        error_log('Projects table creation error: ' . $e->getMessage());
        return;
    }

    $migrations = [
        "ALTER TABLE `portfolio_projects` ADD COLUMN `role` VARCHAR(255) DEFAULT 'Graphic Designer'",
        "ALTER TABLE `portfolio_projects` ADD COLUMN `badge` VARCHAR(100) DEFAULT 'Branding'",
        "ALTER TABLE `portfolio_projects` ADD COLUMN `tags` VARCHAR(255) DEFAULT 'Brand Identity, Portfolio'",
        'ALTER TABLE `portfolio_projects` ADD COLUMN `is_featured` TINYINT(1) DEFAULT 1',
        'ALTER TABLE `portfolio_projects` MODIFY COLUMN `image` LONGTEXT NULL',
    ];
    foreach ($migrations as $sql) {
        try {
            $pdo->exec($sql);
        } catch (Throwable) {
            // Cột đã tồn tại.
        }
    }
}

/** @return list<array<string, mixed>> */
function readProjectsFile(): array
{
    if (!is_file(PROJECTS_JSON_FILE)) {
        return [];
    }
    $data = json_decode((string) file_get_contents(PROJECTS_JSON_FILE), true);
    return is_array($data) ? array_values($data) : [];
}

function writeProjectsFile(array $projects): void
{
    file_put_contents(
        PROJECTS_JSON_FILE,
        json_encode(array_values($projects), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE),
        LOCK_EX
    );
}

/** Chỉ cho phép liên kết/ảnh an toàn (chặn javascript:, vbscript:, //host ...). */
function isSafeUrl(string $url, bool $allowDataImage = false): bool
{
    if ($url === '' || preg_match('#^https?://#i', $url)) {
        return true;
    }
    if ($allowDataImage && preg_match('#^data:image/(png|jpe?g|gif|webp);base64,#i', $url)) {
        return true;
    }
    return !preg_match('#^[a-z][a-z0-9+.-]*:#i', $url) && !str_starts_with($url, '//');
}

/** Xóa dự án theo id hoặc tên khỏi MySQL và projects.json. Trả về true nếu xóa được trong MySQL. */
function deleteProject(?PDO $pdo, string $id, string $name): bool
{
    $deletedFromDb = false;
    if ($pdo) {
        try {
            if ($id !== '') {
                $pdo->prepare('DELETE FROM `portfolio_projects` WHERE `id` = ? OR `name` = ?')
                    ->execute([$id, $name !== '' ? $name : $id]);
            } else {
                $pdo->prepare('DELETE FROM `portfolio_projects` WHERE `name` = ?')->execute([$name]);
            }
            $deletedFromDb = true;
        } catch (Throwable $e) {
            error_log('Delete project DB error: ' . $e->getMessage());
        }
    }

    $lowerName = mb_strtolower($name);
    $remaining = array_filter(readProjectsFile(), static function (mixed $p) use ($id, $name, $lowerName): bool {
        if (!is_array($p)) {
            return true;
        }
        $matchId = $id !== '' && (string) ($p['id'] ?? '') === $id;
        $matchName = $name !== '' && mb_strtolower(trim((string) ($p['name'] ?? ''))) === $lowerName;
        return !($matchId || $matchName);
    });
    if (is_file(PROJECTS_JSON_FILE)) {
        writeProjectsFile($remaining);
    }

    return $deletedFromDb;
}

/** @return array<string, mixed> */
function buildProject(array $input): array
{
    $link = inputString($input, 'link') ?: DEFAULT_PROJECT_LINK;
    $image = inputString($input, 'image') ?: DEFAULT_PROJECT_IMAGE;

    return [
        'id'          => time(),
        'name'        => inputString($input, 'name'),
        'category'    => inputString($input, 'category') ?: 'Brand Identity',
        'client'      => inputString($input, 'client') ?: 'Doanh nghiệp',
        'role'        => inputString($input, 'role') ?: 'Graphic Designer',
        'status'      => inputString($input, 'status') ?: 'Hoàn thành',
        'badge'       => inputString($input, 'badge') ?: 'Branding',
        'tags'        => inputString($input, 'tags') ?: 'Brand Identity, Portfolio 2026',
        'description' => inputString($input, 'description'),
        'image'       => isSafeUrl($image, true) ? $image : DEFAULT_PROJECT_IMAGE,
        'year'        => inputString($input, 'year') ?: date('Y'),
        'link'        => isSafeUrl($link) ? $link : DEFAULT_PROJECT_LINK,
        'is_featured' => isset($input['is_featured']) ? (int) $input['is_featured'] : 1,
        'created_at'  => date('Y-m-d H:i:s'),
    ];
}

// ---------------------------------------------------------------------------

$method = requestMethod();

// Đọc danh sách là công khai; mọi thao tác ghi/xóa cần đăng nhập quản trị.
if ($method === 'GET') {
    handleCors();
} else {
    requireAdmin();
}

$pdo = getDBConnection();
if ($pdo) {
    ensureProjectsTable($pdo);
}

$input = $method === 'GET' ? [] : readJsonBody();
$isDelete = $method === 'DELETE'
    || ($method === 'POST' && (($input['action'] ?? $_GET['action'] ?? '') === 'delete'));

if ($isDelete) {
    $id = inputString($input, 'id', 'delete_id') ?: inputString($_GET, 'id');
    $name = inputString($input, 'name') ?: inputString($_GET, 'name');

    if ($id === '' && $name === '') {
        jsonError(400, 'Vui lòng cung cấp ID hoặc tên dự án cần xóa.');
    }

    jsonResponse([
        'success'      => true,
        'message'      => 'Đã xóa dự án thành công khỏi hệ thống!',
        'deleted_id'   => $id,
        'deleted_name' => $name,
        'db_deleted'   => deleteProject($pdo, $id, $name),
    ]);
}

if ($method === 'GET') {
    $projects = [];
    if ($pdo) {
        try {
            $projects = $pdo->query('SELECT * FROM `portfolio_projects` ORDER BY `id` DESC')->fetchAll();
        } catch (Throwable $e) {
            error_log('Fetch projects error: ' . $e->getMessage());
        }
    }
    if ($projects === []) {
        $projects = readProjectsFile();
    }
    jsonResponse(['success' => true, 'data' => $projects, 'total' => count($projects)]);
}

if ($method === 'POST') {
    $project = buildProject($input);
    if ($project['name'] === '') {
        jsonError(400, 'Vui lòng nhập tên dự án.');
    }

    $savedToDb = false;
    if ($pdo) {
        try {
            $columns = ['name', 'category', 'client', 'role', 'status', 'badge', 'tags', 'description', 'image', 'year', 'link', 'is_featured'];
            $sql = sprintf(
                'INSERT INTO `portfolio_projects` (`%s`, `created_at`) VALUES (%s, NOW())',
                implode('`, `', $columns),
                implode(', ', array_fill(0, count($columns), '?'))
            );
            $pdo->prepare($sql)->execute(array_map(static fn (string $c) => $project[$c], $columns));
            $project['id'] = $pdo->lastInsertId();
            $savedToDb = true;
        } catch (Throwable $e) {
            error_log('Save project error: ' . $e->getMessage());
        }
    }

    // Luôn sao lưu thêm vào projects.json.
    try {
        writeProjectsFile([$project, ...readProjectsFile()]);
    } catch (Throwable) {
        // Bỏ qua: đã lưu trong MySQL hoặc không ghi được file.
    }

    jsonResponse([
        'success'  => true,
        'message'  => 'Dự án mới đã được lưu thành công vào cơ sở dữ liệu!',
        'project'  => $project,
        'db_saved' => $savedToDb,
    ]);
}

jsonError(405, 'Phương thức không được hỗ trợ.');
