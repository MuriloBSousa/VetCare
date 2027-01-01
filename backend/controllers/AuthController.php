<?php
declare(strict_types=1);

function passwordStrengthErrors(string $senha): array {
    $errs = [];
    if (strlen($senha) < 6) $errs[] = 'A senha deve ter no mínimo 6 caracteres.';
    if (!preg_match('/[A-Z]/', $senha)) $errs[] = 'A senha deve conter pelo menos 1 letra maiúscula.';
    if (!preg_match('/[0-9]/', $senha)) $errs[] = 'A senha deve conter pelo menos 1 número.';
    if (!preg_match('/[^A-Za-z0-9]/', $senha)) $errs[] = 'A senha deve conter pelo menos 1 caractere especial.';
    return $errs;
}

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
    $pwErrs = passwordStrengthErrors($nova);
    if (!empty($pwErrs)) $errors['nova_senha'] = $pwErrs;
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
    $pwErrs = passwordStrengthErrors($nova);
    if (!empty($pwErrs)) $errors['nova_senha'] = $pwErrs;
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


function registerPublicController(): void
{
    $body = getJsonInput();
    $nome = trim((string)($body['nome'] ?? ''));
    $email = trim((string)($body['email'] ?? ''));
    $senha = (string)($body['senha'] ?? '');
    $confirm = (string)($body['confirmacao'] ?? $body['confirmar_senha'] ?? '');
    $telefone = trim((string)($body['telefone'] ?? ''));
    $perfil = trim((string)($body['perfil'] ?? 'tutor'));
    $crmv = trim((string)($body['crmv'] ?? ''));
    $especialidade = trim((string)($body['especialidade'] ?? ''));

    $errors = [];
    if ($nome === '') $errors['nome'] = ['Nome é obrigatório.'];
    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = ['E-mail inválido.'];
    $pwErrs = passwordStrengthErrors($senha);
    if (!empty($pwErrs)) $errors['senha'] = $pwErrs;
    if ($confirm !== '' && $confirm !== $senha) $errors['confirmacao'] = ['A confirmação da senha não confere.'];
    if (!in_array($perfil, ['tutor', 'veterinario'], true)) $errors['perfil'] = ['Selecione um perfil válido (Tutor ou Veterinário).'];
    if ($perfil === 'veterinario' && $crmv === '') $errors['crmv'] = ['CRMV é obrigatório para veterinário.'];
    if (!empty($errors)) apiError('Dados inválidos.', 422, $errors);

    $pdo = db();
    if (emailExists($pdo, strtolower($email))) apiError('Este e-mail já está cadastrado.', 422, ['email' => ['Este e-mail já está cadastrado.']]);

    $role = findRoleBySlug($pdo, $perfil);
    if (!$role) apiError('Perfil não encontrado.', 500);

    $pdo->beginTransaction();
    try {
        $userId = createUser($pdo, [
            'nome' => $nome,
            'email' => strtolower($email),
            'senha_hash' => password_hash($senha, PASSWORD_DEFAULT),
            'telefone' => $telefone ?: null,
            'cpf' => null,
            'ativo' => 1,
        ]);
        replaceUserRole($pdo, $userId, (int)$role['id']);
        if ($perfil === 'tutor') {
            upsertTutorProfile($pdo, $userId, [
                'nome' => $nome, 'email' => strtolower($email), 'telefone' => $telefone ?: null,
                'cpf' => null, 'endereco' => null, 'cidade' => null, 'ativo' => 1,
            ]);
        } else {
            upsertVeterinarioProfile($pdo, $userId, [
                'nome' => $nome, 'email' => strtolower($email), 'telefone' => $telefone ?: null,
                'crmv' => $crmv, 'especialidade' => $especialidade ?: null, 'ativo' => 1,
            ]);
        }
        registrarAuditoria($pdo, $userId, 'CRIAR', 'usuarios', $userId, 'Cadastro público (' . $perfil . ').');
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }

    $user = findUserById($pdo, $userId);
    $roles = getUserRoles($pdo, $userId);
    $permissions = getUserPermissions($pdo, $userId);

    $token = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $token);
    $expiresAt = (new DateTimeImmutable('+1 day'))->format('Y-m-d H:i:s');
    $ip = $_SERVER['REMOTE_ADDR'] ?? null;
    $userAgent = isset($_SERVER['HTTP_USER_AGENT']) ? substr((string) $_SERVER['HTTP_USER_AGENT'], 0, 255) : null;
    createUserSession($pdo, $userId, $tokenHash, $ip, $userAgent, $expiresAt);

    apiSuccess([
        'token' => $token,
        'token_type' => 'Bearer',
        'expires_at' => $expiresAt,
        'user' => [
            'id' => (int)$user['id'],
            'nome' => $user['nome'],
            'email' => $user['email'],
            'telefone' => $user['telefone'],
            'cpf' => $user['cpf'],
            'ativo' => (bool)$user['ativo'],
            'papeis' => $roles,
            'permissoes' => $permissions,
        ],
    ], 'Conta criada com sucesso.', 201);
}

