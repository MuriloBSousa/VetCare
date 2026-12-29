<?php
declare(strict_types=1);

function listProntuarios(PDO $pdo, ?int $animalId = null, array $filters = []): array {
    $sql = 'FROM prontuarios p
        JOIN animais a ON a.id=p.animal_id
        JOIN veterinarios v ON v.id=p.veterinario_id
        LEFT JOIN tutores t ON t.id=a.tutor_id';
    $where=[]; $params=[];
    if($animalId !== null){ $where[]='p.animal_id=?'; $params[]=$animalId; }
    $q=trim((string)($filters['q'] ?? ''));
    if($q!==''){ $like='%'.$q.'%'; $where[]='(a.nome LIKE ? OR v.nome LIKE ? OR t.nome LIKE ? OR p.diagnostico LIKE ? OR p.queixa LIKE ?)'; array_push($params,$like,$like,$like,$like,$like); }
    $whereSql = $where ? (' WHERE '.implode(' AND ',$where)) : '';
    $count=$pdo->prepare('SELECT COUNT(*) as total '.$sql.$whereSql); $count->execute($params); $total=(int)($count->fetch()['total'] ?? 0);
    $select='SELECT p.*, a.nome AS animal_nome, t.nome AS tutor_nome, v.nome AS veterinario_nome '.$sql.$whereSql.' ORDER BY p.data_atendimento DESC, p.id DESC';
    if(!empty($filters['limit'])) $select .= ' LIMIT '.(int)$filters['limit'].' OFFSET '.(int)($filters['offset'] ?? 0);
    $stmt=$pdo->prepare($select); $stmt->execute($params);
    return ['items'=>$stmt->fetchAll(),'total'=>$total];
}
function findProntuarioById(PDO $pdo, int $id): ?array {
    $stmt=$pdo->prepare('SELECT p.*, a.nome AS animal_nome, t.nome AS tutor_nome, v.nome AS veterinario_nome
        FROM prontuarios p
        JOIN animais a ON a.id=p.animal_id
        JOIN veterinarios v ON v.id=p.veterinario_id
        LEFT JOIN tutores t ON t.id=a.tutor_id
        WHERE p.id=? LIMIT 1');
    $stmt->execute([$id]); $r=$stmt->fetch(); return $r?:null;
}
function findProntuarioByAtendimento(PDO $pdo, int $atendimentoId): ?array {
    $stmt=$pdo->prepare('SELECT * FROM prontuarios WHERE atendimento_id=? LIMIT 1');
    $stmt->execute([$atendimentoId]); $r=$stmt->fetch(); return $r?:null;
}
function createProntuario(PDO $pdo, array $d): int {
    $stmt=$pdo->prepare('INSERT INTO prontuarios (atendimento_id,animal_id,veterinario_id,data_atendimento,queixa,historico,diagnostico,tratamento,prescricao,observacoes,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
    $stmt->execute([$d['atendimento_id'],$d['animal_id'],$d['veterinario_id'],$d['data_atendimento'],$d['queixa'],$d['historico'],$d['diagnostico'],$d['tratamento'],$d['prescricao'],$d['observacoes'],$d['created_by'] ?? null]);
    return (int)$pdo->lastInsertId();
}
function updateProntuario(PDO $pdo, int $id, array $d): void {
    $stmt=$pdo->prepare('UPDATE prontuarios SET data_atendimento=?, queixa=?, historico=?, diagnostico=?, tratamento=?, prescricao=?, observacoes=?, updated_by=? WHERE id=?');
    $stmt->execute([$d['data_atendimento'],$d['queixa'],$d['historico'],$d['diagnostico'],$d['tratamento'],$d['prescricao'],$d['observacoes'],$d['updated_by'] ?? null,$id]);
}
function createProntuarioRevisao(PDO $pdo, int $prontuarioId, int $userId, array $antes, array $depois): void {
    $stmt=$pdo->prepare('INSERT INTO prontuario_revisoes (prontuario_id,usuario_id,dados_antes_json,dados_depois_json) VALUES (?,?,?,?)');
    $stmt->execute([$prontuarioId,$userId,json_encode($antes,JSON_UNESCAPED_UNICODE),json_encode($depois,JSON_UNESCAPED_UNICODE)]);
}
