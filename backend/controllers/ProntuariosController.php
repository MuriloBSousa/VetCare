<?php
declare(strict_types=1);

function listProntuariosController(): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'prontuarios.ver');
    $animalId = isset($_GET['animal_id']) && $_GET['animal_id'] !== '' ? (int)$_GET['animal_id'] : null;
    $pg=paginationParams(10,100);
    $filters=['q'=>$_GET['q'] ?? ''];
    $usePaging = isset($_GET['page']) || isset($_GET['per_page']);
    if($usePaging){ $filters['limit']=$pg['per_page']; $filters['offset']=$pg['offset']; }
    $result=listProntuarios($pdo,$animalId,$filters);
    $payload=['items'=>$result['items'],'total'=>(int)$result['total']];
    if($usePaging) $payload['meta']=paginationMeta((int)$result['total'],$pg['page'],$pg['per_page']);
    apiSuccess($payload, 'Prontuários listados com sucesso.');
}
function showProntuarioController(int $id): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'prontuarios.ver');
    $p=findProntuarioById($pdo,$id); if(!$p) apiError('Prontuário não encontrado.',404);
    apiSuccess(['prontuario'=>$p], 'Prontuário encontrado.');
}
function saveProntuarioController(): void {
    $pdo=db(); $auth=requireAuth($pdo);
    $body=getJsonInput();
    $atendimentoId=(int)($body['atendimento_id'] ?? 0);
    if($atendimentoId<=0) apiError('Dados inválidos.',422,['atendimento_id'=>['Atendimento é obrigatório.']]);
    $atd=findAtendimentoById($pdo,$atendimentoId); if(!$atd) apiError('Atendimento não encontrado.',404);

    $data=[
        'atendimento_id'=>$atendimentoId,
        'animal_id'=>(int)$atd['animal_id'],
        'veterinario_id'=>(int)$atd['veterinario_id'],
        'data_atendimento'=>trim((string)($body['data_atendimento'] ?? date('Y-m-d'))),
        'queixa'=>trim((string)($body['queixa'] ?? '')) ?: null,
        'historico'=>trim((string)($body['historico'] ?? '')) ?: null,
        'diagnostico'=>trim((string)($body['diagnostico'] ?? '')) ?: null,
        'tratamento'=>trim((string)($body['tratamento'] ?? '')) ?: null,
        'prescricao'=>trim((string)($body['prescricao'] ?? '')) ?: null,
        'observacoes'=>trim((string)($body['observacoes'] ?? '')) ?: null,
        'created_by'=>(int)$auth['user']['id'],
        'updated_by'=>(int)$auth['user']['id'],
    ];

    $existing=findProntuarioByAtendimento($pdo,$atendimentoId);
    if($existing){
        requirePermission($auth,'prontuarios.editar');
        $antes=[
            'data_atendimento'=>$existing['data_atendimento'],'queixa'=>$existing['queixa'],'historico'=>$existing['historico'],
            'diagnostico'=>$existing['diagnostico'],'tratamento'=>$existing['tratamento'],'prescricao'=>$existing['prescricao'],'observacoes'=>$existing['observacoes']
        ];
        updateProntuario($pdo,(int)$existing['id'],$data);
        createProntuarioRevisao($pdo,(int)$existing['id'],(int)$auth['user']['id'],$antes,$data);
        registrarAuditoria($pdo,(int)$auth['user']['id'],'ATUALIZAR','prontuarios',(int)$existing['id'],'Prontuário atualizado (atendimento #'.$atendimentoId.')');
        $p=findProntuarioById($pdo,(int)$existing['id']);
        apiSuccess(['prontuario'=>$p],'Prontuário atualizado com sucesso.');
    } else {
        requirePermission($auth,'prontuarios.criar');
        $id=createProntuario($pdo,$data);
        registrarAuditoria($pdo,(int)$auth['user']['id'],'CRIAR','prontuarios',$id,'Prontuário criado (atendimento #'.$atendimentoId.')');
        $p=findProntuarioById($pdo,$id);
        apiSuccess(['prontuario'=>$p],'Prontuário criado com sucesso.',201);
    }
}
