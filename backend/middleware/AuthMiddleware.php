<?php
declare(strict_types=1);

function requireAdminUser(PDO $pdo): array
{
    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (!str_starts_with($authHeader, 'Bearer ')) {
        http_response_code(401);
        echo json_encode(['error' => 'Authentication required']);
        exit;
    }

    $token = trim(substr($authHeader, 7));
    if (strlen($token) < 32) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid token']);
        exit;
    }

    $stmt = $pdo->prepare(
        "SELECT u.id, u.name, u.email, r.name AS role, s.expires_at
         FROM admin_sessions s
         JOIN users u ON u.id = s.user_id
         JOIN roles r ON r.id = u.role_id
         WHERE s.token = ?"
    );
    $stmt->execute([$token]);
    $row = $stmt->fetch();

    if (!$row || strtotime($row['expires_at']) < time()) {
        $pdo->prepare("DELETE FROM admin_sessions WHERE token = ?")->execute([$token]);
        http_response_code(401);
        echo json_encode(['error' => 'Session expired']);
        exit;
    }

    if (!in_array($row['role'], ['admin', 'manager'], true)) {
        http_response_code(403);
        echo json_encode(['error' => 'Insufficient permissions']);
        exit;
    }

    return $row;
}
