-- ============================================================================
-- VetCare - Seed v2 (dados fictícios para testes)
-- Compatível com: vetcare_schema_v2.sql (MySQL 8.0+)
-- ============================================================================
-- CREDENCIAIS DE TESTE (senha em texto apenas aqui nos comentários)
-- ----------------------------------------------------------------------------
-- ADMINISTRADOR:
--   - admin@vetcare.com / 123456 (Carlos Eduardo Menezes)
--
-- VETERINÁRIOS:
--   - ana.souza@vetcare.com / 123456 (Dra. Ana Beatriz Souza)
--   - carlos.lima@vetcare.com / 123456 (Dr. Carlos Henrique Lima)
--
-- TUTORES:
--   - mariana.costa@email.com / 123456 (Mariana Costa)
--   - rafael.almeida@email.com / 123456 (Rafael Almeida)
--   - camila.santos@email.com / 123456 (Camila Santos)
--   - pedro.oliveira@email.com / 123456 (Pedro Oliveira)
--   - ana.ribeiro@email.com / 123456 (Ana Ribeiro)
--   - lucas.martins@email.com / 123456 (Lucas Martins)
--
-- OBS: As senhas no banco ficam em `usuarios.senha_hash` (password_hash do PHP).
--     Hash abaixo gerado com: password_hash('123456', PASSWORD_DEFAULT)
-- ============================================================================

USE `vetcare`;
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Limpa dados (ordem segura para reexecução em ambiente de teste)
DELETE FROM `prontuario_revisoes`;
DELETE FROM `pagamentos`;
DELETE FROM `atendimento_itens`;
DELETE FROM `prontuarios`;
DELETE FROM `atendimentos`;
DELETE FROM `agendamentos`;
DELETE FROM `bloqueios_agenda`;
DELETE FROM `horarios_funcionamento`;
DELETE FROM `auditoria`;
DELETE FROM `password_resets`;
DELETE FROM `usuario_sessoes`;
DELETE FROM `usuario_papel`;
DELETE FROM `papel_permissao`;
DELETE FROM `permissoes`;
DELETE FROM `papeis`;
DELETE FROM `animais`;
DELETE FROM `racas`;
DELETE FROM `especies`;
DELETE FROM `servicos_produtos`;
DELETE FROM `tutores`;
DELETE FROM `veterinarios`;
DELETE FROM `configuracoes_clinica`;
DELETE FROM `usuarios`;

ALTER TABLE `usuarios` AUTO_INCREMENT = 1;
ALTER TABLE `papeis` AUTO_INCREMENT = 1;
ALTER TABLE `permissoes` AUTO_INCREMENT = 1;
ALTER TABLE `tutores` AUTO_INCREMENT = 1;
ALTER TABLE `veterinarios` AUTO_INCREMENT = 1;
ALTER TABLE `especies` AUTO_INCREMENT = 1;
ALTER TABLE `racas` AUTO_INCREMENT = 1;
ALTER TABLE `animais` AUTO_INCREMENT = 1;
ALTER TABLE `servicos_produtos` AUTO_INCREMENT = 1;
ALTER TABLE `agendamentos` AUTO_INCREMENT = 1;
ALTER TABLE `atendimentos` AUTO_INCREMENT = 1;
ALTER TABLE `prontuarios` AUTO_INCREMENT = 1;
ALTER TABLE `prontuario_revisoes` AUTO_INCREMENT = 1;
ALTER TABLE `atendimento_itens` AUTO_INCREMENT = 1;
ALTER TABLE `pagamentos` AUTO_INCREMENT = 1;
ALTER TABLE `horarios_funcionamento` AUTO_INCREMENT = 1;
ALTER TABLE `bloqueios_agenda` AUTO_INCREMENT = 1;
ALTER TABLE `auditoria` AUTO_INCREMENT = 1;
ALTER TABLE `usuario_sessoes` AUTO_INCREMENT = 1;
ALTER TABLE `password_resets` AUTO_INCREMENT = 1;

-- ---------------------------------------------------------------------------
-- 1) RBAC - Papéis
-- ---------------------------------------------------------------------------
INSERT INTO `papeis` (`id`, `nome`, `slug`, `descricao`) VALUES
(1, 'Administrador', 'admin', 'Acesso administrativo completo'),
(2, 'Veterinário', 'veterinario', 'Acesso clínico e operacional'),
(3, 'Tutor', 'tutor', 'Acesso do tutor aos próprios animais e agendamentos');

