<?php
declare(strict_types=1);

function listDisponibilidades(PDO $pdo, array $filters = []): array {
    $where = ['d.ativo = 1']; $params = [];
    if (!empty($filters['veterinario_id'])) { $where[] = 'd.veterinario_id = ?'; $params[] = (int)$filters['veterinario_id']; }
    if (!empty($filters['data'])) { $where[] = 'd.data = ?'; $params[] = $filters['data']; }
    if (!empty($filters['data_inicio'])) { $where[] = 'd.data >= ?'; $params[] = $filters['data_inicio']; }
    $sql = 'SELECT d.*, v.nome AS veterinario_nome FROM veterinario_disponibilidades d INNER JOIN veterinarios v ON v.id=d.veterinario_id WHERE ' . implode(' AND ', $where) . ' ORDER BY d.data ASC, d.hora_inicio ASC, d.id ASC';
    $stmt = $pdo->prepare($sql); $stmt->execute($params); return $stmt->fetchAll();
}

function createDisponibilidade(PDO $pdo, array $data): int {
    $stmt = $pdo->prepare('INSERT INTO veterinario_disponibilidades (veterinario_id, data, hora_inicio, hora_fim, ativo) VALUES (?,?,?,?,1)');
    $stmt->execute([$data['veterinario_id'], $data['data'], $data['hora_inicio'], $data['hora_fim']]);
    return (int)$pdo->lastInsertId();
}

function deleteDisponibilidade(PDO $pdo, int $id): void {
    $stmt = $pdo->prepare('DELETE FROM veterinario_disponibilidades WHERE id = ?');
    $stmt->execute([$id]);
}

function findDisponibilidadeById(PDO $pdo, int $id): ?array {
    $stmt = $pdo->prepare('SELECT d.*, v.nome AS veterinario_nome FROM veterinario_disponibilidades d INNER JOIN veterinarios v ON v.id=d.veterinario_id WHERE d.id=? LIMIT 1');
    $stmt->execute([$id]); $r=$stmt->fetch(); return $r?:null;
}

function vetHasAnyDisponibilidade(PDO $pdo, int $vetId): bool {
    $stmt = $pdo->prepare('SELECT id FROM veterinario_disponibilidades WHERE veterinario_id=? AND ativo=1 LIMIT 1');
    $stmt->execute([$vetId]); return (bool)$stmt->fetch();
}

function isWithinDisponibilidade(PDO $pdo, int $vetId, string $inicioDb, int $duracaoMin): bool {
    // if vet has no availability configured, allow (backward compat)
    if (!vetHasAnyDisponibilidade($pdo, $vetId)) return true;
    $data = date('Y-m-d', strtotime($inicioDb));
    $horaInicio = date('H:i:s', strtotime($inicioDb));
    $horaFim = date('H:i:s', strtotime($inicioDb . " +{$duracaoMin} minutes"));
    $stmt = $pdo->prepare('SELECT id FROM veterinario_disponibilidades WHERE veterinario_id=? AND ativo=1 AND data=? AND hora_inicio <= ? AND hora_fim >= ? LIMIT 1');
    $stmt->execute([$vetId, $data, $horaInicio, $horaFim]);
    return (bool)$stmt->fetch();
}
