<?php
declare(strict_types=1);

function paginationParams(int $defaultPerPage = 10, int $maxPerPage = 100): array
{
    $page = isset($_GET['page']) ? (int)$_GET['page'] : 0;
    $perPage = isset($_GET['per_page']) ? (int)$_GET['per_page'] : 0;
    $enabled = $page > 0 || $perPage > 0 || isset($_GET['q']) || isset($_GET['status']) || isset($_GET['ativo']) || isset($_GET['perfil']);
    if ($page <= 0) $page = 1;
    if ($perPage <= 0) $perPage = $defaultPerPage;
    if ($perPage > $maxPerPage) $perPage = $maxPerPage;
    $offset = ($page - 1) * $perPage;
    return ['enabled' => $enabled, 'page' => $page, 'per_page' => $perPage, 'offset' => $offset];
}

function paginationMeta(int $total, int $page, int $perPage): array
{
    $pages = max(1, (int)ceil($total / max(1, $perPage)));
    return ['total' => $total, 'page' => $page, 'per_page' => $perPage, 'pages' => $pages];
}