-- ---------------------------------------------------------------------------
-- 2) RBAC - Permissões
-- ---------------------------------------------------------------------------
INSERT INTO `permissoes` (`id`, `chave`, `modulo`, `descricao`) VALUES
(1,  'usuarios.ver',                 'usuarios',     'Visualizar usuários'),
(2,  'usuarios.criar',               'usuarios',     'Criar usuários'),
(3,  'usuarios.editar',              'usuarios',     'Editar usuários'),
(4,  'usuarios.inativar',            'usuarios',     'Ativar/inativar usuários'),
(5,  'auditoria.ver',                'auditoria',    'Visualizar auditoria'),
(6,  'relatorios.financeiro.ver',    'relatorios',   'Visualizar relatório financeiro'),
(7,  'relatorios.agendamentos.ver',  'relatorios',   'Visualizar relatório de agendamentos'),
(8,  'tutores.ver',                  'tutores',      'Visualizar tutores'),
(9,  'tutores.criar',                'tutores',      'Criar tutores'),
(10, 'tutores.editar',               'tutores',      'Editar tutores'),
(11, 'animais.ver',                  'animais',      'Visualizar animais'),
(12, 'animais.ver_proprios',         'animais',      'Visualizar próprios animais (tutor)'),
(13, 'animais.criar',                'animais',      'Criar animais'),
(14, 'animais.editar',               'animais',      'Editar animais'),
(15, 'agendamentos.ver',             'agendamentos', 'Visualizar agendamentos'),
(16, 'agendamentos.ver_proprios',    'agendamentos', 'Visualizar próprios agendamentos (tutor)'),
(17, 'agendamentos.criar',           'agendamentos', 'Criar agendamento'),
(18, 'agendamentos.confirmar',       'agendamentos', 'Confirmar agendamento'),
(19, 'agendamentos.cancelar',        'agendamentos', 'Cancelar agendamento'),
(20, 'atendimentos.ver',             'atendimentos', 'Visualizar atendimentos'),
(21, 'atendimentos.criar',           'atendimentos', 'Criar/iniciar atendimento'),
(22, 'atendimentos.editar',          'atendimentos', 'Editar atendimento'),
(23, 'prontuarios.ver',              'prontuarios',  'Visualizar prontuários'),
(24, 'prontuarios.criar',            'prontuarios',  'Criar prontuário'),
(25, 'prontuarios.editar',           'prontuarios',  'Editar prontuário'),
(26, 'catalogo.ver',                 'catalogo',     'Visualizar serviços/produtos'),
(27, 'catalogo.editar',              'catalogo',     'Criar/editar serviços/produtos'),
(28, 'financeiro.ver',               'financeiro',   'Visualizar financeiro'),
(29, 'pagamentos.registrar',         'financeiro',   'Registrar pagamentos'),
(30, 'configuracoes.editar',         'configuracoes','Editar configurações');

-- ---------------------------------------------------------------------------
-- 3) RBAC - Papel x Permissão
-- ---------------------------------------------------------------------------
-- ADMIN (todas)
INSERT INTO `papel_permissao` (`papel_id`, `permissao_id`)
SELECT 1, id FROM `permissoes`;

-- VETERINARIO
INSERT INTO `papel_permissao` (`papel_id`, `permissao_id`) VALUES
(2,8),(2,9),(2,10),(2,11),(2,13),(2,14),(2,15),(2,17),(2,18),(2,19),(2,20),(2,21),(2,22),(2,23),(2,24),(2,25),(2,26),(2,27),(2,28),(2,29),(2,6),(2,7),(2,30);

-- TUTOR
INSERT INTO `papel_permissao` (`papel_id`, `permissao_id`) VALUES
(3,12),(3,16),(3,17),(3,19),(3,26);

