<?php
declare(strict_types=1);

function listServicosController(): void {
    $pdo=db(); requireAuth($pdo);
    $items=$pdo->query("SELECT id,nome,categoria,descricao,tipo,preco,duracao_minutos,ativo,created_at FROM servicos_produtos ORDER BY tipo,nome")->fetchAll();
    apiSuccess(['items'=>$items,'total'=>count($items)], 'Servicos listados com sucesso.');
}
function createServicoController(): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'servicos_produtos.criar');
    $b=getJsonInput(); $nome=trim((string)($b['nome']??'')); $tipo=trim((string)($b['tipo']??'servico'));
    $preco=(float)($b['preco']??0); $dur=(isset($b['duracao_minutos']) && $b['duracao_minutos']!=='') ? (int)$b['duracao_minutos'] : null;
    $categoria=trim((string)($b['categoria']??'')) ?: null; $descricao=trim((string)($b['descricao']??'')) ?: null; $ativo = isset($b['ativo']) ? (int)!!$b['ativo'] : 1;
    $errors=[]; if($nome==='') $errors['nome']=['Nome ÃƒÂ© obrigatÃƒÂ³rio.']; if(!in_array($tipo,['servico','produto'],true)) $errors['tipo']=['Tipo invÃƒÂ¡lido.'];
    if($preco < 0) $errors['preco']=['PreÃƒÂ§o invÃƒÂ¡lido.']; if($tipo==='servico' && (!$dur || $dur<=0)) $errors['duracao_minutos']=['DuraÃƒÂ§ÃƒÂ£o ÃƒÂ© obrigatÃƒÂ³ria para serviÃƒÂ§o.'];
    if($tipo==='produto') $dur = null;
    if($errors) apiError('Dados invÃƒÂ¡lidos.',422,$errors);
    $stmt=$pdo->prepare("INSERT INTO servicos_produtos (nome,categoria,descricao,tipo,preco,duracao_minutos,ativo) VALUES (?,?,?,?,?,?,?)");
    $stmt->execute([$nome,$categoria,$descricao,$tipo,$preco,$dur,$ativo]);
    $id=(int)$pdo->lastInsertId(); $row=$pdo->prepare("SELECT * FROM servicos_produtos WHERE id=?"); $row->execute([$id]);
    $item=$row->fetch(); registrarAuditoria($pdo,(int)$auth['user']['id'],'criar','servicos_produtos',$item['id'] ?? null,'Cadastro de servico/produto'); apiSuccess(['item'=>$item],'Servico/produto cadastrado com sucesso.',201);
}
function updateServicoController(int $id): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'servicos_produtos.editar');
    $b=getJsonInput(); $nome=trim((string)($b['nome']??'')); $tipo=trim((string)($b['tipo']??'servico'));
    $preco=(float)($b['preco']??0); $dur=(isset($b['duracao_minutos']) && $b['duracao_minutos']!=='') ? (int)$b['duracao_minutos'] : null;
    $categoria=trim((string)($b['categoria']??'')) ?: null; $descricao=trim((string)($b['descricao']??'')) ?: null; $ativo = isset($b['ativo']) ? (int)!!$b['ativo'] : 1;
    $errors=[]; if($nome==='') $errors['nome']=['Nome ÃƒÂ© obrigatÃƒÂ³rio.']; if(!in_array($tipo,['servico','produto'],true)) $errors['tipo']=['Tipo invÃƒÂ¡lido.'];
    if($preco < 0) $errors['preco']=['PreÃƒÂ§o invÃƒÂ¡lido.']; if($tipo==='servico' && (!$dur || $dur<=0)) $errors['duracao_minutos']=['DuraÃƒÂ§ÃƒÂ£o ÃƒÂ© obrigatÃƒÂ³ria para serviÃƒÂ§o.'];
    if($tipo==='produto') $dur = null;
    if($errors) apiError('Dados invÃƒÂ¡lidos.',422,$errors);
    $stmt=$pdo->prepare("UPDATE servicos_produtos SET nome=?,categoria=?,descricao=?,tipo=?,preco=?,duracao_minutos=?,ativo=? WHERE id=?");
    $stmt->execute([$nome,$categoria,$descricao,$tipo,$preco,$dur,$ativo,$id]);
    $row=$pdo->prepare("SELECT * FROM servicos_produtos WHERE id=?"); $row->execute([$id]); $item=$row->fetch();
    if(!$item) apiError('Item nÃƒÂ£o encontrado.',404);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'atualizar','servicos_produtos',$id,'Atualizacao de servico/produto'); apiSuccess(['item'=>$item],'Servico/produto atualizado com sucesso.');
}

