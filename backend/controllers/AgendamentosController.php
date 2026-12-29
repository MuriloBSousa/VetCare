<?php
declare(strict_types=1);

function agendamentoBelongsToTutor(array $ag, int $tutorId): bool { return (int)$ag['tutor_id'] === $tutorId; }

function listAgendamentosController(): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    $canViewAll = in_array('agendamentos.ver', $auth['permissions'] ?? [], true);
    $canViewOwn = in_array('agendamentos.ver_proprios', $auth['permissions'] ?? [], true);
    if (!$canViewAll && !$canViewOwn) apiError('Você não tem permissão para visualizar agendamentos.', 403);

    $tutorId = null;
    if (!$canViewAll && $canViewOwn) {
        $tutor = getTutorByUsuarioId($pdo, (int)$auth['user']['id']);
        if (!$tutor) apiError('Perfil de tutor não encontrado para este usuário.', 404);
        $tutorId = (int)$tutor['id'];
    }
    $pg = paginationParams(10,100);
    $filters = ['q'=>$_GET['q'] ?? '', 'status'=>$_GET['status'] ?? '', 'data'=>$_GET['data'] ?? ''];
    $usePaging = isset($_GET['page']) || isset($_GET['per_page']);
    if ($usePaging) { $filters['limit']=$pg['per_page']; $filters['offset']=$pg['offset']; }
    $result = listAgendamentos($pdo, $tutorId, $filters);
    $payload = ['items'=>$result['items'],'total'=>(int)$result['total']];
    if ($usePaging) $payload['meta']=paginationMeta((int)$result['total'],$pg['page'],$pg['per_page']);
    apiSuccess($payload, 'Agendamentos listados com sucesso.');
}

function showAgendamentoController(int $id): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    $ag = findAgendamentoById($pdo, $id);
    if (!$ag) apiError('Agendamento não encontrado.', 404);

    $canViewAll = in_array('agendamentos.ver', $auth['permissions'] ?? [], true);
    if ($canViewAll) apiSuccess(['agendamento' => $ag], 'Agendamento encontrado.');

    $canViewOwn = in_array('agendamentos.ver_proprios', $auth['permissions'] ?? [], true);
    if ($canViewOwn) {
        $tutor = getTutorByUsuarioId($pdo, (int)$auth['user']['id']);
        if ($tutor && agendamentoBelongsToTutor($ag, (int)$tutor['id'])) apiSuccess(['agendamento' => $ag], 'Agendamento encontrado.');
    }
    apiError('Você não tem permissão para visualizar este agendamento.', 403);
}

