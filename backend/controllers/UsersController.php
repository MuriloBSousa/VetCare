<?php
declare(strict_types=1);

function userPayload(array $user, array $roles): array
{
    return [
        'id' => (int) $user['id'],
        'nome' => $user['nome'],
        'email' => $user['email'],
        'telefone' => $user['telefone'] ?? null,
        'cpf' => $user['cpf'] ?? null,
        'ativo' => (bool) $user['ativo'],
        'ultimo_login_em' => $user['ultimo_login_em'] ?? null,
        'created_at' => $user['created_at'] ?? null,
        'updated_at' => $user['updated_at'] ?? null,
        'papeis' => $roles,
    ];
}

function validateUserInput(array $body, bool $isCreate = true): array
{
    $errors = [];
    $nome = trim((string) ($body['nome'] ?? ''));
    $email = trim((string) ($body['email'] ?? ''));
    $senha = (string) ($body['senha'] ?? '');
    $perfil = trim((string) ($body['perfil'] ?? $body['role'] ?? ''));
    $cpf = trim((string) ($body['cpf'] ?? ''));
    $telefone = trim((string) ($body['telefone'] ?? ''));

    if ($nome === '') $errors['nome'] = ['Nome é obrigatório.'];
    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) $errors['email'] = ['E-mail inválido.'];
    if ($isCreate && strlen($senha) < 6) $errors['senha'] = ['Senha deve ter no mínimo 6 caracteres.'];
    if (!$isCreate && $senha !== '' && strlen($senha) < 6) $errors['senha'] = ['Senha deve ter no mínimo 6 caracteres.'];
    if ($perfil === '' || !in_array($perfil, ['admin', 'veterinario', 'tutor'], true)) $errors['perfil'] = ['Perfil inválido.'];
    if ($perfil === 'veterinario' && trim((string)($body['crmv'] ?? '')) === '') $errors['crmv'] = ['CRMV é obrigatório para veterinário.'];

    return [$errors, [
        'nome' => $nome,
        'email' => strtolower($email),
        'senha' => $senha,
        'perfil' => $perfil,
        'cpf' => $cpf !== '' ? $cpf : null,
        'telefone' => $telefone !== '' ? $telefone : null,
        'ativo' => array_key_exists('ativo', $body) ? (bool)$body['ativo'] : true,
        'crmv' => trim((string)($body['crmv'] ?? '')) ?: null,
        'especialidade' => trim((string)($body['especialidade'] ?? '')) ?: null,
        'endereco' => trim((string)($body['endereco'] ?? '')) ?: null,
        'cidade' => trim((string)($body['cidade'] ?? '')) ?: null,
    ]];
}

function listUsersController(): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    requirePermission($auth, 'usuarios.ver');

    $pg = paginationParams(10, 100);
    $filters = [
        'q' => $_GET['q'] ?? '',
        'perfil' => $_GET['perfil'] ?? ($_GET['role'] ?? ''),
        'ativo' => $_GET['ativo'] ?? '',
    ];
    $usePaging = isset($_GET['page']) || isset($_GET['per_page']);
    if ($usePaging) { $filters['limit'] = $pg['per_page']; $filters['offset'] = $pg['offset']; }

    $result = listUsers($pdo, $filters);
    $meta = $usePaging ? paginationMeta((int)$result['total'], $pg['page'], $pg['per_page']) : null;
    $payload = ['items' => $result['items'], 'total' => (int)$result['total']];
    if ($meta) $payload['meta'] = $meta;
    apiSuccess($payload, 'Usuários listados com sucesso.');
}

function showUserController(int $id): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    requirePermission($auth, 'usuarios.ver');

    $user = findUserById($pdo, $id);
    if (!$user) apiError('Usuário não encontrado.', 404);

    apiSuccess(['user' => userPayload($user, getUserRoles($pdo, $id))], 'Usuário encontrado.');
}

