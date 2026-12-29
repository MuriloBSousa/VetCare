<?php
declare(strict_types=1);

function listAtendimentos(PDO $pdo, array $filters = []): array {
    $sql = 'FROM atendimentos atd
        JOIN tutores t ON t.id=atd.tutor_id
        JOIN animais a ON a.id=atd.animal_id
        JOIN veterinarios v ON v.id=atd.veterinario_id';
    $where=[]; $params=[];
    $q=trim((string)($filters['q'] ?? ''));
    if($q!==''){ $like='%'.$q.'%'; $where[]='(a.nome LIKE ? OR t.nome LIKE ? OR v.nome LIKE ? OR atd.status LIKE ?)'; array_push($params,$like,$like,$like,$like); }
    $status=trim((string)($filters['status'] ?? '')); if($status!==''){ $where[]='atd.status=?'; $params[]=$status; }
    $whereSql = $where ? (' WHERE '.implode(' AND ',$where)) : '';
    $count=$pdo->prepare('SELECT COUNT(*) as total '.$sql.$whereSql); $count->execute($params); $total=(int)($count->fetch()['total'] ?? 0);
    $select='SELECT atd.*, t.nome AS tutor_nome, a.nome AS animal_nome, v.nome AS veterinario_nome '.$sql.$whereSql.' ORDER BY atd.inicio_em DESC, atd.id DESC';
    if(!empty($filters['limit'])) $select .= ' LIMIT '.(int)$filters['limit'].' OFFSET '.(int)($filters['offset'] ?? 0);
    $stmt = $pdo->prepare($select); $stmt->execute($params);
    return ['items'=>$stmt->fetchAll(),'total'=>$total];
}
function findAtendimentoById(PDO $pdo, int $id): ?array {
    $stmt = $pdo->prepare('SELECT atd.*, t.nome AS tutor_nome, a.nome AS animal_nome, v.nome AS veterinario_nome
        FROM atendimentos atd
        JOIN tutores t ON t.id=atd.tutor_id
        JOIN animais a ON a.id=atd.animal_id
        JOIN veterinarios v ON v.id=atd.veterinario_id
        WHERE atd.id=? LIMIT 1');
    $stmt->execute([$id]); $r=$stmt->fetch(); return $r?:null;
}
function createAtendimento(PDO $pdo, array $d): int {
    $stmt=$pdo->prepare('INSERT INTO atendimentos (agendamento_id,animal_id,tutor_id,veterinario_id,tipo,inicio_em,status,observacoes,created_by) VALUES (?,?,?,?,?,?,?,?,?)');
    $stmt->execute([$d['agendamento_id']??null,$d['animal_id'],$d['tutor_id'],$d['veterinario_id'],$d['tipo'],$d['inicio_em'],$d['status'] ?? 'em_andamento',$d['observacoes']??null,$d['created_by']??null]);
    return (int)$pdo->lastInsertId();
}
function updateAtendimentoStatus(PDO $pdo, int $id, string $status): void {
    $fim = in_array($status,['concluido','cancelado'],true) ? date('Y-m-d H:i:s') : null;
    $stmt=$pdo->prepare('UPDATE atendimentos SET status=?, fim_em=COALESCE(?, fim_em) WHERE id=?');
    $stmt->execute([$status,$fim,$id]);
}
function findAtendimentoByAgendamento(PDO $pdo, int $agendamentoId): ?array {
    $stmt=$pdo->prepare('SELECT * FROM atendimentos WHERE agendamento_id=? LIMIT 1');
    $stmt->execute([$agendamentoId]); $r=$stmt->fetch(); return $r?:null;
}
