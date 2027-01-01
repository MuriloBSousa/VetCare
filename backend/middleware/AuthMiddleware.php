<?php
declare(strict_types=1);

function getBearerToken(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($header === '' && function_exists('getallheaders')) {
        $headers = getallheaders();
        $header = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    }

    if (!is_string($header) || $header === '') return null;
    if (!preg_match('/^Bearer\s+(.+)$/i', trim($header), $m)) return null;
    $token = trim($m[1]);
    return $token !== '' ? $token : null;
}

function requireAuth(PDO $pdo): array
{
    $token = getBearerToken();
    if (!$token) {
        apiError('Token de autenticação ausente.', 401);
    }

    $tokenHash = hash('sha256', $token);
    $session = findValidSessionByTokenHash($pdo, $tokenHash);
    if (!$session) {
        apiError('Sessão inválida ou expirada.', 401);
    }

    $user = findUserById($pdo, (int) $session['usuario_id']);
    if (!$user || (int) $user['ativo'] !== 1) {
        apiError('Usuário inválido ou inativo.', 401);
    }

    $roles = getUserRoles($pdo, (int) $user['id']);
    $permissions = getUserPermissions($pdo, (int) $user['id']);

    return [
        'session' => $session,
        'user' => $user,
        'roles' => $roles,
        'permissions' => $permissions,
    ];
}

function requireRole(array $auth, array $allowedSlugs): void
{
    $slugs = array_map(fn($r) => $r['slug'] ?? '', $auth['roles'] ?? []);
    foreach ($allowedSlugs as $slug) {
        if (in_array($slug, $slugs, true)) return;
    }
    apiError('Acesso negado para este perfil.', 403);
}

function requirePermission(array $auth, string $permission): void
{
    $roles = array_map(fn($r) => $r['slug'] ?? '', $auth['roles'] ?? []);
    if (in_array('admin', $roles, true)) return; // admin tem acesso total
    $permissions = $auth['permissions'] ?? [];
    if (!in_array($permission, $permissions, true)) {
        apiError('Você não tem permissão para esta ação.', 403, [
            'permission' => $permission,
        ]);
    }
}

function isAdmin(array $auth): bool {
    $roles = array_map(fn($r) => $r['slug'] ?? '', $auth['roles'] ?? []);
    return in_array('admin', $roles, true);
}
