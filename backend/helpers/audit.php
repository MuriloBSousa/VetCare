<?php
declare(strict_types=1);

function registrarAuditoria(PDO $pdo, ?int $usuarioId, string $acao, string $entidade, $entidadeId = null, ?string $detalhes = null): void
{
    try {
        $stmt = $pdo->prepare('INSERT INTO auditoria (usuario_id, acao, entidade, entidade_id, detalhes, ip, user_agent, origem) VALUES (?,?,?,?,?,?,?,?)');
        $stmt->execute([
            $usuarioId,
            $acao,
            $entidade,
            $entidadeId !== null ? (string)$entidadeId : null,
            $detalhes,
            $_SERVER['REMOTE_ADDR'] ?? null,
            substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255),
            'api'
        ]);
    } catch (Throwable $e) {
        // nao bloqueia fluxo principal
    }
}