function listVeterinariosController(): void {
    $pdo=db(); requireAuth($pdo);
    $items=$pdo->query("SELECT v.id,v.usuario_id,v.nome,v.crmv,v.especialidade,v.telefone,v.email,v.ativo,u.email AS usuario_email FROM veterinarios v LEFT JOIN usuarios u ON u.id=v.usuario_id ORDER BY v.nome")->fetchAll();
    apiSuccess(['items'=>$items,'total'=>count($items)], 'Veterinarios listados com sucesso.');
}
function createVeterinarioController(): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'veterinarios.criar');
    $b=getJsonInput(); $nome=trim((string)($b['nome']??'')); $crmv=trim((string)($b['crmv']??'')); $especialidade=trim((string)($b['especialidade']??'')) ?: null;
    $telefone=trim((string)($b['telefone']??'')) ?: null; $email=trim((string)($b['email']??'')) ?: null; $ativo=isset($b['ativo'])?(int)!!$b['ativo']:1;
    $usuarioId = isset($b['usuario_id']) && $b['usuario_id']!=='' ? (int)$b['usuario_id'] : null;
    $errors=[]; if($nome==='') $errors['nome']=['Nome ÃƒÂ© obrigatÃƒÂ³rio.']; if($crmv==='') $errors['crmv']=['CRMV ÃƒÂ© obrigatÃƒÂ³rio.'];
    if($errors) apiError('Dados invÃƒÂ¡lidos.',422,$errors);
    $stmt=$pdo->prepare("INSERT INTO veterinarios (usuario_id,nome,crmv,especialidade,telefone,email,ativo) VALUES (?,?,?,?,?,?,?)");
    $stmt->execute([$usuarioId,$nome,$crmv,$especialidade,$telefone,$email,$ativo]);
    $id=(int)$pdo->lastInsertId(); $row=$pdo->prepare("SELECT * FROM veterinarios WHERE id=?"); $row->execute([$id]);
    $item=$row->fetch(); registrarAuditoria($pdo,(int)$auth['user']['id'],'criar','veterinarios',$item['id'] ?? null,'Cadastro de veterinario'); apiSuccess(['item'=>$item],'Veterinario cadastrado com sucesso.',201);
}
function updateVeterinarioController(int $id): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'veterinarios.editar');
    $b=getJsonInput(); $nome=trim((string)($b['nome']??'')); $crmv=trim((string)($b['crmv']??'')); $especialidade=trim((string)($b['especialidade']??'')) ?: null;
    $telefone=trim((string)($b['telefone']??'')) ?: null; $email=trim((string)($b['email']??'')) ?: null; $ativo=isset($b['ativo'])?(int)!!$b['ativo']:1;
    $usuarioId = isset($b['usuario_id']) && $b['usuario_id']!=='' ? (int)$b['usuario_id'] : null;
    $errors=[]; if($nome==='') $errors['nome']=['Nome ÃƒÂ© obrigatÃƒÂ³rio.']; if($crmv==='') $errors['crmv']=['CRMV ÃƒÂ© obrigatÃƒÂ³rio.'];
    if($errors) apiError('Dados invÃƒÂ¡lidos.',422,$errors);
    $stmt=$pdo->prepare("UPDATE veterinarios SET usuario_id=?,nome=?,crmv=?,especialidade=?,telefone=?,email=?,ativo=? WHERE id=?");
    $stmt->execute([$usuarioId,$nome,$crmv,$especialidade,$telefone,$email,$ativo,$id]);
    $row=$pdo->prepare("SELECT * FROM veterinarios WHERE id=?"); $row->execute([$id]); $item=$row->fetch();
    if(!$item) apiError('VeterinÃƒÂ¡rio nÃƒÂ£o encontrado.',404);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'atualizar','veterinarios',$id,'Atualizacao de veterinario'); apiSuccess(['item'=>$item],'Veterinario atualizado com sucesso.');
}

