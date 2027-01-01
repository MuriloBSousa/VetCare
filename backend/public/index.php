<?php
declare(strict_types=1);


function loadEnv(string $path): void {
    if (!is_file($path)) return;
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) continue;
        [$k,$v] = explode('=', $line, 2);
        $k = trim($k); $v = trim($v);
        if ($k === '') continue;
        if ((str_starts_with($v,'"') && str_ends_with($v,'"')) || (str_starts_with($v,"'") && str_ends_with($v,"'"))) $v = substr($v,1,-1);
        if (getenv($k) === false) { putenv($k.'='.$v); $_ENV[$k]=$v; }
    }
}
loadEnv(__DIR__ . '/../.env');
if (session_status() === PHP_SESSION_NONE) { session_start(); }
require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/audit.php';
require_once __DIR__ . '/../helpers/pagination.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/UserModel.php';
require_once __DIR__ . '/../models/AuthSecurityModel.php';
require_once __DIR__ . '/../models/TutorModel.php';
require_once __DIR__ . '/../models/AnimalModel.php';
require_once __DIR__ . '/../models/AgendamentoModel.php';
require_once __DIR__ . '/../models/AtendimentoModel.php';
require_once __DIR__ . '/../models/ProntuarioModel.php';
require_once __DIR__ . '/../models/FinanceiroModel.php';
require_once __DIR__ . '/../models/RelatorioModel.php';
require_once __DIR__ . '/../models/DisponibilidadeModel.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../controllers/AuthController.php';
require_once __DIR__ . '/../controllers/UsersController.php';
require_once __DIR__ . '/../controllers/TutoresController.php';
require_once __DIR__ . '/../controllers/AnimalsController.php';
require_once __DIR__ . '/../controllers/AgendamentosController.php';
require_once __DIR__ . '/../controllers/AtendimentosController.php';
require_once __DIR__ . '/../controllers/ProntuariosController.php';
require_once __DIR__ . '/../controllers/FinanceiroController.php';
require_once __DIR__ . '/../controllers/RelatoriosController.php';
require_once __DIR__ . '/../controllers/CatalogoController.php';
require_once __DIR__ . '/../controllers/DisponibilidadeController.php';
require_once __DIR__ . '/../routes/api.php';

handleCors();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$uri = $_SERVER['REQUEST_URI'] ?? '/';
$path = parse_url($uri, PHP_URL_PATH) ?: '/';

$scriptName = str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? '');
$baseDir = rtrim(str_replace('\\', '/', dirname($scriptName)), '/');
if ($baseDir !== '' && $baseDir !== '/' && str_starts_with($path, $baseDir)) {
    $path = substr($path, strlen($baseDir)) ?: '/';
}

$path = '/' . trim($path, '/');
if ($path !== '/') {
    $path = rtrim($path, '/');
}

try {
    dispatch($method, $path);
} catch (Throwable $e) {
    apiError('Erro interno no servidor.', 500, [
        'exception' => [$e->getMessage()],
    ]);
}