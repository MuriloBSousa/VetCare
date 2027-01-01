<?php
declare(strict_types=1);

function animalBelongsToTutor(array $animal, int $tutorId): bool
{
    return (int)$animal['tutor_id'] === $tutorId;
}

function listAnimaisController(): void
{
    $pdo = db();
    $auth = requireAuth($pdo);

    $canViewAll = in_array('animais.ver', $auth['permissions'] ?? [], true);
    $canViewOwn = in_array('animais.ver_proprios', $auth['permissions'] ?? [], true);

    if (!$canViewAll && !$canViewOwn) {
        apiError('Você não tem permissão para visualizar animais.', 403);
    }

    $tutorId = null;
    if (!$canViewAll && $canViewOwn) {
        $tutor = getTutorByUsuarioId($pdo, (int)$auth['user']['id']);
        if (!$tutor) apiError('Perfil de tutor não encontrado para este usuário.', 404);
        $tutorId = (int)$tutor['id'];
    } elseif ($canViewAll && isset($_GET['tutor_id']) && $_GET['tutor_id'] !== '') {
        $tutorId = (int)$_GET['tutor_id'];
    }

    $items = listAnimais($pdo, $tutorId);
    apiSuccess(['items' => $items, 'total' => count($items)], 'Animais listados com sucesso.');
}

function showAnimalController(int $id): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    $animal = findAnimalById($pdo, $id);
    if (!$animal) apiError('Animal não encontrado.', 404);

    $canViewAll = in_array('animais.ver', $auth['permissions'] ?? [], true);
    $canViewOwn = in_array('animais.ver_proprios', $auth['permissions'] ?? [], true);

    if ($canViewAll) {
        apiSuccess(['animal' => $animal], 'Animal encontrado.');
    }

    if ($canViewOwn) {
        $tutor = getTutorByUsuarioId($pdo, (int)$auth['user']['id']);
        if ($tutor && animalBelongsToTutor($animal, (int)$tutor['id'])) {
            apiSuccess(['animal' => $animal], 'Animal encontrado.');
        }
    }

    apiError('Você não tem permissão para visualizar este animal.', 403);
}

function validateAnimalInput(array $body): array
{
    $errors = [];
    $nome = trim((string)($body['nome'] ?? ''));
    $tutorId = (int)($body['tutor_id'] ?? 0);
    $especieId = (int)($body['especie_id'] ?? 0);
    $racaId = isset($body['raca_id']) && $body['raca_id'] !== '' ? (int)$body['raca_id'] : null;
    $sexo = trim((string)($body['sexo'] ?? ''));
    $nascimento = trim((string)($body['nascimento'] ?? ''));
    $peso = $body['peso_kg'] ?? null;

    if ($nome === '') $errors['nome'] = ['Nome é obrigatório.'];
    if ($tutorId <= 0) $errors['tutor_id'] = ['Tutor é obrigatório.'];
    if ($especieId <= 0) $errors['especie_id'] = ['Espécie é obrigatória.'];
    if (!in_array($sexo, ['macho','femea','nao_informado'], true)) $errors['sexo'] = ['Sexo inválido.'];
    if ($nascimento !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $nascimento)) $errors['nascimento'] = ['Data de nascimento inválida.'];
    if ($peso !== null && $peso !== '' && (!is_numeric($peso) || (float)$peso < 0)) $errors['peso_kg'] = ['Peso inválido.'];

    return [$errors, [
        'nome' => $nome,
        'tutor_id' => $tutorId,
        'especie_id' => $especieId,
        'raca_id' => $racaId,
        'sexo' => $sexo,
        'nascimento' => $nascimento !== '' ? $nascimento : null,
        'peso_kg' => ($peso === null || $peso === '') ? null : (float)$peso,
        'cor' => trim((string)($body['cor'] ?? '')) ?: null,
        'alergias' => trim((string)($body['alergias'] ?? '')) ?: null,
        'observacoes' => trim((string)($body['observacoes'] ?? '')) ?: null,
    ]];
}

function ownTutorOrNull(PDO $pdo, array $auth): ?array {
    $tutor = getTutorByUsuarioId($pdo, (int)$auth['user']['id']);
    return $tutor ?: null;
}

function createAnimalController(): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    $canCreateAny = in_array('animais.criar', $auth['permissions'] ?? [], true);
    $canCreateOwn = in_array('animais.ver_proprios', $auth['permissions'] ?? [], true); // tutor
    if (!$canCreateAny && !$canCreateOwn) apiError('Você não tem permissão para cadastrar animais.', 403);

    $body = getJsonInput();
    if (!$canCreateAny && $canCreateOwn) {
        $own = ownTutorOrNull($pdo, $auth);
        if (!$own) apiError('Perfil de tutor não encontrado para este usuário.', 404);
        $body['tutor_id'] = (int)$own['id'];
    }
    [$errors, $data] = validateAnimalInput($body);
    if (!empty($errors)) apiError('Dados inválidos.', 422, $errors);

    if (!$canCreateAny && $canCreateOwn) {
        $own = ownTutorOrNull($pdo, $auth);
        if (!$own || (int)$data['tutor_id'] !== (int)$own['id']) apiError('Você só pode cadastrar animais no seu próprio perfil.', 403);
    }

    $id = createAnimal($pdo, $data);
    $animal = findAnimalById($pdo, $id);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'CRIAR','animais',$id,'Animal cadastrado');
    apiSuccess(['animal' => $animal], 'Animal cadastrado com sucesso.', 201);
}

function updateAnimalController(int $id): void
{
    $pdo = db();
    $auth = requireAuth($pdo);
    $canEditAny = in_array('animais.editar', $auth['permissions'] ?? [], true);
    $canEditOwn = in_array('animais.ver_proprios', $auth['permissions'] ?? [], true);
    if (!$canEditAny && !$canEditOwn) apiError('Você não tem permissão para editar animais.', 403);

    $existing = findAnimalById($pdo, $id);
    if (!$existing) apiError('Animal não encontrado.', 404);

    $body = getJsonInput();
    if (!$canEditAny && $canEditOwn) {
        $own = ownTutorOrNull($pdo, $auth);
        if (!$own || (int)$existing['tutor_id'] !== (int)$own['id']) apiError('Você só pode editar seus próprios animais.', 403);
        $body['tutor_id'] = (int)$own['id']; // força
    }
    [$errors, $data] = validateAnimalInput($body);
    if (!empty($errors)) apiError('Dados inválidos.', 422, $errors);

    if (!$canEditAny && $canEditOwn) {
        $own = ownTutorOrNull($pdo, $auth);
        if (!$own || (int)$data['tutor_id'] !== (int)$own['id']) apiError('Você só pode editar seus próprios animais.', 403);
    }

    updateAnimal($pdo, $id, $data);
    $animal = findAnimalById($pdo, $id);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'ATUALIZAR','animais',$id,'Animal atualizado');
    apiSuccess(['animal' => $animal], 'Animal atualizado com sucesso.');
}
