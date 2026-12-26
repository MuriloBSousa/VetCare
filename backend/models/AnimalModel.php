<?php
declare(strict_types=1);

function listAnimais(PDO $pdo, ?int $tutorId = null): array
{
    $sql = 'SELECT a.id, a.tutor_id, a.especie_id, a.raca_id, a.nome, a.sexo, a.nascimento, a.peso_kg, a.cor, a.alergias, a.observacoes, a.created_at, a.updated_at,
                   t.nome AS tutor_nome, e.nome AS especie_nome, r.nome AS raca_nome
            FROM animais a
            INNER JOIN tutores t ON t.id = a.tutor_id
            INNER JOIN especies e ON e.id = a.especie_id
            LEFT JOIN racas r ON r.id = a.raca_id';
    $params = [];
    if ($tutorId !== null) {
        $sql .= ' WHERE a.tutor_id = ?';
        $params[] = $tutorId;
    }
    $sql .= ' ORDER BY a.id DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchAll();
}

function findAnimalById(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare(
        'SELECT a.id, a.tutor_id, a.especie_id, a.raca_id, a.nome, a.sexo, a.nascimento, a.peso_kg, a.cor, a.alergias, a.observacoes, a.created_at, a.updated_at,
                t.nome AS tutor_nome, e.nome AS especie_nome, r.nome AS raca_nome
         FROM animais a
         INNER JOIN tutores t ON t.id = a.tutor_id
         INNER JOIN especies e ON e.id = a.especie_id
         LEFT JOIN racas r ON r.id = a.raca_id
         WHERE a.id = ? LIMIT 1'
    );
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function createAnimal(PDO $pdo, array $data): int
{
    $stmt = $pdo->prepare('INSERT INTO animais (tutor_id, especie_id, raca_id, nome, sexo, nascimento, peso_kg, cor, alergias, observacoes) VALUES (?,?,?,?,?,?,?,?,?,?)');
    $stmt->execute([
        $data['tutor_id'],
        $data['especie_id'],
        $data['raca_id'] ?? null,
        $data['nome'],
        $data['sexo'],
        $data['nascimento'] ?? null,
        $data['peso_kg'] ?? null,
        $data['cor'] ?? null,
        $data['alergias'] ?? null,
        $data['observacoes'] ?? null,
    ]);
    return (int)$pdo->lastInsertId();
}

function updateAnimal(PDO $pdo, int $id, array $data): void
{
    $stmt = $pdo->prepare('UPDATE animais SET tutor_id=?, especie_id=?, raca_id=?, nome=?, sexo=?, nascimento=?, peso_kg=?, cor=?, alergias=?, observacoes=? WHERE id=?');
    $stmt->execute([
        $data['tutor_id'],
        $data['especie_id'],
        $data['raca_id'] ?? null,
        $data['nome'],
        $data['sexo'],
        $data['nascimento'] ?? null,
        $data['peso_kg'] ?? null,
        $data['cor'] ?? null,
        $data['alergias'] ?? null,
        $data['observacoes'] ?? null,
        $id,
    ]);
}