-- ---------------------------------------------------------------------------
-- 4) Usuários (senha_hash = bcrypt de "123456")
-- ---------------------------------------------------------------------------
INSERT INTO `usuarios` (`id`, `nome`, `email`, `senha_hash`, `telefone`, `cpf`, `ativo`, `email_verificado_em`, `ultimo_login_em`) VALUES
(1, 'Carlos Eduardo Menezes',   'admin@vetcare.com',          '$2y$10$0JnHEXM3xUcxGPg0MwNe7.smVWSKzko0EQvdR5qFLFAny2L8lEEU2', '(11) 99111-1001', '111.222.333-44', 1, NOW(), NOW()),
(2, 'Dra. Ana Beatriz Souza',   'ana.souza@vetcare.com',      '$2y$10$0JnHEXM3xUcxGPg0MwNe7.smVWSKzko0EQvdR5qFLFAny2L8lEEU2', '(11) 99222-2002', '222.333.444-55', 1, NOW(), NOW()),
(3, 'Dr. Carlos Henrique Lima', 'carlos.lima@vetcare.com',    '$2y$10$0JnHEXM3xUcxGPg0MwNe7.smVWSKzko0EQvdR5qFLFAny2L8lEEU2', '(11) 99333-3003', '333.444.555-66', 1, NOW(), NOW()),
(4, 'Mariana Costa',            'mariana.costa@email.com',    '$2y$10$0JnHEXM3xUcxGPg0MwNe7.smVWSKzko0EQvdR5qFLFAny2L8lEEU2', '(11) 98765-4321', '123.456.789-01', 1, NOW(), NULL),
(5, 'Rafael Almeida',           'rafael.almeida@email.com',   '$2y$10$0JnHEXM3xUcxGPg0MwNe7.smVWSKzko0EQvdR5qFLFAny2L8lEEU2', '(11) 97654-3210', '234.567.890-12', 1, NOW(), NULL),
(6, 'Camila Santos',            'camila.santos@email.com',    '$2y$10$0JnHEXM3xUcxGPg0MwNe7.smVWSKzko0EQvdR5qFLFAny2L8lEEU2', '(11) 96543-2109', '345.678.901-23', 1, NOW(), NULL),
(7, 'Pedro Oliveira',           'pedro.oliveira@email.com',   '$2y$10$0JnHEXM3xUcxGPg0MwNe7.smVWSKzko0EQvdR5qFLFAny2L8lEEU2', '(11) 95432-1098', '456.789.012-34', 1, NOW(), NULL),
(8, 'Ana Ribeiro',              'ana.ribeiro@email.com',      '$2y$10$0JnHEXM3xUcxGPg0MwNe7.smVWSKzko0EQvdR5qFLFAny2L8lEEU2', '(11) 94321-0987', '567.890.123-45', 1, NOW(), NULL),
(9, 'Lucas Martins',            'lucas.martins@email.com',    '$2y$10$0JnHEXM3xUcxGPg0MwNe7.smVWSKzko0EQvdR5qFLFAny2L8lEEU2', '(11) 93210-9876', '678.901.234-56', 1, NOW(), NULL);

-- ---------------------------------------------------------------------------
-- 5) Vínculo Usuário x Papel
-- ---------------------------------------------------------------------------
INSERT INTO `usuario_papel` (`usuario_id`, `papel_id`) VALUES
(1,1), -- admin
(2,2), -- veterinário
(3,2), -- veterinário
(4,3),(5,3),(6,3),(7,3),(8,3),(9,3); -- tutores

-- ---------------------------------------------------------------------------
-- 6) Perfis de domínio - Tutores (vinculados aos usuários tutores)
-- ---------------------------------------------------------------------------
INSERT INTO `tutores` (`id`, `usuario_id`, `nome`, `cpf`, `telefone`, `email`, `endereco`, `cidade`, `observacoes`) VALUES
(1, 4, 'Mariana Costa',  '123.456.789-01', '(11) 98765-4321', 'mariana.costa@email.com',  'Rua das Flores, 45',     'São Paulo', 'Prefere contato por WhatsApp.'),
(2, 5, 'Rafael Almeida', '234.567.890-12', '(11) 97654-3210', 'rafael.almeida@email.com', 'Av. Paulista, 1000',     'São Paulo', NULL),
(3, 6, 'Camila Santos',  '345.678.901-23', '(11) 96543-2109', 'camila.santos@email.com',  'Rua Bela Vista, 78',     'São Paulo', 'Tutora de dois animais.'),
(4, 7, 'Pedro Oliveira', '456.789.012-34', '(11) 95432-1098', 'pedro.oliveira@email.com', 'Rua do Sol, 210',        'Guarulhos', NULL),
(5, 8, 'Ana Ribeiro',    '567.890.123-45', '(11) 94321-0987', 'ana.ribeiro@email.com',    'Av. Central, 55',        'São Paulo', 'Animal com alergia alimentar.'),
(6, 9, 'Lucas Martins',  '678.901.234-56', '(11) 93210-9876', 'lucas.martins@email.com',  'Rua das Palmeiras, 300', 'Osasco',    NULL);

