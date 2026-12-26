<?php
declare(strict_types=1);

function listAgendamentos(PDO $pdo, ?int $tutorId = null): array
{
    $sql = 'SELECT ag.id, ag.tutor_id, ag.animal_id, ag.veterinario_id, ag.servico_id, ag.inicio_em, ag.duracao_minutos, ag.motivo, ag.observacoes, ag.status,
                   ag.confirmado_em, ag.cancelado_em, ag.concluido_em, ag.recusado_em, ag.created_at,
                   t.nome AS tutor_nome, a.nome AS animal_nome, v.nome AS veterinario_nome, s.nome AS servico_nome
            FROM agendamentos ag
            INNER JOIN tutores t ON t.id = ag.tutor_id
            INNER JOIN animais a ON a.id = ag.animal_id
            INNER JOIN veterinarios v ON v.id = ag.veterinario_id
            INNER JOIN servicos_produtos s ON s.id = ag.servico_id';
    $params = [];
    if ($tutorId !== null) { $sql .= ' WHERE ag.tutor_id = ?'; $params[] = $tutorId; }
    $sql .= ' ORDER BY ag.inicio_em DESC, ag.id DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchAll();
}

function findAgendamentoById(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare(
        'SELECT ag.id, ag.tutor_id, ag.animal_id, ag.veterinario_id, ag.servico_id, ag.inicio_em, ag.duracao_minutos, ag.motivo, ag.observacoes, ag.status,
                ag.confirmado_em, ag.cancelado_em, ag.concluido_em, ag.recusado_em, ag.created_at,
                t.nome AS tutor_nome, a.nome AS animal_nome, v.nome AS veterinario_nome, s.nome AS servico_nome
         FROM agendamentos ag
         INNER JOIN tutores t ON t.id = ag.tutor_id
         INNER JOIN animais a ON a.id = ag.animal_id
         INNER JOIN veterinarios v ON v.id = ag.veterinario_id
         INNER JOIN servicos_produtos s ON s.id = ag.servico_id
         WHERE ag.id = ? LIMIT 1'
    );
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function findServicoById(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare('SELECT id, nome, tipo, preco, duracao_minutos, ativo FROM servicos_produtos WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function findVeterinarioById(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare('SELECT id, nome, ativo FROM veterinarios WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function hasAgendamentoConflict(PDO $pdo, int $vetId, string $inicio, int $duracao, ?int $ignoreId = null): bool
{
    $sql = "SELECT id FROM agendamentos
            WHERE veterinario_id = ?
              AND status = 'confirmado'
              AND inicio_em < DATE_ADD(?, INTERVAL ? MINUTE)
              AND DATE_ADD(inicio_em, INTERVAL duracao_minutos MINUTE) > ?";
    $params = [$vetId, $inicio, $duracao, $inicio];
    if ($ignoreId !== null) { $sql .= " AND id <> ?"; $params[] = $ignoreId; }
    $sql .= " LIMIT 1";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return (bool)$stmt->fetch();
}

function createAgendamento(PDO $pdo, array $data): int
{
    $stmt = $pdo->prepare(
        'INSERT INTO agendamentos (tutor_id, animal_id, veterinario_id, servico_id, inicio_em, duracao_minutos, motivo, observacoes, status, created_by)
         VALUES (?,?,?,?,?,?,?,?,?,?)'
    );
    $stmt->execute([
        $data['tutor_id'], $data['animal_id'], $data['veterinario_id'], $data['servico_id'],
        $data['inicio_em'], $data['duracao_minutos'], $data['motivo'] ?? null, $data['observacoes'] ?? null,
        'pendente', $data['created_by'] ?? null
    ]);
    return (int)$pdo->lastInsertId();
}

function updateAgendamentoStatus(PDO $pdo, int $id, string $status): void
{
    $map = [
        'confirmado' => 'confirmado_em = NOW(), cancelado_em = NULL, concluido_em = NULL, recusado_em = NULL',
        'cancelado'  => 'cancelado_em = NOW()',
        'recusado'   => 'recusado_em = NOW()',
        'concluido'  => 'concluido_em = NOW()',
        'pendente'   => 'confirmado_em = NULL, cancelado_em = NULL, concluido_em = NULL, recusado_em = NULL',
    ];
    $extra = $map[$status] ?? '';
    $sql = "UPDATE agendamentos SET status = ?" . ($extra ? ", $extra" : "") . " WHERE id = ?";
    $stmt = $pdo->prepare($sql);
    $stmt->execute([$status, $id]);
}