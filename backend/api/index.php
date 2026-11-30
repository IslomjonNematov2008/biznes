<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../services/TelegramService.php';

$pdo = getDatabaseConnection();
$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
$body = json_decode(file_get_contents('php://input') ?: '{}', true) ?? [];

// Public Routes
if ($method === 'GET' && $path === '/api/health') {
    echo json_encode(['ok' => true]);
    exit;
}

if ($method === 'GET' && $path === '/api/products') {
    $category = trim((string)($_GET['category'] ?? ''));
    $search = trim((string)($_GET['search'] ?? ''));
    $conditions = ['p.is_active = 1'];
    $params = [];

    if ($category !== '' && $category !== 'all') {
        $conditions[] = 'c.slug = ?';
        $params[] = $category;
    }
    if ($search !== '') {
        $conditions[] = '(p.name_uz LIKE ? OR p.name_ru LIKE ? OR p.name_en LIKE ?)';
        $like = "%{$search}%";
        array_push($params, $like, $like, $like);
    }

    $sql = 'SELECT p.*, c.slug AS category_slug FROM products p JOIN categories c ON c.id = p.category_id WHERE '
        . implode(' AND ', $conditions) . ' ORDER BY p.is_featured DESC, p.id DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    echo json_encode(['products' => $stmt->fetchAll()]);
    exit;
}

if ($method === 'POST' && $path === '/api/auth/setup') {
    $count = (int)$pdo->query(
        "SELECT COUNT(*) FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'admin'"
    )->fetchColumn();

    if ($count > 0) {
        http_response_code(403);
        echo json_encode(['error' => 'Administrator already configured']);
        exit;
    }

    $name = trim((string)($body['name'] ?? ''));
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $password = (string)($body['password'] ?? '');

    if (strlen($name) < 2 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
        http_response_code(400);
        echo json_encode(['error' => 'Valid name, email, and 8+ char password required']);
        exit;
    }

    $roleId = (int)$pdo->query("SELECT id FROM roles WHERE name = 'admin'")->fetchColumn();
    $hash = password_hash($password, PASSWORD_ARGON2ID);
    $pdo->prepare("INSERT INTO users (role_id, name, email, password_hash) VALUES (?, ?, ?, ?)")
        ->execute([$roleId, $name, $email, $hash]);
    $userId = (int)$pdo->lastInsertId();

    $token = bin2hex(random_bytes(32));
    $expiresAt = date('Y-m-d H:i:s', time() + 43200);
    $pdo->prepare("INSERT INTO admin_sessions (token, user_id, expires_at) VALUES (?, ?, ?)")
        ->execute([$token, $userId, $expiresAt]);

    http_response_code(201);
    echo json_encode(['token' => $token, 'user' => ['id' => $userId, 'name' => $name, 'email' => $email, 'role' => 'admin']]);
    exit;
}

if ($method === 'POST' && $path === '/api/auth/login') {
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $password = (string)($body['password'] ?? '');

    $stmt = $pdo->prepare(
        "SELECT u.id, u.name, u.email, u.password_hash, r.name AS role
         FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = ?"
    );
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid credentials']);
        exit;
    }

    $token = bin2hex(random_bytes(32));
    $expiresAt = date('Y-m-d H:i:s', time() + 43200);
    $pdo->prepare("INSERT INTO admin_sessions (token, user_id, expires_at) VALUES (?, ?, ?)")
        ->execute([$token, $user['id'], $expiresAt]);

    echo json_encode([
        'token' => $token,
        'user' => ['id' => $user['id'], 'name' => $user['name'], 'email' => $user['email'], 'role' => $user['role']],
    ]);
    exit;
}

if ($method === 'POST' && $path === '/api/orders') {
    $customerName = trim((string)($body['customerName'] ?? ''));
    $phone = trim((string)($body['phone'] ?? ''));
    $category = trim((string)($body['orderCategory'] ?? ''));
    $preferredContact = trim((string)($body['preferredContact'] ?? 'telegram'));
    $description = trim((string)($body['problemDescription'] ?? ''));

    if (strlen($customerName) < 2 || strlen(preg_replace('/\D/', '', $phone)) < 7) {
        http_response_code(400);
        echo json_encode(['error' => 'Valid customer name and phone required']);
        exit;
    }

    $pdo->beginTransaction();
    try {
        $custStmt = $pdo->prepare("SELECT id FROM customers WHERE phone = ?");
        $custStmt->execute([$phone]);
        $cust = $custStmt->fetch();
        if ($cust) {
            $customerId = (int)$cust['id'];
        } else {
            $pdo->prepare("INSERT INTO customers (full_name, phone, preferred_contact) VALUES (?, ?, ?)")
                ->execute([$customerName, $phone, $preferredContact]);
            $customerId = (int)$pdo->lastInsertId();
        }

        $orderCode = 'ORD-' . strtoupper(bin2hex(random_bytes(3)));
        $pdo->prepare(
            "INSERT INTO orders (order_code, customer_id, order_category, status, problem_description, preferred_contact)
             VALUES (?, ?, ?, 'new', ?, ?)"
        )->execute([$orderCode, $customerId, $category, $description, $preferredContact]);
        $orderId = (int)$pdo->lastInsertId();
        $pdo->commit();

        $tg = sendTelegramNotification($pdo, [
            'orderCode' => $orderCode,
            'customerName' => $customerName,
            'phone' => $phone,
            'orderCategory' => $category,
            'requestedItem' => (string)($body['serviceName'] ?? $category),
            'description' => $description,
            'submittedAt' => date('c'),
        ]);

        if ($tg['sent']) {
            $pdo->prepare("UPDATE orders SET telegram_notified = 1 WHERE id = ?")->execute([$orderId]);
        }

        http_response_code(201);
        echo json_encode(['orderId' => $orderId, 'orderCode' => $orderCode, 'telegramNotified' => $tg['sent']]);
    } catch (Throwable $e) {
        $pdo->rollBack();
        http_response_code(500);
        echo json_encode(['error' => 'Failed to create order']);
    }
    exit;
}

// Protected Admin Example Endpoint
if ($method === 'GET' && $path === '/api/admin/orders') {
    requireAdminUser($pdo);
    $rows = $pdo->query(
        "SELECT o.*, c.full_name AS customer_name, c.phone AS customer_phone
         FROM orders o JOIN customers c ON c.id = o.customer_id ORDER BY o.id DESC"
    )->fetchAll();
    echo json_encode($rows);
    exit;
}

http_response_code(404);
echo json_encode(['error' => 'Endpoint not found']);