-- ---------------------------------------------------------------------------
-- 7) Perfis de domínio - Veterinários
-- ---------------------------------------------------------------------------
INSERT INTO `veterinarios` (`id`, `usuario_id`, `nome`, `crmv`, `especialidade`, `telefone`, `email`, `ativo`) VALUES
(1, 2, 'Dra. Ana Beatriz Souza',   'CRMV-SP 12345', 'Clínica geral',        '(11) 99222-2002', 'ana.souza@vetcare.com',   1),
(2, 3, 'Dr. Carlos Henrique Lima', 'CRMV-SP 67890', 'Dermatologia animal',  '(11) 99333-3003', 'carlos.lima@vetcare.com', 1);

-- ---------------------------------------------------------------------------
-- 8) Espécies e Raças
-- ---------------------------------------------------------------------------
INSERT INTO `especies` (`id`, `nome`, `ativo`) VALUES
(1, 'Cachorro', 1),
(2, 'Gato',     1),
(3, 'Ave',      1),
(4, 'Roedor',   1),
(5, 'Réptil',   1),
(6, 'Outros',   1);

INSERT INTO `racas` (`id`, `especie_id`, `nome`, `ativo`) VALUES
(1, 1, 'Labrador',            1),
(2, 1, 'Poodle',              1),
(3, 1, 'Vira-lata',           1),
(4, 2, 'Siamês',              1),
(5, 2, 'Sem raça definida',   1);

-- ---------------------------------------------------------------------------
-- 9) Animais (raca_id deve pertencer à especie_id)
-- ---------------------------------------------------------------------------
INSERT INTO `animais` (`id`, `tutor_id`, `especie_id`, `raca_id`, `nome`, `sexo`, `nascimento`, `peso_kg`, `cor`, `alergias`, `observacoes`) VALUES
(1, 1, 1, 1, 'Luna',   'femea',         '2024-07-10', 12.50, 'Caramelo', NULL,     'Muito dócil.'),
(2, 2, 2, 4, 'Theo',   'macho',         '2025-01-20',  4.20, 'Cinza',    'Frango', NULL),
(3, 3, 1, 2, 'Mel',    'femea',         '2023-09-05',  8.00, 'Branco',   NULL,     NULL),
(4, 4, 1, 3, 'Nina',   'femea',         '2025-08-15', 10.10, 'Preto',    NULL,     NULL),
(5, 5, 1, 1, 'Bento',  'macho',         '2022-11-01', 18.00, 'Dourado',  'Dipirona','Precisa de focinheira na consulta.'),
(6, 6, 2, 5, 'Amora',  'femea',         '2026-02-28',  3.60, 'Rajada',   NULL,     NULL),
(7, 3, 1, 3, 'Pipoca', 'femea',         '2025-11-25',  6.30, 'Bege',     NULL,     'Filhote ativa.'),
(8, 1, 1, 2, 'Oliver', 'macho',         '2021-06-30',  9.40, 'Marrom',   NULL,     NULL);

-- ---------------------------------------------------------------------------
-- 10) Serviços e Produtos
-- ---------------------------------------------------------------------------
INSERT INTO `servicos_produtos` (`id`, `nome`, `categoria`, `descricao`, `tipo`, `preco`, `duracao_minutos`, `ativo`) VALUES
(1, 'Consulta veterinária', 'Clínica',      'Avaliação clínica geral.',                'servico', 150.00, 30, 1),
(2, 'Vacinação',            'Preventivo',   'Aplicação de vacina conforme protocolo.', 'servico',  95.00, 20, 1),
(3, 'Retorno clínico',      'Clínica',      'Reavaliação pós-atendimento.',            'servico',  90.00, 20, 1),
(4, 'Curativo',             'Procedimento', 'Limpeza e curativo de lesão.',            'servico',  75.00, 30, 1),
(5, 'Banho e tosa',         'Estética',     'Higiene e tosa higiênica.',               'servico',  80.00, 60, 1),
(6, 'Antipulgas (unidade)', 'Farmácia',     'Pipeta antipulgas para cães/gatos.',      'produto',  65.00, NULL, 1);

