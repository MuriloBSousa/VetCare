<?php
declare(strict_types=1);

function listDisponibilidadesController(): void {
    $pdo = db();
    $auth = requireAuth($pdo);
    // any authenticated user can list (tutor needs to see availability)
    $filters = [
        'veterinario_id' => $_GET['veterinario_id'] ?? null,
        'data' => $_GET['data'] ?? null,
        'data_inicio' => $_GET['data_inicio'] ?? null,
    ];
    $items = listDisponibilidades($pdo, $filters);
    apiSuccess(['items' => $items, 'total' => count($items)], 'Disponibilidades listadas.');
}

function createDisponibilidadeController(): void {
    $pdo = db();
    $auth = requireAuth($pdo);
    $canManage = in_array('agendamentos.confirmar', $auth['permissions'] ?? [], true);
    if (!$canManage) apiError('Você não tem permissão para cadastrar disponibilidade.', 403);

    $body = getJsonInput();
    $vetId = (int)($body['veterinario_id'] ?? 0);
    $data = trim((string)($body['data'] ?? ''));
    $horaInicio = trim((string)($body['hora_inicio'] ?? ''));
    $horaFim = trim((string)($body['hora_fim'] ?? ''));
    $errors = [];
    if ($vetId <= 0) $errors['veterinario_id'] = ['Veterinário é obrigatório.'];
    if ($data === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $data)) $errors['data'] = ['Data inválida.'];
    if ($horaInicio === '') $errors['hora_inicio'] = ['Hora início é obrigatória.'];
    if ($horaFim === '') $errors['hora_fim'] = ['Hora fim é obrigatória.'];
    if ($horaInicio !== '' && $horaFim !== '' && strtotime($horaFim) <= strtotime($horaInicio)) $errors['hora_fim'] = ['Hora fim deve ser maior que hora início.'];
    if (!empty($errors)) apiError('Dados inválidos.', 422, $errors);

    $vet = findVeterinarioById($pdo, $vetId);
    if (!$vet) apiError('Veterinário não encontrado.', 422);

    // if logged user is veterinarian (not admin-level by role?), force own vet when possible
    $isAdmin = isAdmin($auth);
    if (!$isAdmin) {
        // try to bind to own vet profile
        $stmt = $pdo->prepare('SELECT id FROM veterinarios WHERE usuario_id = ? LIMIT 1');
        $stmt->execute([(int)$auth['user']['id']]);
        $ownVet = $stmt->fetch();
        if ($ownVet) $vetId = (int)$ownVet['id'];
    }

    $id = createDisponibilidade($pdo, ['veterinario_id'=>$vetId,'data'=>$data,'hora_inicio'=>$horaInicio,'hora_fim'=>$horaFim]);
    $item = findDisponibilidadeById($pdo, $id);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'CRIAR','veterinario_disponibilidades',$id,'Disponibilidade cadastrada');
    apiSuccess(['disponibilidade'=>$item], 'Disponibilidade cadastrada.', 201);
}

function deleteDisponibilidadeController(int $id): void {
    $pdo = db();
    $auth = requireAuth($pdo);
    $canManage = in_array('agendamentos.confirmar', $auth['permissions'] ?? [], true);
    if (!$canManage) apiError('Você não tem permissão para remover disponibilidade.', 403);
    $existing = findDisponibilidadeById($pdo, $id);
    if (!$existing) apiError('Disponibilidade não encontrada.', 404);

    $isAdmin = isAdmin($auth);
    if (!$isAdmin) {
        $stmt = $pdo->prepare('SELECT id FROM veterinarios WHERE usuario_id = ? LIMIT 1');
        $stmt->execute([(int)$auth['user']['id']]);
        $ownVet = $stmt->fetch();
        if ($ownVet && (int)$existing['veterinario_id'] !== (int)$ownVet['id']) apiError('Você só pode remover sua própria disponibilidade.', 403);
    }

    deleteDisponibilidade($pdo, $id);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'EXCLUIR','veterinario_disponibilidades',$id,'Disponibilidade removida');
    apiSuccess(['id'=>$id], 'Disponibilidade removida.');
}
