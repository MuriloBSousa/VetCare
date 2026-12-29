<?php
declare(strict_types=1);

function listAuditoriaController(): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'auditoria.ver');
    $pg = paginationParams(20,100);
    $filters = ['q'=>$_GET['q'] ?? '', 'entidade'=>$_GET['entidade'] ?? '', 'acao'=>$_GET['acao'] ?? ''];
    $usePaging = isset($_GET['page']) || isset($_GET['per_page']);
    if ($usePaging) { $filters['limit']=$pg['per_page']; $filters['offset']=$pg['offset']; }
    $result=listAuditoria($pdo,$filters);
    $payload=['items'=>$result['items'],'total'=>(int)$result['total']];
    if($usePaging) $payload['meta']=paginationMeta((int)$result['total'],$pg['page'],$pg['per_page']);
    apiSuccess($payload, 'Auditoria listada com sucesso.');
}

function relatorioFinanceiroController(): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'relatorios.financeiro.ver');
    $periodo = $_GET['periodo'] ?? 'mes';
    $ref = $_GET['data'] ?? date('Y-m-d');
    [$inicio,$fim,$periodo] = periodoRange($periodo,$ref);

    $stmt=$pdo->prepare("SELECT COUNT(*) as total_atendimentos, SUM(status='concluido') as concluidos FROM atendimentos WHERE inicio_em BETWEEN ? AND ?");
    $stmt->execute([$inicio,$fim]); $atd=$stmt->fetch();

    $stmt=$pdo->prepare("SELECT COALESCE(SUM(valor),0) as recebido, COUNT(*) as qtd_pagamentos FROM pagamentos WHERE status='pago' AND COALESCE(pago_em,created_at) BETWEEN ? AND ?");
    $stmt->execute([$inicio,$fim]); $pag=$stmt->fetch();

    $stmt=$pdo->prepare("SELECT p.*, a.nome AS animal_nome, t.nome AS tutor_nome FROM pagamentos p JOIN atendimentos atd ON atd.id=p.atendimento_id JOIN animais a ON a.id=atd.animal_id JOIN tutores t ON t.id=atd.tutor_id WHERE COALESCE(p.pago_em,p.created_at) BETWEEN ? AND ? ORDER BY p.created_at DESC");
    $stmt->execute([$inicio,$fim]); $items=$stmt->fetchAll();

    apiSuccess([
        'periodo'=>$periodo,'inicio'=>$inicio,'fim'=>$fim,
        'resumo'=>[
            'total_atendimentos'=>(int)($atd['total_atendimentos'] ?? 0),
            'concluidos'=>(int)($atd['concluidos'] ?? 0),
            'recebido'=>(float)($pag['recebido'] ?? 0),
            'qtd_pagamentos'=>(int)($pag['qtd_pagamentos'] ?? 0),
        ],
        'items'=>$items
    ], 'Relatório financeiro gerado com sucesso.');
}

function relatorioAgendamentosController(): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'relatorios.agendamentos.ver');
    $periodo = $_GET['periodo'] ?? 'mes';
    $ref = $_GET['data'] ?? date('Y-m-d');
    [$inicio,$fim,$periodo] = periodoRange($periodo,$ref);

    $stmt=$pdo->prepare("SELECT status, COUNT(*) as total FROM agendamentos WHERE inicio_em BETWEEN ? AND ? GROUP BY status");
    $stmt->execute([$inicio,$fim]); $porStatus=$stmt->fetchAll();

    $stmt=$pdo->prepare("SELECT ag.*, t.nome AS tutor_nome, a.nome AS animal_nome, v.nome AS veterinario_nome, s.nome AS servico_nome
        FROM agendamentos ag
        JOIN tutores t ON t.id=ag.tutor_id
        JOIN animais a ON a.id=ag.animal_id
        JOIN veterinarios v ON v.id=ag.veterinario_id
        JOIN servicos_produtos s ON s.id=ag.servico_id
        WHERE ag.inicio_em BETWEEN ? AND ? ORDER BY ag.inicio_em DESC");
    $stmt->execute([$inicio,$fim]); $items=$stmt->fetchAll();

    apiSuccess(['periodo'=>$periodo,'inicio'=>$inicio,'fim'=>$fim,'por_status'=>$porStatus,'items'=>$items,'total'=>count($items)], 'Relatório de agendamentos gerado com sucesso.');
}