-- ---------------------------------------------------------------------------
-- 11) Horários de funcionamento e bloqueios
-- ---------------------------------------------------------------------------
INSERT INTO `horarios_funcionamento` (`id`, `veterinario_id`, `dia_semana`, `hora_inicio`, `hora_fim`) VALUES
(1,  1, 1, '08:00:00', '18:00:00'),
(2,  1, 2, '08:00:00', '18:00:00'),
(3,  1, 3, '08:00:00', '18:00:00'),
(4,  1, 4, '08:00:00', '18:00:00'),
(5,  1, 5, '08:00:00', '18:00:00'),
(6,  2, 1, '10:00:00', '20:00:00'),
(7,  2, 2, '10:00:00', '20:00:00'),
(8,  2, 3, '10:00:00', '20:00:00'),
(9,  2, 4, '10:00:00', '20:00:00'),
(10, 2, 5, '10:00:00', '20:00:00');

INSERT INTO `bloqueios_agenda` (`id`, `veterinario_id`, `inicio_em`, `fim_em`, `motivo`, `created_by`) VALUES
(1, 1, '2026-12-31 12:00:00', '2026-12-31 14:00:00', 'Almoço / evento interno', 1);

-- ---------------------------------------------------------------------------
-- 12) Agendamentos (animal deve pertencer ao tutor - trigger valida)
-- ---------------------------------------------------------------------------
INSERT INTO `agendamentos`
(`id`,`tutor_id`,`animal_id`,`veterinario_id`,`servico_id`,`inicio_em`,`duracao_minutos`,`motivo`,`observacoes`,`status`,`confirmado_em`,`cancelado_em`,`concluido_em`,`recusado_em`,`created_by`,`updated_by`) VALUES
(1, 1, 1, 1, 1, '2026-12-26 10:00:00', 30, 'Check-up anual',            NULL, 'confirmado', '2026-12-25 09:00:00', NULL, NULL, NULL, 4, 1),
(2, 2, 2, 1, 1, '2026-12-26 14:00:00', 30, 'Apatia e falta de apetite', NULL, 'confirmado', '2026-12-25 09:10:00', NULL, NULL, NULL, 5, 1),
(3, 3, 3, 2, 2, '2026-12-26 16:00:00', 20, 'Vacina anual (V10)',        NULL, 'pendente',   NULL, NULL, NULL, NULL, 6, NULL),
(4, 4, 4, 2, 1, '2026-12-27 11:00:00', 30, 'Coceira persistente',       NULL, 'confirmado', '2026-12-25 10:00:00', NULL, NULL, NULL, 7, 1),
(5, 5, 5, 1, 3, '2026-12-27 15:00:00', 20, 'Retorno pós-cirúrgico',     NULL, 'pendente',   NULL, NULL, NULL, NULL, 8, NULL),
(6, 6, 6, 2, 1, '2026-12-25 09:00:00', 30, 'Avaliação geral',           NULL, 'concluido',  '2026-12-24 16:00:00', NULL, '2026-12-25 09:40:00', NULL, 9, 2),
(7, 1, 8, 1, 2, '2026-12-28 09:00:00', 20, 'Reforço de vacina',         NULL, 'pendente',   NULL, NULL, NULL, NULL, 4, NULL);

