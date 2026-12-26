<?php
declare(strict_types=1);

function listAuditoria(PDO $pdo, int $limit=200): array {
    $stmt=$pdo->prepare('SELECT a.*, u.nome AS usuario_nome FROM auditoria a LEFT JOIN usuarios u ON u.id=a.usuario_id ORDER BY a.created_at DESC, a.id DESC LIMIT ?');
    $stmt->bindValue(1,$limit,PDO::PARAM_INT); $stmt->execute(); return $stmt->fetchAll();
}

function periodoRange(string $periodo, string $ref): array {
    $dt = new DateTime($ref);
    if($periodo==='dia'){ $start=(clone $dt)->setTime(0,0,0); $end=(clone $dt)->setTime(23,59,59); }
    elseif($periodo==='semana'){ $start=(clone $dt)->modify('monday this week')->setTime(0,0,0); $end=(clone $dt)->modify('sunday this week')->setTime(23,59,59); }
    elseif($periodo==='ano'){ $start=new DateTime($dt->format('Y-01-01 00:00:00')); $end=new DateTime($dt->format('Y-12-31 23:59:59')); }
    else { $start=new DateTime($dt->format('Y-m-01 00:00:00')); $end=(clone $start)->modify('last day of this month')->setTime(23,59,59); $periodo='mes'; }
    return [$start->format('Y-m-d H:i:s'), $end->format('Y-m-d H:i:s'), $periodo];
}