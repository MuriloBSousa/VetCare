<?php
declare(strict_types=1);

function tutorOwnsRecord(array $auth, array $tutor): bool
{
    return isset($tutor['usuario_id']) && (int)$tutor['usuario_id'] === (int)$auth['user']['id'];
}

function listTutoresController(): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    requirePermission($auth, 'tutores.ver');

    $items = listTutores($pdo);
    apiSuccess(['items' => $items, 'total' => count($items)], 'Tutores listados com sucesso.');
}

function showTutorController(int $id): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    $tutor = findTutorById($pdo, $id);
    if (!$tutor) apiError('Tutor não encontrado.', 404);

    $canViewAll = in_array('tutores.ver', $auth['permissions'] ?? [], true);
    $isOwn = tutorOwnsRecord($auth, $tutor);
    if (!$canViewAll && !$isOwn) {
        apiError('Você não tem permissão para visualizar este tutor.', 403);
    }

    apiSuccess(['tutor' => $tutor], 'Tutor encontrado.');
}

function createTutorController(): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    requirePermission($auth, 'tutores.criar');

    $body = getJsonInput();
    $nome = trim((string)($body['nome'] ?? ''));
    if ($nome === '') apiError('Dados inválidos.', 422, ['nome' => ['Nome é obrigatório.']]);

    $data = [
        'usuario_id' => isset($body['usuario_id']) && $body['usuario_id'] !== '' ? (int)$body['usuario_id'] : null,
        'nome' => $nome,
        'cpf' => trim((string)($body['cpf'] ?? '')) ?: null,
        'telefone' => trim((string)($body['telefone'] ?? '')) ?: null,
        'email' => trim((string)($body['email'] ?? '')) ?: null,
        'endereco' => trim((string)($body['endereco'] ?? '')) ?: null,
        'cidade' => trim((string)($body['cidade'] ?? '')) ?: null,
        'observacoes' => trim((string)($body['observacoes'] ?? '')) ?: null,
    ];

    $id = createTutor($pdo, $data);
    $tutor = findTutorById($pdo, $id);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'CRIAR','tutores',$id,'Tutor cadastrado');
    apiSuccess(['tutor' => $tutor], 'Tutor cadastrado com sucesso.', 201);
}

function updateTutorController(int $id): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    requirePermission($auth, 'tutores.editar');

    $existing = findTutorById($pdo, $id);
    if (!$existing) apiError('Tutor não encontrado.', 404);

    $body = getJsonInput();
    $nome = trim((string)($body['nome'] ?? ''));
    if ($nome === '') apiError('Dados inválidos.', 422, ['nome' => ['Nome é obrigatório.']]);

    $data = [
        'nome' => $nome,
        'cpf' => trim((string)($body['cpf'] ?? '')) ?: null,
        'telefone' => trim((string)($body['telefone'] ?? '')) ?: null,
        'email' => trim((string)($body['email'] ?? '')) ?: null,
        'endereco' => trim((string)($body['endereco'] ?? '')) ?: null,
        'cidade' => trim((string)($body['cidade'] ?? '')) ?: null,
        'observacoes' => trim((string)($body['observacoes'] ?? '')) ?: null,
    ];

    updateTutor($pdo, $id, $data);
    $tutor = findTutorById($pdo, $id);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'ATUALIZAR','tutores',$id,'Tutor atualizado');
    apiSuccess(['tutor' => $tutor], 'Tutor atualizado com sucesso.');
}