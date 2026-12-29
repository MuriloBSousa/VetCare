<?php
declare(strict_types=1);

function listAtendimentosController(): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'atendimentos.ver');
    $pg=paginationParams(10,100);
    $filters=['q'=>$_GET['q'] ?? '', 'status'=>$_GET['status'] ?? ''];
    $usePaging = isset($_GET['page']) || isset($_GET['per_page']);
    if($usePaging){ $filters['limit']=$pg['per_page']; $filters['offset']=$pg['offset']; }
    $result=listAtendimentos($pdo,$filters);
    $payload=['items'=>$result['items'],'total'=>(int)$result['total']];
    if($usePaging) $payload['meta']=paginationMeta((int)$result['total'],$pg['page'],$pg['per_page']);
    apiSuccess($payload, 'Atendimentos listados com sucesso.');
}
function showAtendimentoController(int $id): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'atendimentos.ver');
    $atd=findAtendimentoById($pdo,$id); if(!$atd) apiError('Atendimento não encontrado.',404);
    apiSuccess(['atendimento'=>$atd], 'Atendimento encontrado.');
}
function createAtendimentoController(): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'atendimentos.criar');
    $body=getJsonInput();
    $agendamentoId = isset($body['agendamento_id']) && $body['agendamento_id'] !== '' ? (int)$body['agendamento_id'] : null;
    $animalId=(int)($body['animal_id'] ?? 0);
    $vetId=(int)($body['veterinario_id'] ?? 0);
    $obs=trim((string)($body['observacoes'] ?? '')) ?: null;

    if($agendamentoId){
        $ag=findAgendamentoById($pdo,$agendamentoId);
        if(!$ag) apiError('Agendamento não encontrado.',422,['agendamento_id'=>['Agendamento inválido.']]);
        if($ag['status'] !== 'confirmado') apiError('Apenas agendamentos confirmados podem iniciar atendimento.',422);
        if(findAtendimentoByAgendamento($pdo,$agendamentoId)) apiError('Já existe atendimento para este agendamento.',422);
        $animalId=(int)$ag['animal_id']; $tutorId=(int)$ag['tutor_id']; $vetId=(int)$ag['veterinario_id']; $tipo='agendado';
    } else {
        if($animalId<=0 || $vetId<=0) apiError('Dados inválidos.',422,['animal_id'=>['Animal é obrigatório.'],'veterinario_id'=>['Veterinário é obrigatório.']]);
        $animal=findAnimalById($pdo,$animalId); if(!$animal) apiError('Animal não encontrado.',422,['animal_id'=>['Animal inválido.']]);
        $tutorId=(int)$animal['tutor_id']; $tipo='avulso';
        $vet=findVeterinarioById($pdo,$vetId); if(!$vet) apiError('Veterinário não encontrado.',422,['veterinario_id'=>['Veterinário inválido.']]);
    }

    $id=createAtendimento($pdo,[
        'agendamento_id'=>$agendamentoId,'animal_id'=>$animalId,'tutor_id'=>$tutorId,'veterinario_id'=>$vetId,
        'tipo'=>$tipo,'inicio_em'=>date('Y-m-d H:i:s'),'status'=>'em_andamento','observacoes'=>$obs,'created_by'=>(int)$auth['user']['id']
    ]);

    $atd=findAtendimentoById($pdo,$id);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'CRIAR','atendimentos',$id,'Atendimento iniciado'.($agendamentoId?(' (agendamento #'.$agendamentoId.')'):''));
    apiSuccess(['atendimento'=>$atd],'Atendimento iniciado com sucesso.',201);
}
function updateAtendimentoStatusController(int $id): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'atendimentos.editar');
    $atd=findAtendimentoById($pdo,$id); if(!$atd) apiError('Atendimento não encontrado.',404);
    $body=getJsonInput(); $novo=trim((string)($body['status'] ?? ''));
    if(!in_array($novo,['concluido','cancelado'],true)) apiError('Status inválido.',422,['status'=>['Use concluido ou cancelado.']]);
    if($atd['status'] !== 'em_andamento') apiError('Atendimento já encerrado.',422);
    updateAtendimentoStatus($pdo,$id,$novo);
    if(!empty($atd['agendamento_id'])){
        $st = $pdo->prepare('UPDATE agendamentos SET status=?, '.($novo==='concluido'?'concluido_em=NOW()':'cancelado_em=NOW()').' WHERE id=?');
        $st->execute([$novo,(int)$atd['agendamento_id']]);
    }
    registrarAuditoria($pdo,(int)$auth['user']['id'],'STATUS','atendimentos',$id,'Status do atendimento alterado para '.$novo);
    $atd=findAtendimentoById($pdo,$id);
    apiSuccess(['atendimento'=>$atd],'Status do atendimento atualizado com sucesso.');
}
