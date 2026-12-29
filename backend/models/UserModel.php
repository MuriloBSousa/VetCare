<?php
declare(strict_types=1);

function findUserByEmail(PDO $pdo, string $email): ?array
{
    $stmt = $pdo->prepare('SELECT id, nome, email, senha_hash, telefone, cpf, ativo FROM usuarios WHERE email = ? LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    return $user ?: null;
}

function findUserById(PDO $pdo, int $userId): ?array
{
    $stmt = $pdo->prepare('SELECT id, nome, email, telefone, cpf, ativo, ultimo_login_em, created_at, updated_at FROM usuarios WHERE id = ? LIMIT 1');
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    return $user ?: null;
}

function getUserRoles(PDO $pdo, int $userId): array
{
    $stmt = $pdo->prepare(
        'SELECT p.id, p.nome, p.slug
         FROM papeis p
         INNER JOIN usuario_papel up ON up.papel_id = p.id
         WHERE up.usuario_id = ?
         ORDER BY p.id'
    );
    $stmt->execute([$userId]);
    return $stmt->fetchAll();
}

function getUserPermissions(PDO $pdo, int $userId): array
{
    $stmt = $pdo->prepare(
        'SELECT DISTINCT perm.chave
         FROM permissoes perm
         INNER JOIN papel_permissao pp ON pp.permissao_id = perm.id
         INNER JOIN usuario_papel up ON up.papel_id = pp.papel_id
         WHERE up.usuario_id = ?
         ORDER BY perm.chave'
    );
    $stmt->execute([$userId]);
    return array_map(fn($r) => $r['chave'], $stmt->fetchAll());
}

function updateLastLogin(PDO $pdo, int $userId): void
{
    $stmt = $pdo->prepare('UPDATE usuarios SET ultimo_login_em = NOW() WHERE id = ?');
    $stmt->execute([$userId]);
}

function createUserSession(PDO $pdo, int $userId, string $tokenHash, ?string $ip, ?string $userAgent, string $expiresAt): int
{
    $stmt = $pdo->prepare(
        'INSERT INTO usuario_sessoes (usuario_id, token_hash, ip, user_agent, expira_em)
         VALUES (?, ?, ?, ?, ?)'
    );
    $stmt->execute([$userId, $tokenHash, $ip, $userAgent, $expiresAt]);
    return (int) $pdo->lastInsertId();
}

function findValidSessionByTokenHash(PDO $pdo, string $tokenHash): ?array
{
    $stmt = $pdo->prepare(
        'SELECT id, usuario_id, expira_em, revogado_em
         FROM usuario_sessoes
         WHERE token_hash = ?
         LIMIT 1'
    );
    $stmt->execute([$tokenHash]);
    $session = $stmt->fetch();
    if (!$session) return null;
    if (!empty($session['revogado_em'])) return null;
    if (strtotime((string) $session['expira_em']) <= time()) return null;
    return $session;
}

function revokeSessionById(PDO $pdo, int $sessionId): void
{
    $stmt = $pdo->prepare('UPDATE usuario_sessoes SET revogado_em = NOW() WHERE id = ? AND revogado_em IS NULL');
    $stmt->execute([$sessionId]);
}

function listUsers(PDO $pdo, array $filters = []): array
{
    $where = [];
    $params = [];
    $q = trim((string)($filters['q'] ?? ''));
    if ($q !== '') {
        $where[] = '(u.nome LIKE ? OR u.email LIKE ? OR u.cpf LIKE ?)';
        $like = '%' . $q . '%';
        array_push($params, $like, $like, $like);
    }
    if (isset($filters['ativo']) && $filters['ativo'] !== '') {
        $where[] = 'u.ativo = ?';
        $params[] = (int)!!$filters['ativo'];
    }
    $perfil = trim((string)($filters['perfil'] ?? ''));
    $join = '';
    if ($perfil !== '') {
        $join = ' INNER JOIN usuario_papel upf ON upf.usuario_id = u.id INNER JOIN papeis pf ON pf.id = upf.papel_id ';
        $where[] = 'pf.slug = ?';
        $params[] = $perfil;
    }
    $whereSql = $where ? (' WHERE ' . implode(' AND ', $where)) : '';

    $countStmt = $pdo->prepare('SELECT COUNT(DISTINCT u.id) as total FROM usuarios u' . $join . $whereSql);
    $countStmt->execute($params);
    $total = (int)($countStmt->fetch()['total'] ?? 0);

    $sql = 'SELECT DISTINCT u.id, u.nome, u.email, u.telefone, u.cpf, u.ativo, u.ultimo_login_em, u.created_at, u.updated_at
         FROM usuarios u' . $join . $whereSql . ' ORDER BY u.id DESC';
    if (!empty($filters['limit'])) {
        $sql .= ' LIMIT ' . (int)$filters['limit'] . ' OFFSET ' . (int)($filters['offset'] ?? 0);
    }
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $users = $stmt->fetchAll();

    foreach ($users as &$user) {
        $user['id'] = (int) $user['id'];
        $user['ativo'] = (bool) $user['ativo'];
        $user['papeis'] = getUserRoles($pdo, (int) $user['id']);
    }
    unset($user);

    return ['items' => $users, 'total' => $total];
}

function findRoleBySlug(PDO $pdo, string $slug): ?array
{
    $stmt = $pdo->prepare('SELECT id, nome, slug FROM papeis WHERE slug = ? LIMIT 1');
    $stmt->execute([$slug]);
    $role = $stmt->fetch();
    return $role ?: null;
}

function replaceUserRole(PDO $pdo, int $userId, int $roleId): void
{
    $pdo->prepare('DELETE FROM usuario_papel WHERE usuario_id = ?')->execute([$userId]);
    $pdo->prepare('INSERT INTO usuario_papel (usuario_id, papel_id) VALUES (?, ?)')->execute([$userId, $roleId]);
}

function emailExists(PDO $pdo, string $email, ?int $ignoreId = null): bool
{
    $sql = 'SELECT id FROM usuarios WHERE email = ?';
    $params = [$email];
    if ($ignoreId !== null) { $sql .= ' AND id <> ?'; $params[] = $ignoreId; }
    $sql .= ' LIMIT 1';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return (bool) $stmt->fetch();
}

function cpfExists(PDO $pdo, string $cpf, ?int $ignoreId = null): bool
{
    $sql = 'SELECT id FROM usuarios WHERE cpf = ?';
    $params = [$cpf];
    if ($ignoreId !== null) { $sql .= ' AND id <> ?'; $params[] = $ignoreId; }
    $sql .= ' LIMIT 1';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return (bool) $stmt->fetch();
}

function createUser(PDO $pdo, array $data): int
{
    $stmt = $pdo->prepare(
        'INSERT INTO usuarios (nome, email, senha_hash, telefone, cpf, ativo)
         VALUES (?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $data['nome'],
        $data['email'],
        $data['senha_hash'],
        $data['telefone'] ?? null,
        $data['cpf'] ?? null,
        isset($data['ativo']) ? (int) $data['ativo'] : 1,
    ]);
    return (int) $pdo->lastInsertId();
}

function updateUser(PDO $pdo, int $id, array $data): void
{
    $stmt = $pdo->prepare(
        'UPDATE usuarios SET nome = ?, email = ?, telefone = ?, cpf = ?, ativo = ? WHERE id = ?'
    );
    $stmt->execute([
        $data['nome'],
        $data['email'],
        $data['telefone'] ?? null,
        $data['cpf'] ?? null,
        isset($data['ativo']) ? (int) $data['ativo'] : 1,
        $id
    ]);
}

function updateUserPassword(PDO $pdo, int $id, string $senhaHash): void
{
    $stmt = $pdo->prepare('UPDATE usuarios SET senha_hash = ? WHERE id = ?');
    $stmt->execute([$senhaHash, $id]);
}

function setUserActive(PDO $pdo, int $id, bool $ativo): void
{
    $stmt = $pdo->prepare('UPDATE usuarios SET ativo = ? WHERE id = ?');
    $stmt->execute([(int)$ativo, $id]);
}

function upsertTutorProfile(PDO $pdo, int $usuarioId, array $data): void
{
    $exists = $pdo->prepare('SELECT id FROM tutores WHERE usuario_id = ? LIMIT 1');
    $exists->execute([$usuarioId]);
    $row = $exists->fetch();
    if ($row) {
        $stmt = $pdo->prepare('UPDATE tutores SET nome=?, email=?, telefone=?, cpf=?, endereco=?, cidade=?, ativo=? WHERE usuario_id=?');
        $stmt->execute([$data['nome'], $data['email'], $data['telefone'] ?? null, $data['cpf'] ?? null, $data['endereco'] ?? null, $data['cidade'] ?? null, (int)($data['ativo'] ?? 1), $usuarioId]);
    } else {
        $stmt = $pdo->prepare('INSERT INTO tutores (usuario_id, nome, email, telefone, cpf, endereco, cidade, ativo) VALUES (?,?,?,?,?,?,?,?)');
        $stmt->execute([$usuarioId, $data['nome'], $data['email'], $data['telefone'] ?? null, $data['cpf'] ?? null, $data['endereco'] ?? null, $data['cidade'] ?? null, (int)($data['ativo'] ?? 1)]);
    }
}

function upsertVeterinarioProfile(PDO $pdo, int $usuarioId, array $data): void
{
    $exists = $pdo->prepare('SELECT id FROM veterinarios WHERE usuario_id = ? LIMIT 1');
    $exists->execute([$usuarioId]);
    $row = $exists->fetch();
    if ($row) {
        $stmt = $pdo->prepare('UPDATE veterinarios SET nome=?, email=?, telefone=?, crmv=?, especialidade=?, ativo=? WHERE usuario_id=?');
        $stmt->execute([$data['nome'], $data['email'], $data['telefone'] ?? null, $data['crmv'] ?? null, $data['especialidade'] ?? null, (int)($data['ativo'] ?? 1), $usuarioId]);
    } else {
        $stmt = $pdo->prepare('INSERT INTO veterinarios (usuario_id, nome, email, telefone, crmv, especialidade, ativo) VALUES (?,?,?,?,?,?,?)');
        $stmt->execute([$usuarioId, $data['nome'], $data['email'], $data['telefone'] ?? null, $data['crmv'] ?? null, $data['especialidade'] ?? null, (int)($data['ativo'] ?? 1)]);
    }
}
