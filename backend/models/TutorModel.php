<?php
declare(strict_types=1);

function listTutores(PDO $pdo): array
{
    $stmt = $pdo->query('SELECT id, usuario_id, nome, cpf, telefone, email, endereco, cidade, observacoes, created_at, updated_at FROM tutores ORDER BY id DESC');
    return $stmt->fetchAll();
}

function findTutorById(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare('SELECT id, usuario_id, nome, cpf, telefone, email, endereco, cidade, observacoes, created_at, updated_at FROM tutores WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function createTutor(PDO $pdo, array $data): int
{
    $stmt = $pdo->prepare('INSERT INTO tutores (usuario_id, nome, cpf, telefone, email, endereco, cidade, observacoes) VALUES (?,?,?,?,?,?,?,?)');
    $stmt->execute([
        $data['usuario_id'] ?? null,
        $data['nome'],
        $data['cpf'] ?? null,
        $data['telefone'] ?? null,
        $data['email'] ?? null,
        $data['endereco'] ?? null,
        $data['cidade'] ?? null,
        $data['observacoes'] ?? null,
    ]);
    return (int)$pdo->lastInsertId();
}

function updateTutor(PDO $pdo, int $id, array $data): void
{
    $stmt = $pdo->prepare('UPDATE tutores SET nome=?, cpf=?, telefone=?, email=?, endereco=?, cidade=?, observacoes=? WHERE id=?');
    $stmt->execute([
        $data['nome'],
        $data['cpf'] ?? null,
        $data['telefone'] ?? null,
        $data['email'] ?? null,
        $data['endereco'] ?? null,
        $data['cidade'] ?? null,
        $data['observacoes'] ?? null,
        $id,
    ]);
}

function getTutorByUsuarioId(PDO $pdo, int $usuarioId): ?array
{
    $stmt = $pdo->prepare('SELECT id, usuario_id, nome, cpf, telefone, email, endereco, cidade, observacoes, created_at, updated_at FROM tutores WHERE usuario_id = ? LIMIT 1');
    $stmt->execute([$usuarioId]);
    $row = $stmt->fetch();
    return $row ?: null;
}