-- ---------------------------------------------------------------------------
-- 13) Atendimentos (alguns vinculados a agendamentos)
-- ---------------------------------------------------------------------------
INSERT INTO `atendimentos`
(`id`,`agendamento_id`,`animal_id`,`tutor_id`,`veterinario_id`,`tipo`,`inicio_em`,`fim_em`,`status`,`observacoes`,`created_by`,`updated_by`) VALUES
(1,  6,    6, 6, 2, 'agendado', '2026-12-25 09:00:00', '2026-12-25 09:40:00', 'concluido',  'Atendimento de rotina.',      2, 2),
(2,  NULL, 2, 2, 1, 'avulso',   '2026-12-20 11:00:00', '2026-12-20 11:35:00', 'concluido',  NULL,                          2, 2),
(3,  NULL, 3, 3, 2, 'avulso',   '2026-12-18 13:00:00', '2026-12-18 13:20:00', 'cancelado',  'Tutor desmarcou no local.',   3, 3),
(4,  NULL, 5, 5, 1, 'avulso',   '2026-12-15 14:00:00', '2026-12-15 14:45:00', 'concluido',  'Ferida em pata traseira.',    2, 2),
(5,  NULL, 1, 1, 1, 'avulso',   '2026-12-10 10:00:00', '2026-12-10 10:30:00', 'concluido',  'Check-up de rotina.',         2, 2);

-- ---------------------------------------------------------------------------
-- 14) Prontuários (devem bater com atendimento)
-- ---------------------------------------------------------------------------
INSERT INTO `prontuarios`
(`id`,`atendimento_id`,`animal_id`,`veterinario_id`,`data_atendimento`,`queixa`,`historico`,`diagnostico`,`tratamento`,`prescricao`,`observacoes`,`created_by`,`updated_by`) VALUES
(1, 5, 1, 1, '2026-12-10', 'Check-up de rotina.',        'Sem histórico prévio relevante.', 'Animal saudável.',          'Manutenção de cuidados.',      'Vermífugo em dose única.',                     'Retorno em 6 meses.', 2, 2),
(2, 2, 2, 1, '2026-12-20', 'Espirros frequentes.',       'Quadro recorrente no inverno.',   'Rinite alérgica leve.',     'Antialérgico por 5 dias.',     'Loratadina 1mg/kg 1x/dia.',                    NULL, 2, 2),
(3, 4, 5, 1, '2026-12-15', 'Ferida em pata traseira.',   'Trauma em passeio.',              'Laceração superficial.',    'Curativo e antisséptico.',     'Dipirona proibida (alergia). Usar meloxicam.','Retorno em 7 dias.', 2, 2);

-- ---------------------------------------------------------------------------
-- 15) Revisões de prontuário
-- ---------------------------------------------------------------------------
INSERT INTO `prontuario_revisoes` (`id`, `prontuario_id`, `editado_por_usuario_id`, `dados_anteriores_json`, `dados_novos_json`) VALUES
(1, 1, 2,
 '{"queixa":"Check-up de rotina.","diagnostico":"Animal saudável.","prescricao":"Vermífugo (avaliar dose)."}',
 '{"queixa":"Check-up de rotina.","diagnostico":"Animal saudável.","prescricao":"Vermífugo em dose única."}'
);

-- ---------------------------------------------------------------------------
-- 16) Itens do atendimento
-- ---------------------------------------------------------------------------
INSERT INTO `atendimento_itens` (`id`, `atendimento_id`, `servico_produto_id`, `descricao`, `quantidade`, `valor_unitario`, `subtotal`) VALUES
(1, 1, 1, 'Consulta veterinária', 1.00, 150.00, 150.00),
(2, 2, 1, 'Consulta veterinária', 1.00, 150.00, 150.00),
(3, 3, 2, 'Vacinação',            1.00,  95.00,  95.00),
(4, 4, 4, 'Curativo',             1.00,  75.00,  75.00),
(5, 5, 1, 'Consulta veterinária', 1.00, 150.00, 150.00),
(6, 5, 6, 'Antipulgas (unidade)', 1.00,  65.00,  65.00);

-- ---------------------------------------------------------------------------
-- 17) Pagamentos (inclui pago e pendente para testes)
-- ---------------------------------------------------------------------------
INSERT INTO `pagamentos`
(`id`,`atendimento_id`,`valor`,`forma`,`status`,`gateway`,`referencia_externa`,`qr_code_payload`,`qr_code_base64`,`payload_resposta_json`,`expira_em`,`pago_em`,`justificativa_cancelamento`,`created_by`,`updated_by`) VALUES
(1, 1, 150.00, 'pix',            'pago',     'manual', 'PIX-ATD1-001', NULL, NULL, NULL, NULL, '2026-12-25 09:45:00', NULL, 1, 1),
(2, 2, 150.00, 'cartao_credito', 'pago',     'manual', 'CC-ATD2-001',  NULL, NULL, NULL, NULL, '2026-12-20 11:40:00', NULL, 1, 1),
(3, 4,  75.00, 'dinheiro',       'pago',     'manual', 'DIN-ATD4-001', NULL, NULL, NULL, NULL, '2026-12-15 14:50:00', NULL, 1, 1),
(4, 5, 215.00, 'pix',            'pendente', 'manual', 'PIX-ATD5-001', '00020126580014BR.GOV.BCB.PIX0136chave-pix-vetcare@exemplo.com5204000053039865406215.005802BR5920VETCARE CLINICA LTDA6009SAO PAULO62070503***6304ABCD', NULL, JSON_OBJECT('tipo','pix','status','aguardando'), '2026-12-26 23:59:59', NULL, NULL, 1, 1);