function googleAuthUrlController(): void
{
    $clientId = trim((string)(getenv('GOOGLE_CLIENT_ID') ?: ''));
    $redirectUri = trim((string)(getenv('GOOGLE_REDIRECT_URI') ?: ''));
    if ($clientId === '' || $redirectUri === '') {
        apiError('Login com Google não configurado. Defina GOOGLE_CLIENT_ID e GOOGLE_REDIRECT_URI no .env do backend.', 400);
    }
    $perfil = trim((string)($_GET['perfil'] ?? 'tutor'));
    if (!in_array($perfil, ['tutor', 'veterinario'], true)) $perfil = 'tutor';
    $state = bin2hex(random_bytes(16));
    $_SESSION['google_oauth_state'] = $state;
    $_SESSION['google_oauth_perfil'] = $perfil;
    $params = http_build_query([
        'client_id' => $clientId,
        'redirect_uri' => $redirectUri,
        'response_type' => 'code',
        'scope' => 'openid email profile',
        'state' => $state,
        'prompt' => 'select_account',
        'access_type' => 'online',
    ]);
    apiSuccess(['url' => 'https://accounts.google.com/o/oauth2/v2/auth?' . $params], 'URL gerada.');
}

function googleCallbackController(): void
{
    $code = trim((string)($_GET['code'] ?? ''));
    $state = trim((string)($_GET['state'] ?? ''));
    $frontend = trim((string)(getenv('FRONTEND_URL') ?: 'http://localhost:5173'));

    $fail = function(string $msg) use ($frontend) {
        $url = $frontend . (str_contains($frontend,'?') ? '&' : '/?') . 'google_error=' . urlencode($msg);
        header('Location: ' . $url);
        exit;
    };

    if ($code === '') $fail('Código do Google ausente.');
    $sessionState = $_SESSION['google_oauth_state'] ?? '';
    $perfil = (string)($_SESSION['google_oauth_perfil'] ?? 'tutor');
    if (!in_array($perfil, ['tutor','veterinario'], true)) $perfil = 'tutor';
    if ($sessionState && $state !== $sessionState) $fail('Estado OAuth inválido. Tente novamente.');
    unset($_SESSION['google_oauth_state'], $_SESSION['google_oauth_perfil']);

    $clientId = trim((string)(getenv('GOOGLE_CLIENT_ID') ?: ''));
    $clientSecret = trim((string)(getenv('GOOGLE_CLIENT_SECRET') ?: ''));
    $redirectUri = trim((string)(getenv('GOOGLE_REDIRECT_URI') ?: ''));
    if ($clientId === '' || $clientSecret === '' || $redirectUri === '') $fail('Google OAuth não configurado no servidor.');

    // troca code por token
    $tokenRes = @file_get_contents('https://oauth2.googleapis.com/token', false, stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => "Content-Type: application/x-www-form-urlencoded
",
            'content' => http_build_query([
                'code' => $code,
                'client_id' => $clientId,
                'client_secret' => $clientSecret,
                'redirect_uri' => $redirectUri,
                'grant_type' => 'authorization_code',
            ]),
            'ignore_errors' => true,
            'timeout' => 15,
        ]
    ]));
    $tokenData = json_decode((string)$tokenRes, true);
    $accessToken = $tokenData['access_token'] ?? null;
    if (!$accessToken) $fail('Falha ao autenticar com o Google.');

    $infoRes = @file_get_contents('https://www.googleapis.com/oauth2/v2/userinfo', false, stream_context_create([
        'http' => [
            'method' => 'GET',
            'header' => "Authorization: Bearer {$accessToken}
",
            'ignore_errors' => true,
            'timeout' => 15,
        ]
    ]));
    $info = json_decode((string)$infoRes, true);
    $email = strtolower(trim((string)($info['email'] ?? '')));
    $nome = trim((string)($info['name'] ?? ''));
    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) $fail('Não foi possível obter o e-mail da conta Google.');

    $pdo = db();
    $user = findUserByEmail($pdo, $email);
    if (!$user) {
        $role = findRoleBySlug($pdo, $perfil);
        if (!$role) $fail('Perfil não encontrado.');
        $pdo->beginTransaction();
        try {
            $userId = createUser($pdo, [
                'nome' => $nome !== '' ? $nome : $email,
                'email' => $email,
                'senha_hash' => password_hash(bin2hex(random_bytes(16)), PASSWORD_DEFAULT),
                'telefone' => null,
                'cpf' => null,
                'ativo' => 1,
            ]);
            replaceUserRole($pdo, $userId, (int)$role['id']);
            if ($perfil === 'veterinario') {
                $crmvAuto = 'PENDENTE-' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 8));
                upsertVeterinarioProfile($pdo, $userId, [
                    'nome'=>$nome !== '' ? $nome : $email,'email'=>$email,'telefone'=>null,
                    'crmv'=>$crmvAuto,'especialidade'=>null,'ativo'=>1
                ]);
            } else {
                upsertTutorProfile($pdo, $userId, [
                    'nome'=>$nome !== '' ? $nome : $email,'email'=>$email,'telefone'=>null,
                    'cpf'=>null,'endereco'=>null,'cidade'=>null,'ativo'=>1
                ]);
            }
            registrarAuditoria($pdo, $userId, 'CRIAR', 'usuarios', $userId, 'Cadastro via Google (' . $perfil . ').');
            $pdo->commit();
            $user = findUserById($pdo, $userId);
        } catch (Throwable $e) {
            $pdo->rollBack();
            $fail('Erro ao criar conta com Google.');
        }
    }

    if ((int)$user['ativo'] !== 1) $fail('Usuário inativo. Procure o administrador.');

    $token = bin2hex(random_bytes(32));
    $tokenHash = hash('sha256', $token);
    $expiresAt = (new DateTimeImmutable('+1 day'))->format('Y-m-d H:i:s');
    $ip = $_SERVER['REMOTE_ADDR'] ?? null;
    $userAgent = isset($_SERVER['HTTP_USER_AGENT']) ? substr((string) $_SERVER['HTTP_USER_AGENT'], 0, 255) : null;
    createUserSession($pdo, (int)$user['id'], $tokenHash, $ip, $userAgent, $expiresAt);
    updateLastLogin($pdo, (int)$user['id']);
    registrarAuditoria($pdo, (int)$user['id'], 'LOGIN_GOOGLE', 'usuarios', (int)$user['id'], 'Login via Google.');

    $url = $frontend . (str_contains($frontend,'?') ? '&' : '/?') . 'google_token=' . urlencode($token);
    header('Location: ' . $url);
    exit;
}
