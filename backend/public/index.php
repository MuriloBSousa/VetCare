<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/cors.php';
require_once __DIR__ . '/../helpers/response.php';
require_once __DIR__ . '/../helpers/audit.php';
require_once __DIR__ . '/../helpers/pagination.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../models/UserModel.php';
require_once __DIR__ . '/../models/TutorModel.php';
require_once __DIR__ . '/../models/AnimalModel.php';
require_once __DIR__ . '/../models/AgendamentoModel.php';
require_once __DIR__ . '/../models/AtendimentoModel.php';
require_once __DIR__ . '/../models/ProntuarioModel.php';
require_once __DIR__ . '/../models/FinanceiroModel.php';
require_once __DIR__ . '/../models/RelatorioModel.php';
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