function createUserController(): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    requirePermission($auth, 'usuarios.criar');

    $body = getJsonInput();
    [$errors, $data] = validateUserInput($body, true);
    if (!empty($errors)) apiError('Dados inválidos.', 422, $errors);

    if (emailExists($pdo, $data['email'])) apiError('E-mail já cadastrado.', 422, ['email' => ['E-mail já cadastrado.']]);
    if ($data['cpf'] && cpfExists($pdo, $data['cpf'])) apiError('CPF já cadastrado.', 422, ['cpf' => ['CPF já cadastrado.']]);

    $role = findRoleBySlug($pdo, $data['perfil']);
    if (!$role) apiError('Perfil não encontrado.', 422, ['perfil' => ['Perfil não encontrado.']]);

    $pdo->beginTransaction();
    try {
        $data['senha_hash'] = password_hash($data['senha'], PASSWORD_DEFAULT);
        $userId = createUser($pdo, $data);
        replaceUserRole($pdo, $userId, (int)$role['id']);

        if ($data['perfil'] === 'tutor') {
            upsertTutorProfile($pdo, $userId, $data);
        } elseif ($data['perfil'] === 'veterinario') {
            upsertVeterinarioProfile($pdo, $userId, $data);
        }

        registrarAuditoria($pdo, (int)$auth['user']['id'], 'CRIAR', 'usuarios', $userId, 'Usuário cadastrado: ' . $data['nome'] . ' (' . $data['perfil'] . ')');

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }

    $user = findUserById($pdo, $userId);
    apiSuccess(['user' => userPayload($user, getUserRoles($pdo, $userId))], 'Usuário cadastrado com sucesso.', 201);
}

function updateUserController(int $id): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    requirePermission($auth, 'usuarios.editar');

    $existing = findUserById($pdo, $id);
    if (!$existing) apiError('Usuário não encontrado.', 404);

    $body = getJsonInput();
    [$errors, $data] = validateUserInput($body, false);
    if (!empty($errors)) apiError('Dados inválidos.', 422, $errors);

    if (emailExists($pdo, $data['email'], $id)) apiError('E-mail já cadastrado.', 422, ['email' => ['E-mail já cadastrado.']]);
    if ($data['cpf'] && cpfExists($pdo, $data['cpf'], $id)) apiError('CPF já cadastrado.', 422, ['cpf' => ['CPF já cadastrado.']]);

    $role = findRoleBySlug($pdo, $data['perfil']);
    if (!$role) apiError('Perfil não encontrado.', 422, ['perfil' => ['Perfil não encontrado.']]);

    $pdo->beginTransaction();
    try {
        updateUser($pdo, $id, $data);
        if (!empty($data['senha'])) updateUserPassword($pdo, $id, password_hash($data['senha'], PASSWORD_DEFAULT));
        replaceUserRole($pdo, $id, (int)$role['id']);

        if ($data['perfil'] === 'tutor') {
            upsertTutorProfile($pdo, $id, $data);
        } elseif ($data['perfil'] === 'veterinario') {
            upsertVeterinarioProfile($pdo, $id, $data);
        }

        registrarAuditoria($pdo, (int)$auth['user']['id'], 'ATUALIZAR', 'usuarios', $id, 'Usuário atualizado: ' . $data['nome'] . ' (' . $data['perfil'] . ')');
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }

    $user = findUserById($pdo, $id);
    apiSuccess(['user' => userPayload($user, getUserRoles($pdo, $id))], 'Usuário atualizado com sucesso.');
}

function setUserStatusController(int $id): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    requirePermission($auth, 'usuarios.editar');

    $existing = findUserById($pdo, $id);
    if (!$existing) apiError('Usuário não encontrado.', 404);

    $body = getJsonInput();
    $ativo = array_key_exists('ativo', $body) ? (bool)$body['ativo'] : !((bool)$existing['ativo']);

    setUserActive($pdo, $id, $ativo);
    registrarAuditoria($pdo, (int)$auth['user']['id'], $ativo ? 'ATIVAR' : 'DESATIVAR', 'usuarios', $id, 'Alteração de status do usuário #' . $id);

    $user = findUserById($pdo, $id);
    apiSuccess(['user' => userPayload($user, getUserRoles($pdo, $id))], $ativo ? 'Usuário ativado com sucesso.' : 'Usuário desativado com sucesso.');
}
