<?php
declare(strict_types=1);

function listServicosController(): void {
    $pdo=db(); requireAuth($pdo);
    $stmt=$pdo->query("SELECT id,nome,tipo,preco,duracao_minutos,ativo FROM servicos_produtos WHERE ativo=1 ORDER BY nome");
    $items=$stmt->fetchAll();
    apiSuccess(['items'=>$items,'total'=>count($items)], 'Servicos listados com sucesso.');
}

function listVeterinariosController(): void {
    $pdo=db(); requireAuth($pdo);
    $stmt=$pdo->query("SELECT v.id,v.usuario_id,v.nome,v.crmv,v.especialidade,v.ativo,u.email FROM veterinarios v JOIN usuarios u ON u.id=v.usuario_id WHERE v.ativo=1 ORDER BY v.nome");
    $items=$stmt->fetchAll();
    apiSuccess(['items'=>$items,'total'=>count($items)], 'Veterinarios listados com sucesso.');
}

function listEspeciesController(): void {
    $pdo=db(); requireAuth($pdo);
    $items=$pdo->query("SELECT id,nome,ativo FROM especies WHERE ativo=1 ORDER BY nome")->fetchAll();
    apiSuccess(['items'=>$items,'total'=>count($items)], 'Especies listadas com sucesso.');
}

function listRacasController(): void {
    $pdo=db(); requireAuth($pdo);
    $items=$pdo->query("SELECT r.id,r.nome,r.especie_id,r.ativo,e.nome AS especie_nome FROM racas r JOIN especies e ON e.id=r.especie_id WHERE r.ativo=1 ORDER BY e.nome,r.nome")->fetchAll();
    apiSuccess(['items'=>$items,'total'=>count($items)], 'Racas listadas com sucesso.');
}