function listEspeciesController(): void {
    $pdo=db(); requireAuth($pdo);
    $items=$pdo->query("SELECT id,nome,ativo,created_at FROM especies ORDER BY nome")->fetchAll();
    apiSuccess(['items'=>$items,'total'=>count($items)], 'Especies listadas com sucesso.');
}
function createEspecieController(): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'especies.criar');
    $b=getJsonInput(); $nome=trim((string)($b['nome']??'')); $ativo=isset($b['ativo'])?(int)!!$b['ativo']:1;
    if($nome==='') apiError('Dados invÃƒÂ¡lidos.',422,['nome'=>['Nome ÃƒÂ© obrigatÃƒÂ³rio.']]);
    $stmt=$pdo->prepare("INSERT INTO especies (nome,ativo) VALUES (?,?)"); $stmt->execute([$nome,$ativo]);
    $id=(int)$pdo->lastInsertId(); $row=$pdo->prepare("SELECT * FROM especies WHERE id=?"); $row->execute([$id]);
    $item=$row->fetch(); registrarAuditoria($pdo,(int)$auth['user']['id'],'criar','especies',$item['id'] ?? null,'Cadastro de especie'); apiSuccess(['item'=>$item],'Especie cadastrada com sucesso.',201);
}
function updateEspecieController(int $id): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'especies.editar');
    $b=getJsonInput(); $nome=trim((string)($b['nome']??'')); $ativo=isset($b['ativo'])?(int)!!$b['ativo']:1;
    if($nome==='') apiError('Dados invÃƒÂ¡lidos.',422,['nome'=>['Nome ÃƒÂ© obrigatÃƒÂ³rio.']]);
    $stmt=$pdo->prepare("UPDATE especies SET nome=?, ativo=? WHERE id=?"); $stmt->execute([$nome,$ativo,$id]);
    $row=$pdo->prepare("SELECT * FROM especies WHERE id=?"); $row->execute([$id]); $item=$row->fetch();
    if(!$item) apiError('Especie nÃƒÂ£o encontrada.',404);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'atualizar','especies',$id,'Atualizacao de especie'); apiSuccess(['item'=>$item],'Especie atualizada com sucesso.');
}