-- ---------------------------------------------------------------------------
-- 18) Auditoria
-- ---------------------------------------------------------------------------
INSERT INTO `auditoria` (`id`,`usuario_id`,`acao`,`entidade`,`entidade_id`,`detalhes`,`antes_json`,`depois_json`,`ip`,`user_agent`,`origem`) VALUES
(1, 1, 'LOGIN',    'sistema',     NULL, 'Acesso realizado no sistema.', NULL, NULL, '127.0.0.1', 'Seed/Teste', 'sistema'),
(2, 2, 'LOGIN',    'sistema',     NULL, 'Acesso realizado no sistema.', NULL, NULL, '127.0.0.1', 'Seed/Teste', 'sistema'),
(3, 1, 'CRIAR',    'usuarios',    9,    'Cadastrou o tutor Lucas Martins.', NULL, JSON_OBJECT('nome','Lucas Martins','perfil','tutor'), '127.0.0.1', 'Seed/Teste', 'web'),
(4, 1, 'EDITAR',   'usuarios',    3,    'Atualizou dados do veterinário Dr. Carlos Henrique Lima.', JSON_OBJECT('especialidade','Clínica geral'), JSON_OBJECT('especialidade','Dermatologia animal'), '127.0.0.1', 'Seed/Teste', 'web'),
(5, 2, 'CRIAR',    'prontuarios', 1,    'Registrou prontuário do atendimento.', NULL, JSON_OBJECT('atendimento_id',5,'animal_id',1), '127.0.0.1', 'Seed/Teste', 'web'),
(6, 1, 'INATIVAR', 'usuarios',    NULL, 'Exemplo de inativação de perfil (registro de auditoria).', JSON_OBJECT('ativo',1), JSON_OBJECT('ativo',0), '127.0.0.1', 'Seed/Teste', 'web');

-- ---------------------------------------------------------------------------
-- 19) Configuração da clínica (linha única)
-- ---------------------------------------------------------------------------
INSERT INTO `configuracoes_clinica` (`id`, `nome_clinica`, `telefone`, `endereco`, `antecedencia_minima_min`, `duracao_padrao_min`, `updated_by`)
VALUES (1, 'VetCare', '(11) 3456-7890', 'Rua das Acácias, 120 - São Paulo/SP', 60, 30, 1)
ON DUPLICATE KEY UPDATE
  `nome_clinica` = VALUES(`nome_clinica`),
  `telefone` = VALUES(`telefone`),
  `endereco` = VALUES(`endereco`),
  `updated_by` = VALUES(`updated_by`);

-- ---------------------------------------------------------------------------
-- 20) Tabelas de autenticação (exemplos opcionais para testes)
-- ---------------------------------------------------------------------------
-- Sessão de exemplo (token_hash fictício; não usar em produção)
INSERT INTO `usuario_sessoes` (`id`, `usuario_id`, `token_hash`, `ip`, `user_agent`, `expira_em`, `revogado_em`)
VALUES (1, 1, SHA2('token-admin-exemplo', 256), '127.0.0.1', 'Seed/Teste', DATE_ADD(NOW(), INTERVAL 1 DAY), NULL);

-- Reset de senha de exemplo (não utilizado)
INSERT INTO `password_resets` (`id`, `usuario_id`, `token_hash`, `expira_em`, `usado_em`)
VALUES (1, 4, SHA2('reset-mariana-exemplo', 256), DATE_ADD(NOW(), INTERVAL 30 MINUTE), NULL);

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- FIM - Seed VetCare v2
-- ============================================================================
