<?php
declare(strict_types=1);

function ensureAuthSecurityTables(PDO $pdo): void
{
    static $done = false;
    if ($done) return;
    $pdo->exec("CREATE TABLE IF NOT EXISTS login_tentativas (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(190) NOT NULL,
        ip VARCHAR(64) NULL,
        sucesso TINYINT(1) NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_login_tentativas_email_created (email, created_at),
        INDEX idx_login_tentativas_ip_created (ip, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $pdo->exec("CREATE TABLE IF NOT EXISTS password_resets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        usuario_id INT NOT NULL,
        token_hash CHAR(64) NOT NULL,
        expires_at DATETIME NOT NULL,
        used_at DATETIME NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_password_resets_usuario (usuario_id),
        INDEX idx_password_resets_token (token_hash)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $done = true;
}

function loginRateLimitExceeded(PDO $pdo, string $email, ?string $ip): bool
{
    ensureAuthSecurityTables($pdo);
    $since = (new DateTimeImmutable('-15 minutes'))->format('Y-m-d H:i:s');
    $stmt = $pdo->prepare('SELECT COUNT(*) as total FROM login_tentativas WHERE sucesso=0 AND created_at >= ? AND (email = ? OR ip = ?)');
    $stmt->execute([$since, strtolower($email), $ip]);
    $total = (int)($stmt->fetch()['total'] ?? 0);
    return $total >= 8;
}

function registerLoginAttempt(PDO $pdo, string $email, ?string $ip, bool $success): void
{
    ensureAuthSecurityTables($pdo);
    $stmt = $pdo->prepare('INSERT INTO login_tentativas (email, ip, sucesso) VALUES (?, ?, ?)');
    $stmt->execute([strtolower($email), $ip, $success ? 1 : 0]);
}

function clearLoginAttempts(PDO $pdo, string $email): void
{
    ensureAuthSecurityTables($pdo);
    $stmt = $pdo->prepare('DELETE FROM login_tentativas WHERE email = ?');
    $stmt->execute([strtolower($email)]);
}

function createPasswordReset(PDO $pdo, int $userId): array
{
    ensureAuthSecurityTables($pdo);
    $token = bin2hex(random_bytes(32));
    $hash = hash('sha256', $token);
    $expires = (new DateTimeImmutable('+30 minutes'))->format('Y-m-d H:i:s');
    $pdo->prepare('UPDATE password_resets SET used_at = NOW() WHERE usuario_id = ? AND used_at IS NULL')->execute([$userId]);
    $stmt = $pdo->prepare('INSERT INTO password_resets (usuario_id, token_hash, expires_at) VALUES (?, ?, ?)');
    $stmt->execute([$userId, $hash, $expires]);
    return ['token' => $token, 'expires_at' => $expires];
}

function findValidPasswordReset(PDO $pdo, string $token): ?array
{
    ensureAuthSecurityTables($pdo);
    $hash = hash('sha256', $token);
    $stmt = $pdo->prepare('SELECT * FROM password_resets WHERE token_hash = ? AND used_at IS NULL LIMIT 1');
    $stmt->execute([$hash]);
    $row = $stmt->fetch();
    if (!$row) return null;
    if (strtotime((string)$row['expires_at']) < time()) return null;
    return $row;
}

function markPasswordResetUsed(PDO $pdo, int $id): void
{
    $stmt = $pdo->prepare('UPDATE password_resets SET used_at = NOW() WHERE id = ?');
    $stmt->execute([$id]);
}

function revokeAllUserSessions(PDO $pdo, int $userId): void
{
    $stmt = $pdo->prepare('UPDATE usuario_sessoes SET revogado_em = NOW() WHERE usuario_id = ? AND revogado_em IS NULL');
    $stmt->execute([$userId]);
}
