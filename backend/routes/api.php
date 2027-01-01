<?php
declare(strict_types=1);

function getJsonInput(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') return [];
    $data = json_decode($raw, true);
    if (json_last_error() !== JSON_ERROR_NONE || !is_array($data)) apiError('JSON inválido no corpo da requisição.', 400);
    return $data;
}

function dispatch(string $method, string $path): void
{
    if ($method === 'GET' && $path === '/api/health') apiSuccess(['status' => 'ok'], 'API VetCare ativa.');

    if ($method === 'POST' && $path === '/api/login') loginController();
    if ($method === 'POST' && $path === '/api/register') registerPublicController();
    if ($method === 'GET' && $path === '/api/auth/google/url') googleAuthUrlController();
    if ($method === 'GET' && $path === '/api/auth/google/callback') googleCallbackController();
    if ($method === 'GET' && $path === '/api/me') meController();
    if ($method === 'POST' && $path === '/api/logout') logoutController();
    if ($method === 'POST' && $path === '/api/auth/refresh') refreshTokenController();
    if ($method === 'POST' && $path === '/api/me/senha') changeMyPasswordController();
    if ($method === 'POST' && $path === '/api/forgot-password') forgotPasswordController();
    if ($method === 'POST' && $path === '/api/reset-password') resetPasswordController();

    if ($method === 'GET' && $path === '/api/usuarios') listUsersController();
    if ($method === 'POST' && $path === '/api/usuarios') createUserController();
    if (preg_match('#^/api/usuarios/(\d+)$#', $path, $m)) { $id=(int)$m[1]; if($method==='GET') showUserController($id); if($method==='PUT') updateUserController($id); }
    if (preg_match('#^/api/usuarios/(\d+)/status$#', $path, $m)) { $id=(int)$m[1]; if($method==='PATCH') updateUserStatusController($id); }

    if ($method === 'GET' && $path === '/api/tutores') listTutoresController();
    if ($method === 'POST' && $path === '/api/tutores') createTutorController();
    if (preg_match('#^/api/tutores/(\d+)$#', $path, $m)) { $id=(int)$m[1]; if($method==='GET') showTutorController($id); if($method==='PUT') updateTutorController($id); }

    if ($method === 'GET' && $path === '/api/animais') listAnimaisController();
    if ($method === 'POST' && $path === '/api/animais') createAnimalController();
    if (preg_match('#^/api/animais/(\d+)$#', $path, $m)) { $id=(int)$m[1]; if($method==='GET') showAnimalController($id); if($method==='PUT') updateAnimalController($id); }

    if ($method === 'GET' && $path === '/api/agendamentos') listAgendamentosController();
    if ($method === 'POST' && $path === '/api/agendamentos') createAgendamentoController();
    if (preg_match('#^/api/agendamentos/(\d+)$#', $path, $m)) { $id=(int)$m[1]; if($method==='GET') showAgendamentoController($id); }
    if (preg_match('#^/api/agendamentos/(\d+)/status$#', $path, $m)) { $id=(int)$m[1]; if($method==='PATCH') updateAgendamentoStatusController($id); }

    if (preg_match('#^/api/agendamentos/(\d+)/remarcar$#', $path, $m)) { $id=(int)$m[1]; if($method==='PATCH') remarcarAgendamentoController($id); }

    if ($method === 'GET' && $path === '/api/disponibilidades') listDisponibilidadesController();
    if ($method === 'POST' && $path === '/api/disponibilidades') createDisponibilidadeController();
    if (preg_match('#^/api/disponibilidades/(\d+)$#', $path, $m)) { $id=(int)$m[1]; if($method==='DELETE') deleteDisponibilidadeController($id); }

    if ($method === 'GET' && $path === '/api/atendimentos') listAtendimentosController();
    if ($method === 'POST' && $path === '/api/atendimentos') createAtendimentoController();
    if (preg_match('#^/api/atendimentos/(\d+)$#', $path, $m)) { $id=(int)$m[1]; if($method==='GET') showAtendimentoController($id); }
    if (preg_match('#^/api/atendimentos/(\d+)/status$#', $path, $m)) { $id=(int)$m[1]; if($method==='PATCH') updateAtendimentoStatusController($id); }
    if (preg_match('#^/api/atendimentos/(\d+)/itens$#', $path, $m)) { $id=(int)$m[1]; if($method==='GET') listItensAtendimentoController($id); if($method==='POST') createItemAtendimentoController($id); }

    if ($method === 'GET' && $path === '/api/prontuarios') listProntuariosController();
    if ($method === 'POST' && $path === '/api/prontuarios') saveProntuarioController();
    if (preg_match('#^/api/prontuarios/(\d+)$#', $path, $m)) { $id=(int)$m[1]; if($method==='GET') showProntuarioController($id); }

    if ($method === 'GET' && $path === '/api/pagamentos') listPagamentosController();
    if ($method === 'POST' && $path === '/api/pagamentos') createPagamentoController();
    if (preg_match('#^/api/pagamentos/(\d+)/cancelar$#', $path, $m)) { $id=(int)$m[1]; if($method==='PATCH') cancelarPagamentoController($id); }

    if ($method === 'GET' && $path === '/api/auditoria') listAuditoriaController();
    if ($method === 'GET' && $path === '/api/relatorios/financeiro') relatorioFinanceiroController();
    if ($method === 'GET' && $path === '/api/relatorios/agendamentos') relatorioAgendamentosController();

    // Catalogo / Cadastros base
    if ($method === 'GET' && $path === '/api/servicos') listServicosController();
    if ($method === 'POST' && $path === '/api/servicos') createServicoController();
    if (preg_match('#^/api/servicos/(\d+)$#', $path, $m)) { $id=(int)$m[1]; if($method==='PUT') updateServicoController($id); }

    if ($method === 'GET' && $path === '/api/veterinarios') listVeterinariosController();
    if ($method === 'POST' && $path === '/api/veterinarios') createVeterinarioController();
    if (preg_match('#^/api/veterinarios/(\d+)$#', $path, $m)) { $id=(int)$m[1]; if($method==='PUT') updateVeterinarioController($id); }

    if ($method === 'GET' && $path === '/api/especies') listEspeciesController();
    if ($method === 'POST' && $path === '/api/especies') createEspecieController();
    if (preg_match('#^/api/especies/(\d+)$#', $path, $m)) { $id=(int)$m[1]; if($method==='PUT') updateEspecieController($id); }

    if ($method === 'GET' && $path === '/api/racas') listRacasController();
    if ($method === 'POST' && $path === '/api/racas') createRacaController();
    if (preg_match('#^/api/racas/(\d+)$#', $path, $m)) { $id=(int)$m[1]; if($method==='PUT') updateRacaController($id); }

    // Configuracoes
    if ($method === 'GET' && $path === '/api/configuracoes') listConfiguracoesController();
    if ($method === 'PUT' && $path === '/api/configuracoes') updateConfiguracoesController();

    apiError('Rota não encontrada.', 404, ['method' => $method, 'path' => $path]);
}
