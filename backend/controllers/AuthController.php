<?php
declare(strict_types=1);

function loginController(): void
{
    $body = getJsonInput();
    $email = trim((string) ($body['email'] ?? ''));
    $senha = (string) ($body['senha'] ?? '');

    $errors = [];
    if ($email === '') $errors['email'] = ['E-mail é obrigatório.'];
    if ($senha === '') $errors['senha'] = ['Senha é obrigatória.'];
    if (!empty($errors)) {
        apiError('Dados inválidos.', 422, $errors);
    }

    $pdo = db();
    $user = findUserByEmail($pdo, $email);

    if (!$user || !password_verify($senha, $user['senha_hash'])) {
        apiError('E-mail ou senha inválidos.', 401);
    }

    if ((int) $user['ativo'] !== 1) {
        apiError('Usuário inativo. Procure o administrador.', 403);
    }

    $roles = getUserRoles($pdo, (int) $user['id']);
    $permissions = getUserPermissions($pdo, (int) $user['id']);

    $token = bin2hex(random_bytes(32)); // 64 chars
    $tokenHash = hash('sha256', $token);
    $expiresAt = (new DateTimeImmutable('+1 day'))->format('Y-m-d H:i:s');
    $ip = $_SERVER['REMOTE_ADDR'] ?? null;
    $userAgent = isset($_SERVER['HTTP_USER_AGENT']) ? substr((string) $_SERVER['HTTP_USER_AGENT'], 0, 255) : null;

    createUserSession($pdo, (int) $user['id'], $tokenHash, $ip, $userAgent, $expiresAt);
    updateLastLogin($pdo, (int) $user['id']);

    // Auditoria (login)
    $stmt = $pdo->prepare(
        'INSERT INTO auditoria (usuario_id, acao, entidade, entidade_id, detalhes, ip, user_agent, origem)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        (int) $user['id'],
        'LOGIN',
        'usuarios',
        (int) $user['id'],
        'Login realizado com sucesso.',
        $ip,
        $userAgent,
        'api'
    ]);

    apiSuccess([
        'token' => $token,
        'token_type' => 'Bearer',
        'expires_at' => $expiresAt,
        'user' => [
            'id' => (int) $user['id'],
            'nome' => $user['nome'],
            'email' => $user['email'],
            'telefone' => $user['telefone'],
            'cpf' => $user['cpf'],
            'ativo' => (bool) $user['ativo'],
            'papeis' => $roles,
            'permissoes' => $permissions,
        ],
    ], 'Login realizado com sucesso.');
}

function meController(): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    $user = $auth['user'];

    apiSuccess([
        'user' => [
            'id' => (int) $user['id'],
            'nome' => $user['nome'],
            'email' => $user['email'],
            'telefone' => $user['telefone'],
            'cpf' => $user['cpf'],
            'ativo' => (bool) $user['ativo'],
            'papeis' => $auth['roles'],
            'permissoes' => $auth['permissions'],
        ],
    ], 'Usuário autenticado.');
}

function logoutController(): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    $session = $auth['session'];
    $user = $auth['user'];

    revokeSessionById($pdo, (int) $session['id']);

    $ip = $_SERVER['REMOTE_ADDR'] ?? null;
    $userAgent = isset($_SERVER['HTTP_USER_AGENT']) ? substr((string) $_SERVER['HTTP_USER_AGENT'], 0, 255) : null;

    $stmt = $pdo->prepare(
        'INSERT INTO auditoria (usuario_id, acao, entidade, entidade_id, detalhes, ip, user_agent, origem)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        (int) $user['id'],
        'LOGOUT',
        'usuarios',
        (int) $user['id'],
        'Logout realizado com sucesso.',
        $ip,
        $userAgent,
        'api'
    ]);

    apiSuccess(null, 'Logout realizado com sucesso.');
}