function listRacasController(): void {
    $pdo=db(); requireAuth($pdo);
    $items=$pdo->query("SELECT r.id,r.nome,r.especie_id,r.ativo,e.nome AS especie_nome,r.created_at FROM racas r JOIN especies e ON e.id=r.especie_id ORDER BY e.nome,r.nome")->fetchAll();
    apiSuccess(['items'=>$items,'total'=>count($items)], 'Racas listadas com sucesso.');
}
function createRacaController(): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'racas.criar');
    $b=getJsonInput(); $nome=trim((string)($b['nome']??'')); $especieId=(int)($b['especie_id']??0); $ativo=isset($b['ativo'])?(int)!!$b['ativo']:1;
    $errors=[]; if($nome==='') $errors['nome']=['Nome ÃƒÂ© obrigatÃƒÂ³rio.']; if($especieId<=0) $errors['especie_id']=['EspÃƒÂ©cie ÃƒÂ© obrigatÃƒÂ³ria.'];
    if($errors) apiError('Dados invÃƒÂ¡lidos.',422,$errors);
    $stmt=$pdo->prepare("INSERT INTO racas (especie_id,nome,ativo) VALUES (?,?,?)"); $stmt->execute([$especieId,$nome,$ativo]);
    $id=(int)$pdo->lastInsertId(); $row=$pdo->prepare("SELECT r.*, e.nome AS especie_nome FROM racas r JOIN especies e ON e.id=r.especie_id WHERE r.id=?"); $row->execute([$id]);
    $item=$row->fetch(); registrarAuditoria($pdo,(int)$auth['user']['id'],'criar','racas',$item['id'] ?? null,'Cadastro de raca'); apiSuccess(['item'=>$item],'Raca cadastrada com sucesso.',201);
}
function updateRacaController(int $id): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'racas.editar');
    $b=getJsonInput(); $nome=trim((string)($b['nome']??'')); $especieId=(int)($b['especie_id']??0); $ativo=isset($b['ativo'])?(int)!!$b['ativo']:1;
    $errors=[]; if($nome==='') $errors['nome']=['Nome ÃƒÂ© obrigatÃƒÂ³rio.']; if($especieId<=0) $errors['especie_id']=['EspÃƒÂ©cie ÃƒÂ© obrigatÃƒÂ³ria.'];
    if($errors) apiError('Dados invÃƒÂ¡lidos.',422,$errors);
    $stmt=$pdo->prepare("UPDATE racas SET especie_id=?, nome=?, ativo=? WHERE id=?"); $stmt->execute([$especieId,$nome,$ativo,$id]);
    $row=$pdo->prepare("SELECT r.*, e.nome AS especie_nome FROM racas r JOIN especies e ON e.id=r.especie_id WHERE r.id=?"); $row->execute([$id]); $item=$row->fetch();
    if(!$item) apiError('RaÃƒÂ§a nÃƒÂ£o encontrada.',404);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'atualizar','racas',$id,'Atualizacao de raca'); apiSuccess(['item'=>$item],'Raca atualizada com sucesso.');
}

function ensureConfigExtraColumns(PDO $pdo): void {
    // adiciona colunas extras se nao existirem (compativel com schema v2)
    $cols = $pdo->query("SHOW COLUMNS FROM configuracoes_clinica")->fetchAll(PDO::FETCH_COLUMN);
    $need = [
        'cnpj' => "ALTER TABLE configuracoes_clinica ADD COLUMN cnpj VARCHAR(20) NULL AFTER nome_clinica",
        'email' => "ALTER TABLE configuracoes_clinica ADD COLUMN email VARCHAR(150) NULL AFTER telefone",
        'hora_abertura' => "ALTER TABLE configuracoes_clinica ADD COLUMN hora_abertura TIME NULL AFTER duracao_padrao_min",
        'hora_fechamento' => "ALTER TABLE configuracoes_clinica ADD COLUMN hora_fechamento TIME NULL AFTER hora_abertura",
        'dias_funcionamento' => "ALTER TABLE configuracoes_clinica ADD COLUMN dias_funcionamento VARCHAR(100) NULL AFTER hora_fechamento",
    ];
    foreach ($need as $col => $sql) { if (!in_array($col, $cols, true)) { $pdo->exec($sql); } }
}

function getConfigRow(PDO $pdo): array {
    ensureConfigExtraColumns($pdo);
    $row = $pdo->query("SELECT * FROM configuracoes_clinica WHERE id=1 LIMIT 1")->fetch();
    if (!$row) {
        $pdo->exec("INSERT IGNORE INTO configuracoes_clinica (id,nome_clinica) VALUES (1,'VetCare ClÃ­nica VeterinÃ¡ria')");
        $row = $pdo->query("SELECT * FROM configuracoes_clinica WHERE id=1 LIMIT 1")->fetch();
    }
    return $row ?: [];
}

