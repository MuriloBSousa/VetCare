<?php
declare(strict_types=1);

function jsonResponse(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function apiSuccess(mixed $data = null, string $message = 'OK', int $status = 200): void
{
    jsonResponse([
        'success' => true,
        'message' => $message,
        'data' => $data,
        'errors' => null,
    ], $status);
}

function apiError(string $message, int $status = 400, mixed $errors = null, mixed $data = null): void
{
    jsonResponse([
        'success' => false,
        'message' => $message,
        'data' => $data,
        'errors' => $errors,
    ], $status);
}