<?php
declare(strict_types=1);

function listProntuarios(PDO $pdo, ?int $animalId = null): array {
    $sql='SELECT p.*, a.nome AS animal_nome, v.nome AS veterinario_nome FROM prontuarios p JOIN animais a ON a.id=p.animal_id JOIN veterinarios v ON v.id=p.veterinario_id';
    $params=[]; if($animalId!==null){ $sql.=' WHERE p.animal_id=?'; $params[]=$animalId; }
    $sql.=' ORDER BY p.data_atendimento DESC, p.id DESC';
    $stmt=$pdo->prepare($sql); $stmt->execute($params); return $stmt->fetchAll();
}
function findProntuarioById(PDO $pdo, int $id): ?array {
    $stmt=$pdo->prepare('SELECT p.*, a.nome AS animal_nome, v.nome AS veterinario_nome FROM prontuarios p JOIN animais a ON a.id=p.animal_id JOIN veterinarios v ON v.id=p.veterinario_id WHERE p.id=? LIMIT 1');
    $stmt->execute([$id]); $r=$stmt->fetch(); return $r?:null;
}
function findProntuarioByAtendimento(PDO $pdo, int $atendimentoId): ?array {
    $stmt=$pdo->prepare('SELECT * FROM prontuarios WHERE atendimento_id=? LIMIT 1');
    $stmt->execute([$atendimentoId]); $r=$stmt->fetch(); return $r?:null;
}
function createProntuario(PDO $pdo, array $d): int {
    $stmt=$pdo->prepare('INSERT INTO prontuarios (atendimento_id,animal_id,veterinario_id,data_atendimento,queixa,historico,diagnostico,tratamento,prescricao,observacoes,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
    $stmt->execute([$d['atendimento_id'],$d['animal_id'],$d['veterinario_id'],$d['data_atendimento'],$d['queixa']??null,$d['historico']??null,$d['diagnostico']??null,$d['tratamento']??null,$d['prescricao']??null,$d['observacoes']??null,$d['created_by']??null]);
    return (int)$pdo->lastInsertId();
}
function updateProntuario(PDO $pdo, int $id, array $d): void {
    $stmt=$pdo->prepare('UPDATE prontuarios SET data_atendimento=?, queixa=?, historico=?, diagnostico=?, tratamento=?, prescricao=?, observacoes=?, updated_by=? WHERE id=?');
    $stmt->execute([$d['data_atendimento'],$d['queixa']??null,$d['historico']??null,$d['diagnostico']??null,$d['tratamento']??null,$d['prescricao']??null,$d['observacoes']??null,$d['updated_by']??null,$id]);
}
function createProntuarioRevisao(PDO $pdo, int $prontuarioId, ?int $userId, array $antes, array $depois): void {
    $stmt=$pdo->prepare('INSERT INTO prontuario_revisoes (prontuario_id, editado_por_usuario_id, dados_anteriores_json, dados_novos_json) VALUES (?,?,?,?)');
    $stmt->execute([$prontuarioId,$userId,json_encode($antes, JSON_UNESCAPED_UNICODE), json_encode($depois, JSON_UNESCAPED_UNICODE)]);
}