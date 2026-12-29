<?php
declare(strict_types=1);

function listPagamentosController(): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'financeiro.ver');
    $pg = paginationParams(10,100);
    $filters = ['q'=>$_GET['q'] ?? '', 'status'=>$_GET['status'] ?? '', 'forma'=>$_GET['forma'] ?? ''];
    $usePaging = isset($_GET['page']) || isset($_GET['per_page']);
    if ($usePaging) { $filters['limit']=$pg['per_page']; $filters['offset']=$pg['offset']; }
    $result=listPagamentos($pdo,$filters);
    $payload=['items'=>$result['items'],'total'=>(int)$result['total']];
    if($usePaging) $payload['meta']=paginationMeta((int)$result['total'],$pg['page'],$pg['per_page']);
    apiSuccess($payload, 'Pagamentos listados com sucesso.');
}
function createPagamentoController(): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'pagamentos.registrar');
    $body=getJsonInput();
    $atendimentoId=(int)($body['atendimento_id'] ?? 0);
    $valor=(float)($body['valor'] ?? 0);
    $forma=trim((string)($body['forma'] ?? ''));
    $status=trim((string)($body['status'] ?? 'pago'));
    $errors=[];
    if($atendimentoId<=0) $errors['atendimento_id']=['Atendimento é obrigatório.'];
    if($valor<=0) $errors['valor']=['Valor deve ser maior que zero.'];
    if(!in_array($forma,['pix','cartao_credito','cartao_debito','dinheiro','outro'],true)) $errors['forma']=['Forma inválida.'];
    if(!in_array($status,['pendente','pago','cancelado','falhou','estornado'],true)) $errors['status']=['Status inválido.'];
    if(!empty($errors)) apiError('Dados inválidos.',422,$errors);
    $atd=findAtendimentoById($pdo,$atendimentoId); if(!$atd) apiError('Atendimento não encontrado.',404);

    $pagoEm = $status==='pago' ? date('Y-m-d H:i:s') : null;
    $id=createPagamento($pdo,[
        'atendimento_id'=>$atendimentoId,'valor'=>$valor,'forma'=>$forma,'status'=>$status,
        'gateway'=>trim((string)($body['gateway'] ?? '')) ?: 'manual',
        'referencia_externa'=>trim((string)($body['referencia_externa'] ?? '')) ?: null,
        'qr_code_payload'=>$body['qr_code_payload'] ?? null,
        'qr_code_base64'=>$body['qr_code_base64'] ?? null,
        'payload_resposta_json'=>isset($body['payload_resposta_json']) ? json_encode($body['payload_resposta_json'], JSON_UNESCAPED_UNICODE) : null,
        'expira_em'=>$body['expira_em'] ?? null,
        'pago_em'=>$pagoEm,
        'created_by'=>(int)$auth['user']['id']
    ]);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'CRIAR','pagamentos',$id,'Pagamento registrado ('.$forma.', '.$status.')');
    $pag=findPagamentoById($pdo,$id);
    apiSuccess(['pagamento'=>$pag],'Pagamento registrado com sucesso.',201);
}
function cancelarPagamentoController(int $id): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'pagamentos.registrar');
    $pag=findPagamentoById($pdo,$id); if(!$pag) apiError('Pagamento não encontrado.',404);
    $body=getJsonInput(); $just=trim((string)($body['justificativa'] ?? ''));
    if($just==='') apiError('Dados inválidos.',422,['justificativa'=>['Justificativa é obrigatória.']]);
    if($pag['status']!=='pago' && $pag['status']!=='pendente') apiError('Pagamento não pode ser cancelado.',422);
    cancelarPagamento($pdo,$id,$just);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'CANCELAR','pagamentos',$id,'Pagamento cancelado: '.$just);
    $pag=findPagamentoById($pdo,$id);
    apiSuccess(['pagamento'=>$pag],'Pagamento cancelado com sucesso.');
}
function listItensAtendimentoController(int $atendimentoId): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'financeiro.ver');
    $items=listItensByAtendimento($pdo,$atendimentoId); apiSuccess(['items'=>$items,'total'=>count($items)], 'Itens listados com sucesso.');
}
function createItemAtendimentoController(int $atendimentoId): void {
    $pdo=db(); $auth=requireAuth($pdo); requirePermission($auth,'pagamentos.registrar');
    $atd=findAtendimentoById($pdo,$atendimentoId); if(!$atd) apiError('Atendimento não encontrado.',404);
    $body=getJsonInput();
    $descricao=trim((string)($body['descricao'] ?? ''));
    $qtd=(float)($body['quantidade'] ?? 1);
    $valor=(float)($body['valor_unitario'] ?? 0);
    $servicoId = isset($body['servico_produto_id']) && $body['servico_produto_id']!=='' ? (int)$body['servico_produto_id'] : null;
    if($descricao==='') apiError('Dados inválidos.',422,['descricao'=>['Descrição é obrigatória.']]);
    if($qtd<=0 || $valor<0) apiError('Dados inválidos.',422,['quantidade'=>['Quantidade/valor inválidos.']]);
    $id=createItemAtendimento($pdo,[
        'atendimento_id'=>$atendimentoId,'servico_produto_id'=>$servicoId,'descricao'=>$descricao,'quantidade'=>$qtd,'valor_unitario'=>$valor,'subtotal'=>$qtd*$valor
    ]);
    registrarAuditoria($pdo,(int)$auth['user']['id'],'CRIAR','atendimento_itens',$id,'Item adicionado ao atendimento #'.$atendimentoId);
    apiSuccess(['item_id'=>$id],'Item adicionado com sucesso.',201);
}