function configToMap(array $row): array {
    return [
        'clinica.nome' => (string)($row['nome_clinica'] ?? ''),
        'clinica.cnpj' => (string)($row['cnpj'] ?? ''),
        'clinica.telefone' => (string)($row['telefone'] ?? ''),
        'clinica.email' => (string)($row['email'] ?? ''),
        'clinica.endereco' => (string)($row['endereco'] ?? ''),
        'agenda.hora_abertura' => substr((string)($row['hora_abertura'] ?? '08:00:00'),0,5),
        'agenda.hora_fechamento' => substr((string)($row['hora_fechamento'] ?? '18:00:00'),0,5),
        'agenda.duracao_padrao_minutos' => (string)($row['duracao_padrao_min'] ?? '30'),
        'agenda.dias_funcionamento' => (string)($row['dias_funcionamento'] ?? ''),
    ];
}

function listConfiguracoesController(): void {
    $pdo=db(); requireAuth($pdo);
    $row = getConfigRow($pdo);
    $map = configToMap($row);
    $items = [];
    foreach ($map as $k=>$v) { $items[] = ['chave'=>$k,'valor'=>$v]; }
    apiSuccess(['items'=>$items,'config'=>$map],'Configuracoes carregadas com sucesso.');
}

function updateConfiguracoesController(): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'configuracoes.editar');
    $b=getJsonInput();
    $row = getConfigRow($pdo);

    $nome = array_key_exists('clinica.nome',$b) ? trim((string)$b['clinica.nome']) : ($row['nome_clinica'] ?? 'VetCare');
    $cnpj = array_key_exists('clinica.cnpj',$b) ? trim((string)$b['clinica.cnpj']) : ($row['cnpj'] ?? null);
    $telefone = array_key_exists('clinica.telefone',$b) ? trim((string)$b['clinica.telefone']) : ($row['telefone'] ?? null);
    $email = array_key_exists('clinica.email',$b) ? trim((string)$b['clinica.email']) : ($row['email'] ?? null);
    $endereco = array_key_exists('clinica.endereco',$b) ? trim((string)$b['clinica.endereco']) : ($row['endereco'] ?? null);
    $abertura = array_key_exists('agenda.hora_abertura',$b) ? trim((string)$b['agenda.hora_abertura']) : substr((string)($row['hora_abertura'] ?? '08:00'),0,5);
    $fechamento = array_key_exists('agenda.hora_fechamento',$b) ? trim((string)$b['agenda.hora_fechamento']) : substr((string)($row['hora_fechamento'] ?? '18:00'),0,5);
    $duracao = array_key_exists('agenda.duracao_padrao_minutos',$b) ? (int)$b['agenda.duracao_padrao_minutos'] : (int)($row['duracao_padrao_min'] ?? 30);
    $dias = array_key_exists('agenda.dias_funcionamento',$b) ? (is_array($b['agenda.dias_funcionamento']) ? json_encode($b['agenda.dias_funcionamento']) : (string)$b['agenda.dias_funcionamento']) : ($row['dias_funcionamento'] ?? null);

    if ($nome === '') apiError('Dados invÃ¡lidos.',422,['clinica.nome'=>['Nome da clÃ­nica Ã© obrigatÃ³rio.']]);
    if ($duracao <= 0) $duracao = 30;

    $stmt = $pdo->prepare("UPDATE configuracoes_clinica SET nome_clinica=?, cnpj=?, telefone=?, email=?, endereco=?, antecedencia_minima_min=COALESCE(antecedencia_minima_min,60), duracao_padrao_min=?, hora_abertura=?, hora_fechamento=?, dias_funcionamento=?, updated_at=NOW() WHERE id=1");
    $stmt->execute([$nome,$cnpj ?: null,$telefone ?: null,$email ?: null,$endereco ?: null,$duracao,$abertura ?: null,$fechamento ?: null,$dias ?: null]);

    $row = getConfigRow($pdo);
    $map = configToMap($row);
    $items = [];
    foreach ($map as $k=>$v) { $items[] = ['chave'=>$k,'valor'=>$v]; }
    registrarAuditoria($pdo,(int)$auth['user']['id'],'atualizar','configuracoes_clinica',1,'Atualizacao de configuracoes da clinica'); apiSuccess(['items'=>$items,'config'=>$map],'Configuracoes atualizadas com sucesso.');
}