function createAgendamentoController(): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    requirePermission($auth, 'agendamentos.criar');
    $body = getJsonInput();

    $tutorId = (int)($body['tutor_id'] ?? 0);
    $animalId = (int)($body['animal_id'] ?? 0);
    $vetId = (int)($body['veterinario_id'] ?? 0);
    $servicoId = (int)($body['servico_id'] ?? 0);
    $inicio = trim((string)($body['inicio_em'] ?? ''));
    $motivo = trim((string)($body['motivo'] ?? ''));
    $obs = trim((string)($body['observacoes'] ?? ''));

    $errors = [];
    if ($tutorId <= 0) $errors['tutor_id'] = ['Tutor é obrigatório.'];
    if ($animalId <= 0) $errors['animal_id'] = ['Animal é obrigatório.'];
    if ($vetId <= 0) $errors['veterinario_id'] = ['Veterinário é obrigatório.'];
    if ($servicoId <= 0) $errors['servico_id'] = ['Serviço é obrigatório.'];
    if ($inicio === '') $errors['inicio_em'] = ['Data/hora é obrigatória.'];
    $inicioTs = strtotime($inicio);
    if ($inicio !== '' && $inicioTs === false) $errors['inicio_em'] = ['Data/hora inválida.'];
    if (!empty($errors)) apiError('Dados inválidos.', 422, $errors);

    // tutor só pode criar para si
    $isAdminOrVet = in_array('agendamentos.ver', $auth['permissions'] ?? [], true);
    if (!$isAdminOrVet) {
        $ownTutor = getTutorByUsuarioId($pdo, (int)$auth['user']['id']);
        if (!$ownTutor) apiError('Perfil de tutor não encontrado para este usuário.', 404);
        $tutorId = (int)$ownTutor['id']; // força tutor próprio
    }

    $animal = findAnimalById($pdo, $animalId);
    if (!$animal) apiError('Animal não encontrado.', 422, ['animal_id' => ['Animal não encontrado.']]);
    if ((int)$animal['tutor_id'] !== $tutorId) apiError('O animal não pertence ao tutor informado.', 422, ['animal_id' => ['Animal não pertence ao tutor.']]);

    $vet = findVeterinarioById($pdo, $vetId);
    if (!$vet || (int)$vet['ativo'] !== 1) apiError('Veterinário inválido ou inativo.', 422, ['veterinario_id' => ['Veterinário inválido.']]);

    $servico = findServicoById($pdo, $servicoId);
    if (!$servico || $servico['tipo'] !== 'servico' || (int)$servico['ativo'] !== 1) {
        apiError('Serviço inválido ou inativo.', 422, ['servico_id' => ['Selecione um serviço ativo.']]);
    }

    $duracao = (int)($servico['duracao_minutos'] ?? 30);
    $inicioDb = date('Y-m-d H:i:s', $inicioTs);

    // conflito com agendamento confirmado
    if (hasAgendamentoConflict($pdo, $vetId, $inicioDb, $duracao)) {
        apiError('Conflito de horário para este veterinário.', 422, ['inicio_em' => ['Horário indisponível.']]);
    }

    $id = createAgendamento($pdo, [
        'tutor_id' => $tutorId,
        'animal_id' => $animalId,
        'veterinario_id' => $vetId,
        'servico_id' => $servicoId,
        'inicio_em' => $inicioDb,
        'duracao_minutos' => $duracao,
        'motivo' => $motivo ?: null,
        'observacoes' => $obs ?: null,
        'created_by' => (int)$auth['user']['id'],
    ]);

    $ag = findAgendamentoById($pdo, $id);
    apiSuccess(['agendamento' => $ag], 'Agendamento solicitado com sucesso.', 201);
}

function updateAgendamentoStatusController(int $id): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    $ag = findAgendamentoById($pdo, $id);
    if (!$ag) apiError('Agendamento não encontrado.', 404);

    $body = getJsonInput();
    $novo = trim((string)($body['status'] ?? ''));
    if (!in_array($novo, ['confirmado','recusado','cancelado'], true)) {
        apiError('Status inválido.', 422, ['status' => ['Use confirmado, recusado ou cancelado.']]);
    }

    $canManage = in_array('agendamentos.confirmar', $auth['permissions'] ?? [], true);
    $canCancel = in_array('agendamentos.cancelar', $auth['permissions'] ?? [], true);
    $isTutor = in_array('agendamentos.ver_proprios', $auth['permissions'] ?? [], true);

    if ($novo === 'confirmado' || $novo === 'recusado') {
        if (!$canManage) apiError('Você não tem permissão para confirmar/recusar agendamentos.', 403);
        if ($ag['status'] !== 'pendente') apiError('Somente agendamentos pendentes podem ser confirmados/recusados.', 422);
        if ($novo === 'confirmado' && hasAgendamentoConflict($pdo, (int)$ag['veterinario_id'], $ag['inicio_em'], (int)$ag['duracao_minutos'], $id)) {
            apiError('Conflito de horário para este veterinário.', 422);
        }
    }

    if ($novo === 'cancelado') {
        if (!$canCancel) apiError('Você não tem permissão para cancelar agendamentos.', 403);
        if (!in_array($ag['status'], ['pendente','confirmado'], true)) apiError('Este agendamento não pode ser cancelado.', 422);
        // tutor só cancela o próprio
        if (!$canManage && $isTutor) {
            $tutor = getTutorByUsuarioId($pdo, (int)$auth['user']['id']);
            if (!$tutor || (int)$tutor['id'] !== (int)$ag['tutor_id']) apiError('Você só pode cancelar seus próprios agendamentos.', 403);
        }
    }

    updateAgendamentoStatus($pdo, $id, $novo);
    $updated = findAgendamentoById($pdo, $id);
    apiSuccess(['agendamento' => $updated], 'Status do agendamento atualizado com sucesso.');
}