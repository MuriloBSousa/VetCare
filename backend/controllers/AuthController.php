<?php
declare(strict_types=1);

function authDebugEnabled(): bool
{
    $v = strtolower((string)(getenv('APP_DEBUG') ?: getenv('APP_ENV') ?: 'local'));
    return in_array($v, ['1','true','local','dev','development'], true);
}

function loginController(): void
{
    $body = getJsonInput();
    $email = trim((string) ($body['email'] ?? ''));
    $senha = (string) ($body['senha'] ?? '');

    $errors = [];
    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = ['E-mail inválido.'];
    if ($senha === '') $errors['senha'] = ['Senha é obrigatória.'];
    if (!empty($errors)) apiError('Dados inválidos.', 422, $errors);

    $pdo = db();
    $ip = $_SERVER['REMOTE_ADDR'] ?? null;
    $userAgent = isset($_SERVER['HTTP_USER_AGENT']) ? substr((string) $_SERVER['HTTP_USER_AGENT'], 0, 255) : null;

    if (loginRateLimitExceeded($pdo, $email, $ip)) {
        apiError('Muitas tentativas de login. Aguarde alguns minutos e tente novamente.', 429);
    }

    $user = findUserByEmail($pdo, $email);
    if (!$user || !password_verify($senha, $user['senha_hash'])) {
        registerLoginAttempt($pdo, $email, $ip, false);
        apiError('E-mail ou senha inválidos.', 401);
    }

    if ((int) $user['ativo'] !== 1) {
        registerLoginAttempt($pdo, $email, $ip, false);
        apiError('Usuário inativo. Procure o administrador.', 403);
    }

    registerLoginAttempt($pdo, $email, $ip, true);
    clearLoginAttempts($pdo, $email);

    $roles = getUserRoles($pdo, (int) $user['id']);
    $permissions = getUserPermissions($pdo, (int) $user['id']);

    $token = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $token);
    $expiresAt = (new DateTimeImmutable('+1 day'))->format('Y-m-d H:i:s');

    createUserSession($pdo, (int) $user['id'], $tokenHash, $ip, $userAgent, $expiresAt);
    updateLastLogin($pdo, (int) $user['id']);
    registrarAuditoria($pdo, (int)$user['id'], 'LOGIN', 'usuarios', (int)$user['id'], 'Login realizado com sucesso.');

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
    revokeSessionById($pdo, (int) $auth['session']['id']);
    registrarAuditoria($pdo, (int)$auth['user']['id'], 'LOGOUT', 'usuarios', (int)$auth['user']['id'], 'Logout realizado com sucesso.');
    apiSuccess(null, 'Logout realizado com sucesso.');
}

function refreshTokenController(): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    $old = $auth['session'];
    revokeSessionById($pdo, (int)$old['id']);

    $token = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $token);
    $expiresAt = (new DateTimeImmutable('+1 day'))->format('Y-m-d H:i:s');
    $ip = $_SERVER['REMOTE_ADDR'] ?? null;
    $userAgent = isset($_SERVER['HTTP_USER_AGENT']) ? substr((string) $_SERVER['HTTP_USER_AGENT'], 0, 255) : null;
    createUserSession($pdo, (int)$auth['user']['id'], $tokenHash, $ip, $userAgent, $expiresAt);

    apiSuccess([
        'token' => $token,
        'token_type' => 'Bearer',
        'expires_at' => $expiresAt,
    ], 'Sessão renovada com sucesso.');
}

function changeMyPasswordController(): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    $body = getJsonInput();
    $atual = (string)($body['senha_atual'] ?? '');
    $nova = (string)($body['nova_senha'] ?? '');
    $confirm = (string)($body['confirmacao'] ?? $body['confirmar_senha'] ?? '');

    $errors = [];
    if ($atual === '') $errors['senha_atual'] = ['Informe a senha atual.'];
    if (strlen($nova) < 6) $errors['nova_senha'] = ['A nova senha deve ter no mínimo 6 caracteres.'];
    if ($confirm !== '' && $confirm !== $nova) $errors['confirmacao'] = ['A confirmação da senha não confere.'];
    if (!empty($errors)) apiError('Dados inválidos.', 422, $errors);

    $userRow = findUserByEmail($pdo, (string)$auth['user']['email']);
    if (!$userRow || !password_verify($atual, (string)$userRow['senha_hash'])) {
        apiError('Senha atual incorreta.', 422, ['senha_atual' => ['Senha atual incorreta.']]);
    }

    $hash = password_hash($nova, PASSWORD_DEFAULT);
    updateUserPassword($pdo, (int)$auth['user']['id'], $hash);
    revokeAllUserSessions($pdo, (int)$auth['user']['id']); // força novo login em outras sessões
    registrarAuditoria($pdo, (int)$auth['user']['id'], 'SENHA', 'usuarios', (int)$auth['user']['id'], 'Senha alterada pelo próprio usuário.');

    apiSuccess(null, 'Senha alterada com sucesso. Faça login novamente.');
}

function forgotPasswordController(): void
{
    $body = getJsonInput();
    $email = trim((string)($body['email'] ?? ''));
    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        apiError('Dados inválidos.', 422, ['email' => ['Informe um e-mail válido.']]);
    }

    $pdo = db();
    $user = findUserByEmail($pdo, $email);
    $data = ['sent' => true];
    if ($user && (int)$user['ativo'] === 1) {
        $reset = createPasswordReset($pdo, (int)$user['id']);
        registrarAuditoria($pdo, (int)$user['id'], 'RESET_SENHA', 'usuarios', (int)$user['id'], 'Solicitação de redefinição de senha.');
        // Sem SMTP no ambiente local: expõe token apenas em modo debug/local para testes.
        if (authDebugEnabled()) {
            $data['reset_token'] = $reset['token'];
            $data['expires_at'] = $reset['expires_at'];
        }
    }

    apiSuccess($data, 'Se o e-mail estiver cadastrado, as instruções de redefinição foram geradas.');
}

function resetPasswordController(): void
{
    $body = getJsonInput();
    $token = trim((string)($body['token'] ?? ''));
    $nova = (string)($body['nova_senha'] ?? '');
    $confirm = (string)($body['confirmacao'] ?? $body['confirmar_senha'] ?? '');

    $errors = [];
    if ($token === '') $errors['token'] = ['Token é obrigatório.'];
    if (strlen($nova) < 6) $errors['nova_senha'] = ['A nova senha deve ter no mínimo 6 caracteres.'];
    if ($confirm !== '' && $confirm !== $nova) $errors['confirmacao'] = ['A confirmação da senha não confere.'];
    if (!empty($errors)) apiError('Dados inválidos.', 422, $errors);

    $pdo = db();
    $reset = findValidPasswordReset($pdo, $token);
    if (!$reset) apiError('Token inválido ou expirado.', 422, ['token' => ['Token inválido ou expirado.']]);

    $user = findUserById($pdo, (int)$reset['usuario_id']);
    if (!$user) apiError('Usuário não encontrado.', 404);

    $hash = password_hash($nova, PASSWORD_DEFAULT);
    updateUserPassword($pdo, (int)$user['id'], $hash);
    markPasswordResetUsed($pdo, (int)$reset['id']);
    revokeAllUserSessions($pdo, (int)$user['id']);
    registrarAuditoria($pdo, (int)$user['id'], 'RESET_SENHA_OK', 'usuarios', (int)$user['id'], 'Senha redefinida via token.');

    apiSuccess(null, 'Senha redefinida com sucesso. Faça login com a nova senha.');
}
