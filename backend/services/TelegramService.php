<?php
declare(strict_types=1);

function sendTelegramNotification(PDO $pdo, array $payload): array
{
    $token = trim((string)(getenv('TELEGRAM_BOT_TOKEN') ?: ''));
    $chatId = trim((string)(getenv('TELEGRAM_CHAT_ID') ?: ''));

    if ($chatId === '') {
        $stmt = $pdo->prepare("SELECT setting_value FROM site_settings WHERE setting_key = 'telegram_chat_id'");
        $stmt->execute();
        $row = $stmt->fetch();
        $chatId = trim((string)($row['setting_value'] ?? ''));
    }

    if ($token === '' || $chatId === '') {
        return ['sent' => false, 'reason' => 'Telegram credentials not configured on server.'];
    }

    if (!preg_match('/^(-?\d+|@[a-zA-Z0-9_]{5,})$/', $chatId)) {
        return ['sent' => false, 'reason' => 'Invalid Telegram Chat ID format.'];
    }

    $escape = static fn(string $v): string => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

    $text = implode("\n", [
        '<b>ISLOMJON TECH — New Submission</b>',
        '',
        '<b>Order ID:</b> <code>' . $escape((string)($payload['orderCode'] ?? '')) . '</code>',
        '<b>Customer:</b> ' . $escape((string)($payload['customerName'] ?? '')),
        '<b>Phone:</b> ' . $escape((string)($payload['phone'] ?? '')),
        '<b>Category:</b> ' . $escape((string)($payload['orderCategory'] ?? '')),
        '<b>Requested:</b> ' . $escape((string)($payload['requestedItem'] ?? '')),
        '<b>Details:</b> ' . $escape((string)($payload['description'] ?? '—')),
        '<b>Time:</b> ' . $escape((string)($payload['submittedAt'] ?? date('c'))),
    ]);

    $ch = curl_init("https://api.telegram.org/bot{$token}/sendMessage");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 10,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_POSTFIELDS => json_encode([
            'chat_id' => $chatId,
            'text' => $text,
            'parse_mode' => 'HTML',
            'disable_web_page_preview' => true,
        ]),
    ]);

    $response = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($response === false || $status < 200 || $status >= 300) {
        return ['sent' => false, 'reason' => "Telegram API returned HTTP {$status}"];
    }

    return ['sent' => true];
}
