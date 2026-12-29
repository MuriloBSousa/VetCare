<?php
declare(strict_types=1);

function listAuditoria(PDO $pdo, array $filters = []): array {
    $sql = 'FROM auditoria a LEFT JOIN usuarios u ON u.id=a.usuario_id';
    $where=[]; $params=[];
    $q=trim((string)($filters['q'] ?? ''));
    if($q!==''){ $where[]='(a.acao LIKE ? OR a.entidade LIKE ? OR a.detalhes LIKE ? OR u.nome LIKE ?)'; $like='%'.$q.'%'; array_push($params,$like,$like,$like,$like); }
    $ent = trim((string)($filters['entidade'] ?? ''));
    if($ent!==''){ $where[]='a.entidade = ?'; $params[]=$ent; }
    $acao = trim((string)($filters['acao'] ?? ''));
    if($acao!==''){ $where[]='a.acao = ?'; $params[]=$acao; }
    $whereSql = $where ? (' WHERE '.implode(' AND ',$where)) : '';
    $count=$pdo->prepare('SELECT COUNT(*) as total '.$sql.$whereSql); $count->execute($params); $total=(int)($count->fetch()['total'] ?? 0);
    $select='SELECT a.*, u.nome AS usuario_nome '.$sql.$whereSql.' ORDER BY a.created_at DESC, a.id DESC';
    if(!empty($filters['limit'])) $select.=' LIMIT '.(int)$filters['limit'].' OFFSET '.(int)($filters['offset'] ?? 0);
    $stmt=$pdo->prepare($select); $stmt->execute($params);
    return ['items'=>$stmt->fetchAll(),'total'=>$total];
}

function periodoRange(string $periodo, string $ref): array {
    $dt = new DateTime($ref);
    if($periodo==='dia'){ $start=(clone $dt)->setTime(0,0,0); $end=(clone $dt)->setTime(23,59,59); }
    elseif($periodo==='semana'){ $start=(clone $dt)->modify('monday this week')->setTime(0,0,0); $end=(clone $dt)->modify('sunday this week')->setTime(23,59,59); }
    elseif($periodo==='ano'){ $start=new DateTime($dt->format('Y-01-01 00:00:00')); $end=new DateTime($dt->format('Y-12-31 23:59:59')); }
    else { $start=new DateTime($dt->format('Y-m-01 00:00:00')); $end=(clone $start)->modify('last day of this month')->setTime(23,59,59); $periodo='mes'; }
    return [$start->format('Y-m-d H:i:s'), $end->format('Y-m-d H:i:s'), $periodo];
}
