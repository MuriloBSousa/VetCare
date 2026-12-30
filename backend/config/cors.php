<?php
declare(strict_types=1);

function cors_allow_origin(): string
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowed = getenv('CORS_ALLOWED_ORIGINS') ?: 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://localhost';
    $list = array_filter(array_map('trim', explode(',', $allowed)));
    if ($origin && in_array($origin, $list, true)) return $origin;
    if ($origin && preg_match('#^https?://(localhost|127\.0\.0\.1)(:\d+)?$#', $origin)) return $origin;
    return $list[0] ?? 'http://localhost:5173';
}

function handleCors(): void
{
    $origin = cors_allow_origin();
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
    header('Access-Control-Max-Age: 86400');
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}
