<?php
declare(strict_types=1);

function listPagamentos(PDO $pdo, array $filters = []): array {
    $sql='FROM pagamentos p
        JOIN atendimentos atd ON atd.id=p.atendimento_id
        JOIN animais a ON a.id=atd.animal_id
        JOIN tutores t ON t.id=atd.tutor_id';
    $where=[]; $params=[];
    $q=trim((string)($filters['q'] ?? ''));
    if($q!==''){ $where[]='(a.nome LIKE ? OR t.nome LIKE ? OR p.forma LIKE ? OR p.status LIKE ?)'; $like='%'.$q.'%'; array_push($params,$like,$like,$like,$like); }
    $status=trim((string)($filters['status'] ?? ''));
    if($status!==''){ $where[]='p.status = ?'; $params[]=$status; }
    $forma=trim((string)($filters['forma'] ?? ''));
    if($forma!==''){ $where[]='p.forma = ?'; $params[]=$forma; }
    $whereSql = $where ? (' WHERE '.implode(' AND ',$where)) : '';
    $count=$pdo->prepare('SELECT COUNT(*) as total '.$sql.$whereSql); $count->execute($params); $total=(int)($count->fetch()['total'] ?? 0);
    $select='SELECT p.*, a.nome AS animal_nome, t.nome AS tutor_nome '.$sql.$whereSql.' ORDER BY p.created_at DESC, p.id DESC';
    if(!empty($filters['limit'])) $select.=' LIMIT '.(int)$filters['limit'].' OFFSET '.(int)($filters['offset'] ?? 0);
    $stmt=$pdo->prepare($select); $stmt->execute($params);
    return ['items'=>$stmt->fetchAll(),'total'=>$total];
}
function findPagamentoById(PDO $pdo, int $id): ?array {
    $stmt=$pdo->prepare('SELECT * FROM pagamentos WHERE id=? LIMIT 1'); $stmt->execute([$id]); $r=$stmt->fetch(); return $r?:null;
}
function createPagamento(PDO $pdo, array $d): int {
    $stmt=$pdo->prepare('INSERT INTO pagamentos (atendimento_id,valor,forma,status,gateway,referencia_externa,qr_code_payload,qr_code_base64,payload_resposta_json,expira_em,pago_em,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
    $stmt->execute([$d['atendimento_id'],$d['valor'],$d['forma'],$d['status'],$d['gateway']??null,$d['referencia_externa']??null,$d['qr_code_payload']??null,$d['qr_code_base64']??null,$d['payload_resposta_json']??null,$d['expira_em']??null,$d['pago_em']??null,$d['created_by']??null]);
    return (int)$pdo->lastInsertId();
}
function cancelarPagamento(PDO $pdo, int $id, string $justificativa): void {
    $stmt=$pdo->prepare('UPDATE pagamentos SET status="cancelado", justificativa_cancelamento=?, updated_at=NOW() WHERE id=?');
    $stmt->execute([$justificativa,$id]);
}
function listItensByAtendimento(PDO $pdo, int $atendimentoId): array {
    $stmt=$pdo->prepare('SELECT * FROM atendimento_itens WHERE atendimento_id=? ORDER BY id DESC');
    $stmt->execute([$atendimentoId]); return $stmt->fetchAll();
}
function createItemAtendimento(PDO $pdo, array $d): int {
    $stmt=$pdo->prepare('INSERT INTO atendimento_itens (atendimento_id,servico_produto_id,descricao,quantidade,valor_unitario,subtotal) VALUES (?,?,?,?,?,?)');
    $stmt->execute([$d['atendimento_id'],$d['servico_produto_id']??null,$d['descricao'],$d['quantidade'],$d['valor_unitario'],$d['subtotal']]);
    return (int)$pdo->lastInsertId();
}
