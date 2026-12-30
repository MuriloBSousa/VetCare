-- ============================================================================
-- VetCare - Schema v2 (RBAC + Domínio Clínico + Financeiro)
-- SGBD: MySQL 8.0+ (InnoDB, utf8mb4)
-- Prioridades v2 aplicadas:
-- 1) CHECKs e regras de consistência
-- 2) Índices para FKs/consultas/relatórios
-- 3) RBAC seed + tabelas de sessão/reset de senha
-- 4) Melhorias de auditoria e pagamentos
-- 5) Padronização (soft delete, timestamps de fluxo, config única)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `vetcare`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `vetcare`;

SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================================
-- 1) NÚCLEO RBAC (ACESSO)
-- ============================================================================

CREATE TABLE `usuarios` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(120) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `senha_hash` VARCHAR(255) NOT NULL,
  `telefone` VARCHAR(20) NULL,
  `cpf` VARCHAR(14) NULL COMMENT 'Armazenar preferencialmente só dígitos (11) ou formato padronizado',
  `ativo` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1=ativo, 0=inativo',
  `email_verificado_em` DATETIME NULL,
  `ultimo_login_em` DATETIME NULL,
  `deleted_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_usuarios_email` (`email`),
  UNIQUE KEY `uk_usuarios_cpf` (`cpf`),
  KEY `idx_usuarios_ativo` (`ativo`),
  KEY `idx_usuarios_deleted_at` (`deleted_at`),
  CONSTRAINT `chk_usuarios_ativo` CHECK (`ativo` IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `papeis` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(50) NOT NULL,
  `slug` VARCHAR(50) NOT NULL,
  `descricao` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_papeis_nome` (`nome`),
  UNIQUE KEY `uk_papeis_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `permissoes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `chave` VARCHAR(100) NOT NULL COMMENT 'ex.: usuarios.editar',
  `modulo` VARCHAR(50) NOT NULL COMMENT 'ex.: usuarios, agendamentos',
  `descricao` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_permissoes_chave` (`chave`),
  KEY `idx_permissoes_modulo` (`modulo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `papel_permissao` (
  `papel_id` BIGINT UNSIGNED NOT NULL,
  `permissao_id` BIGINT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`papel_id`, `permissao_id`),
  KEY `idx_papel_permissao_permissao` (`permissao_id`),
  CONSTRAINT `fk_papel_permissao_papel`
    FOREIGN KEY (`papel_id`) REFERENCES `papeis` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_papel_permissao_permissao`
    FOREIGN KEY (`permissao_id`) REFERENCES `permissoes` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `usuario_papel` (
  `usuario_id` BIGINT UNSIGNED NOT NULL,
  `papel_id` BIGINT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`usuario_id`, `papel_id`),
  KEY `idx_usuario_papel_papel` (`papel_id`),
  CONSTRAINT `fk_usuario_papel_usuario`
    FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_usuario_papel_papel`
    FOREIGN KEY (`papel_id`) REFERENCES `papeis` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sessões/tokens de autenticação (recomendado para API PHP)
CREATE TABLE `usuario_sessoes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` BIGINT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL COMMENT 'SHA-256 do token (não armazenar token puro)',
  `ip` VARCHAR(45) NULL,
  `user_agent` VARCHAR(255) NULL,
  `expira_em` DATETIME NOT NULL,
  `revogado_em` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_usuario_sessoes_token_hash` (`token_hash`),
  KEY `idx_usuario_sessoes_usuario` (`usuario_id`, `expira_em`),
  CONSTRAINT `fk_usuario_sessoes_usuario`
    FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `password_resets` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` BIGINT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `expira_em` DATETIME NOT NULL,
  `usado_em` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_password_resets_token_hash` (`token_hash`),
  KEY `idx_password_resets_usuario` (`usuario_id`, `expira_em`),
  CONSTRAINT `fk_password_resets_usuario`
    FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2) PERFIS DE DOMÍNIO (LIGADOS AO USUÁRIO)
-- ============================================================================

CREATE TABLE `tutores` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` BIGINT UNSIGNED NULL COMMENT 'NULL se tutor sem login',
  `nome` VARCHAR(120) NOT NULL,
  `cpf` VARCHAR(14) NULL,
  `telefone` VARCHAR(20) NULL,
  `email` VARCHAR(150) NULL,
  `endereco` VARCHAR(255) NULL,
  `cidade` VARCHAR(100) NULL,
  `observacoes` TEXT NULL,
  `deleted_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tutores_usuario_id` (`usuario_id`),
  UNIQUE KEY `uk_tutores_cpf` (`cpf`),
  KEY `idx_tutores_nome` (`nome`),
  KEY `idx_tutores_email` (`email`),
  CONSTRAINT `fk_tutores_usuario`
    FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `veterinarios` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` BIGINT UNSIGNED NULL COMMENT 'Vincula login do veterinário',
  `nome` VARCHAR(120) NOT NULL,
  `crmv` VARCHAR(30) NOT NULL,
  `especialidade` VARCHAR(100) NULL,
  `telefone` VARCHAR(20) NULL,
  `email` VARCHAR(150) NULL,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `deleted_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_veterinarios_usuario_id` (`usuario_id`),
  UNIQUE KEY `uk_veterinarios_crmv` (`crmv`),
  KEY `idx_veterinarios_ativo` (`ativo`),
  CONSTRAINT `fk_veterinarios_usuario`
    FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_veterinarios_ativo` CHECK (`ativo` IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3) CADASTROS CLÍNICOS / BASE
-- ============================================================================

CREATE TABLE `especies` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(80) NOT NULL,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_especies_nome` (`nome`),
  CONSTRAINT `chk_especies_ativo` CHECK (`ativo` IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `racas` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `especie_id` BIGINT UNSIGNED NOT NULL,
  `nome` VARCHAR(80) NOT NULL,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_racas_especie_nome` (`especie_id`, `nome`),
  KEY `idx_racas_especie` (`especie_id`),
  CONSTRAINT `fk_racas_especie`
    FOREIGN KEY (`especie_id`) REFERENCES `especies` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_racas_ativo` CHECK (`ativo` IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `animais` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `tutor_id` BIGINT UNSIGNED NOT NULL,
  `especie_id` BIGINT UNSIGNED NOT NULL,
  `raca_id` BIGINT UNSIGNED NULL,
  `nome` VARCHAR(100) NOT NULL,
  `sexo` ENUM('macho', 'femea', 'nao_informado') NOT NULL DEFAULT 'nao_informado',
  `nascimento` DATE NULL,
  `peso_kg` DECIMAL(6,2) NULL,
  `cor` VARCHAR(50) NULL,
  `alergias` TEXT NULL,
  `observacoes` TEXT NULL,
  `deleted_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_animais_tutor` (`tutor_id`),
  KEY `idx_animais_especie` (`especie_id`),
  KEY `idx_animais_raca` (`raca_id`),
  KEY `idx_animais_nome` (`nome`),
  CONSTRAINT `fk_animais_tutor`
    FOREIGN KEY (`tutor_id`) REFERENCES `tutores` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_animais_especie`
    FOREIGN KEY (`especie_id`) REFERENCES `especies` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_animais_raca`
    FOREIGN KEY (`raca_id`) REFERENCES `racas` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_animais_peso` CHECK (`peso_kg` IS NULL OR `peso_kg` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `servicos_produtos` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nome` VARCHAR(120) NOT NULL,
  `categoria` VARCHAR(80) NULL,
  `descricao` TEXT NULL,
  `tipo` ENUM('servico', 'produto') NOT NULL,
  `preco` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `duracao_minutos` INT UNSIGNED NULL COMMENT 'Obrigatório para serviço',
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `deleted_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_servicos_produtos_tipo_ativo` (`tipo`, `ativo`),
  KEY `idx_servicos_produtos_nome` (`nome`),
  CONSTRAINT `chk_servicos_produtos_preco` CHECK (`preco` >= 0),
  CONSTRAINT `chk_servicos_produtos_ativo` CHECK (`ativo` IN (0,1)),
  CONSTRAINT `chk_servicos_produtos_duracao`
    CHECK (
      (`tipo` = 'servico' AND `duracao_minutos` IS NOT NULL AND `duracao_minutos` > 0)
      OR (`tipo` = 'produto' AND (`duracao_minutos` IS NULL OR `duracao_minutos` = 0))
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- ============================================================================
-- 4) ROTINA CLÍNICA (AGENDA / ATENDIMENTO / PRONTUÁRIO)
-- ============================================================================

CREATE TABLE `agendamentos` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `tutor_id` BIGINT UNSIGNED NOT NULL,
  `animal_id` BIGINT UNSIGNED NOT NULL,
  `veterinario_id` BIGINT UNSIGNED NOT NULL,
  `servico_id` BIGINT UNSIGNED NOT NULL,
  `inicio_em` DATETIME NOT NULL,
  `duracao_minutos` INT UNSIGNED NOT NULL,
  `motivo` TEXT NULL,
  `observacoes` TEXT NULL,
  `status` ENUM('pendente', 'confirmado', 'recusado', 'cancelado', 'concluido') NOT NULL DEFAULT 'pendente',
  `confirmado_em` DATETIME NULL,
  `cancelado_em` DATETIME NULL,
  `concluido_em` DATETIME NULL,
  `recusado_em` DATETIME NULL,
  `created_by` BIGINT UNSIGNED NULL,
  `updated_by` BIGINT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_agendamentos_vet_inicio` (`veterinario_id`, `inicio_em`),
  KEY `idx_agendamentos_animal_inicio` (`animal_id`, `inicio_em`),
  KEY `idx_agendamentos_tutor_inicio` (`tutor_id`, `inicio_em`),
  KEY `idx_agendamentos_status_inicio` (`status`, `inicio_em`),
  KEY `idx_agendamentos_created_by` (`created_by`),
  KEY `idx_agendamentos_servico` (`servico_id`),
  CONSTRAINT `fk_agendamentos_tutor`
    FOREIGN KEY (`tutor_id`) REFERENCES `tutores` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_agendamentos_animal`
    FOREIGN KEY (`animal_id`) REFERENCES `animais` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_agendamentos_veterinario`
    FOREIGN KEY (`veterinario_id`) REFERENCES `veterinarios` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_agendamentos_servico`
    FOREIGN KEY (`servico_id`) REFERENCES `servicos_produtos` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_agendamentos_created_by`
    FOREIGN KEY (`created_by`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_agendamentos_updated_by`
    FOREIGN KEY (`updated_by`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_agendamentos_duracao` CHECK (`duracao_minutos` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `atendimentos` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `agendamento_id` BIGINT UNSIGNED NULL COMMENT 'NULL se avulso',
  `animal_id` BIGINT UNSIGNED NOT NULL,
  `tutor_id` BIGINT UNSIGNED NOT NULL,
  `veterinario_id` BIGINT UNSIGNED NOT NULL,
  `tipo` ENUM('agendado', 'avulso') NOT NULL,
  `inicio_em` DATETIME NOT NULL,
  `fim_em` DATETIME NULL,
  `status` ENUM('em_andamento', 'concluido', 'cancelado') NOT NULL DEFAULT 'em_andamento',
  `observacoes` TEXT NULL,
  `created_by` BIGINT UNSIGNED NULL,
  `updated_by` BIGINT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_atendimentos_agendamento_id` (`agendamento_id`),
  KEY `idx_atendimentos_animal_inicio` (`animal_id`, `inicio_em`),
  KEY `idx_atendimentos_tutor_inicio` (`tutor_id`, `inicio_em`),
  KEY `idx_atendimentos_vet_inicio` (`veterinario_id`, `inicio_em`),
  KEY `idx_atendimentos_status` (`status`),
  CONSTRAINT `fk_atendimentos_agendamento`
    FOREIGN KEY (`agendamento_id`) REFERENCES `agendamentos` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_atendimentos_animal`
    FOREIGN KEY (`animal_id`) REFERENCES `animais` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_atendimentos_tutor`
    FOREIGN KEY (`tutor_id`) REFERENCES `tutores` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_atendimentos_veterinario`
    FOREIGN KEY (`veterinario_id`) REFERENCES `veterinarios` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_atendimentos_created_by`
    FOREIGN KEY (`created_by`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_atendimentos_updated_by`
    FOREIGN KEY (`updated_by`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_atendimentos_fim` CHECK (`fim_em` IS NULL OR `fim_em` >= `inicio_em`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `prontuarios` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `atendimento_id` BIGINT UNSIGNED NOT NULL,
  `animal_id` BIGINT UNSIGNED NOT NULL,
  `veterinario_id` BIGINT UNSIGNED NOT NULL,
  `data_atendimento` DATE NOT NULL,
  `queixa` TEXT NULL,
  `historico` TEXT NULL,
  `diagnostico` TEXT NULL,
  `tratamento` TEXT NULL,
  `prescricao` TEXT NULL,
  `observacoes` TEXT NULL,
  `created_by` BIGINT UNSIGNED NULL,
  `updated_by` BIGINT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_prontuarios_atendimento_id` (`atendimento_id`),
  KEY `idx_prontuarios_animal_data` (`animal_id`, `data_atendimento`),
  KEY `idx_prontuarios_veterinario` (`veterinario_id`),
  CONSTRAINT `fk_prontuarios_atendimento`
    FOREIGN KEY (`atendimento_id`) REFERENCES `atendimentos` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_prontuarios_animal`
    FOREIGN KEY (`animal_id`) REFERENCES `animais` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_prontuarios_veterinario`
    FOREIGN KEY (`veterinario_id`) REFERENCES `veterinarios` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_prontuarios_created_by`
    FOREIGN KEY (`created_by`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_prontuarios_updated_by`
    FOREIGN KEY (`updated_by`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `prontuario_revisoes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `prontuario_id` BIGINT UNSIGNED NOT NULL,
  `editado_por_usuario_id` BIGINT UNSIGNED NULL,
  `dados_anteriores_json` JSON NOT NULL,
  `dados_novos_json` JSON NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_prontuario_revisoes_prontuario` (`prontuario_id`, `created_at`),
  KEY `idx_prontuario_revisoes_usuario` (`editado_por_usuario_id`),
  CONSTRAINT `fk_prontuario_revisoes_prontuario`
    FOREIGN KEY (`prontuario_id`) REFERENCES `prontuarios` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_prontuario_revisoes_usuario`
    FOREIGN KEY (`editado_por_usuario_id`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- ============================================================================
-- 5) FINANCEIRO
-- ============================================================================

CREATE TABLE `atendimento_itens` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `atendimento_id` BIGINT UNSIGNED NOT NULL,
  `servico_produto_id` BIGINT UNSIGNED NULL COMMENT 'NULL se item manual',
  `descricao` VARCHAR(150) NOT NULL,
  `quantidade` DECIMAL(10,2) NOT NULL DEFAULT 1.00,
  `valor_unitario` DECIMAL(10,2) NOT NULL,
  `subtotal` DECIMAL(10,2) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_atendimento_itens_atendimento` (`atendimento_id`),
  KEY `idx_atendimento_itens_servico_produto` (`servico_produto_id`),
  CONSTRAINT `fk_atendimento_itens_atendimento`
    FOREIGN KEY (`atendimento_id`) REFERENCES `atendimentos` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_atendimento_itens_servico_produto`
    FOREIGN KEY (`servico_produto_id`) REFERENCES `servicos_produtos` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_atendimento_itens_qtd` CHECK (`quantidade` > 0),
  CONSTRAINT `chk_atendimento_itens_valor` CHECK (`valor_unitario` >= 0),
  CONSTRAINT `chk_atendimento_itens_subtotal` CHECK (`subtotal` >= 0 AND `subtotal` = (`quantidade` * `valor_unitario`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pagamentos` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `atendimento_id` BIGINT UNSIGNED NOT NULL,
  `valor` DECIMAL(10,2) NOT NULL,
  `forma` ENUM('pix', 'cartao_credito', 'cartao_debito', 'dinheiro', 'outro') NOT NULL,
  `status` ENUM('pendente', 'pago', 'cancelado', 'falhou', 'estornado') NOT NULL DEFAULT 'pendente',
  `gateway` VARCHAR(50) NULL COMMENT 'ex.: mercadopago, asaas, stripe, manual',
  `referencia_externa` VARCHAR(120) NULL COMMENT 'id/txid no gateway',
  `qr_code_payload` TEXT NULL COMMENT 'copia-e-cola PIX',
  `qr_code_base64` LONGTEXT NULL COMMENT 'imagem/base64 opcional',
  `payload_resposta_json` JSON NULL COMMENT 'resposta do gateway (resumo)',
  `expira_em` DATETIME NULL COMMENT 'expiração do PIX/cobrança',
  `pago_em` DATETIME NULL,
  `justificativa_cancelamento` TEXT NULL,
  `created_by` BIGINT UNSIGNED NULL,
  `updated_by` BIGINT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pagamentos_atendimento_status` (`atendimento_id`, `status`),
  KEY `idx_pagamentos_status_pago_em` (`status`, `pago_em`),
  KEY `idx_pagamentos_referencia_externa` (`referencia_externa`),
  KEY `idx_pagamentos_created_by` (`created_by`),
  CONSTRAINT `fk_pagamentos_atendimento`
    FOREIGN KEY (`atendimento_id`) REFERENCES `atendimentos` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_pagamentos_created_by`
    FOREIGN KEY (`created_by`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_pagamentos_updated_by`
    FOREIGN KEY (`updated_by`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_pagamentos_valor` CHECK (`valor` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6) AGENDA / CONFIGURAÇÃO / AUDITORIA
-- ============================================================================

CREATE TABLE `horarios_funcionamento` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `veterinario_id` BIGINT UNSIGNED NOT NULL,
  `dia_semana` TINYINT UNSIGNED NOT NULL COMMENT '0=domingo ... 6=sábado',
  `hora_inicio` TIME NOT NULL,
  `hora_fim` TIME NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_horarios_vet_dia` (`veterinario_id`, `dia_semana`),
  CONSTRAINT `fk_horarios_funcionamento_vet`
    FOREIGN KEY (`veterinario_id`) REFERENCES `veterinarios` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `chk_horarios_dia_semana` CHECK (`dia_semana` BETWEEN 0 AND 6),
  CONSTRAINT `chk_horarios_intervalo` CHECK (`hora_fim` > `hora_inicio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `bloqueios_agenda` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `veterinario_id` BIGINT UNSIGNED NOT NULL,
  `inicio_em` DATETIME NOT NULL,
  `fim_em` DATETIME NOT NULL,
  `motivo` VARCHAR(255) NULL,
  `created_by` BIGINT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_bloqueios_vet_periodo` (`veterinario_id`, `inicio_em`, `fim_em`),
  KEY `idx_bloqueios_created_by` (`created_by`),
  CONSTRAINT `fk_bloqueios_agenda_vet`
    FOREIGN KEY (`veterinario_id`) REFERENCES `veterinarios` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_bloqueios_created_by`
    FOREIGN KEY (`created_by`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_bloqueios_periodo` CHECK (`fim_em` > `inicio_em`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `auditoria` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` BIGINT UNSIGNED NULL COMMENT 'NULL = ação do sistema',
  `acao` VARCHAR(50) NOT NULL COMMENT 'ex.: LOGIN, CRIAR, EDITAR, INATIVAR',
  `entidade` VARCHAR(50) NOT NULL COMMENT 'ex.: usuarios, agendamentos',
  `entidade_id` BIGINT UNSIGNED NULL,
  `detalhes` TEXT NULL,
  `antes_json` JSON NULL,
  `depois_json` JSON NULL,
  `ip` VARCHAR(45) NULL,
  `user_agent` VARCHAR(255) NULL,
  `origem` VARCHAR(20) NOT NULL DEFAULT 'web' COMMENT 'web/api/sistema',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_auditoria_entidade` (`entidade`, `entidade_id`),
  KEY `idx_auditoria_usuario_created` (`usuario_id`, `created_at`),
  KEY `idx_auditoria_created_at` (`created_at`),
  CONSTRAINT `fk_auditoria_usuario`
    FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `configuracoes_clinica` (
  `id` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `nome_clinica` VARCHAR(120) NOT NULL,
  `telefone` VARCHAR(20) NULL,
  `endereco` VARCHAR(255) NULL,
  `antecedencia_minima_min` INT UNSIGNED NOT NULL DEFAULT 60,
  `duracao_padrao_min` INT UNSIGNED NOT NULL DEFAULT 30,
  `updated_by` BIGINT UNSIGNED NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_configuracoes_updated_by`
    FOREIGN KEY (`updated_by`) REFERENCES `usuarios` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_configuracoes_singleton` CHECK (`id` = 1),
  CONSTRAINT `chk_configuracoes_antecedencia` CHECK (`antecedencia_minima_min` >= 0),
  CONSTRAINT `chk_configuracoes_duracao` CHECK (`duracao_padrao_min` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7) TRIGGERS DE CONSISTÊNCIA (recomendado)
-- Observação: alguns ambientes hospedados restringem triggers.
-- Se não puder usar triggers, aplicar as mesmas regras no backend PHP.
-- ============================================================================

DELIMITER $$

CREATE TRIGGER `trg_animais_bi_raca_especie`
BEFORE INSERT ON `animais`
FOR EACH ROW
BEGIN
  DECLARE v_especie_id BIGINT UNSIGNED;
  IF NEW.raca_id IS NOT NULL THEN
    SELECT especie_id INTO v_especie_id FROM racas WHERE id = NEW.raca_id;
    IF v_especie_id IS NULL THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Raça inválida.';
    END IF;
    IF v_especie_id <> NEW.especie_id THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A raça não pertence à espécie informada.';
    END IF;
  END IF;
END$$

CREATE TRIGGER `trg_animais_bu_raca_especie`
BEFORE UPDATE ON `animais`
FOR EACH ROW
BEGIN
  DECLARE v_especie_id BIGINT UNSIGNED;
  IF NEW.raca_id IS NOT NULL THEN
    SELECT especie_id INTO v_especie_id FROM racas WHERE id = NEW.raca_id;
    IF v_especie_id IS NULL THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Raça inválida.';
    END IF;
    IF v_especie_id <> NEW.especie_id THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A raça não pertence à espécie informada.';
    END IF;
  END IF;
END$$

CREATE TRIGGER `trg_agendamentos_bi_consistencia`
BEFORE INSERT ON `agendamentos`
FOR EACH ROW
BEGIN
  DECLARE v_tutor_id BIGINT UNSIGNED;
  SELECT tutor_id INTO v_tutor_id FROM animais WHERE id = NEW.animal_id;
  IF v_tutor_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Animal inválido.';
  END IF;
  IF v_tutor_id <> NEW.tutor_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'O animal não pertence ao tutor informado.';
  END IF;
END$$

CREATE TRIGGER `trg_agendamentos_bu_consistencia`
BEFORE UPDATE ON `agendamentos`
FOR EACH ROW
BEGIN
  DECLARE v_tutor_id BIGINT UNSIGNED;
  SELECT tutor_id INTO v_tutor_id FROM animais WHERE id = NEW.animal_id;
  IF v_tutor_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Animal inválido.';
  END IF;
  IF v_tutor_id <> NEW.tutor_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'O animal não pertence ao tutor informado.';
  END IF;
END$$

CREATE TRIGGER `trg_atendimentos_bi_consistencia`
BEFORE INSERT ON `atendimentos`
FOR EACH ROW
BEGIN
  DECLARE v_tutor_id BIGINT UNSIGNED;
  DECLARE v_ag_animal BIGINT UNSIGNED;
  DECLARE v_ag_tutor BIGINT UNSIGNED;
  DECLARE v_ag_vet BIGINT UNSIGNED;

  SELECT tutor_id INTO v_tutor_id FROM animais WHERE id = NEW.animal_id;
  IF v_tutor_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Animal inválido.';
  END IF;
  IF v_tutor_id <> NEW.tutor_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'O animal não pertence ao tutor informado.';
  END IF;

  IF NEW.agendamento_id IS NOT NULL THEN
    SELECT animal_id, tutor_id, veterinario_id INTO v_ag_animal, v_ag_tutor, v_ag_vet
    FROM agendamentos WHERE id = NEW.agendamento_id;
    IF v_ag_animal IS NULL THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Agendamento inválido.';
    END IF;
    IF v_ag_animal <> NEW.animal_id OR v_ag_tutor <> NEW.tutor_id OR v_ag_vet <> NEW.veterinario_id THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Atendimento divergente do agendamento.';
    END IF;
  END IF;
END$$

CREATE TRIGGER `trg_atendimentos_bu_consistencia`
BEFORE UPDATE ON `atendimentos`
FOR EACH ROW
BEGIN
  DECLARE v_tutor_id BIGINT UNSIGNED;
  DECLARE v_ag_animal BIGINT UNSIGNED;
  DECLARE v_ag_tutor BIGINT UNSIGNED;
  DECLARE v_ag_vet BIGINT UNSIGNED;

  SELECT tutor_id INTO v_tutor_id FROM animais WHERE id = NEW.animal_id;
  IF v_tutor_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Animal inválido.';
  END IF;
  IF v_tutor_id <> NEW.tutor_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'O animal não pertence ao tutor informado.';
  END IF;

  IF NEW.agendamento_id IS NOT NULL THEN
    SELECT animal_id, tutor_id, veterinario_id INTO v_ag_animal, v_ag_tutor, v_ag_vet
    FROM agendamentos WHERE id = NEW.agendamento_id;
    IF v_ag_animal IS NULL THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Agendamento inválido.';
    END IF;
    IF v_ag_animal <> NEW.animal_id OR v_ag_tutor <> NEW.tutor_id OR v_ag_vet <> NEW.veterinario_id THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Atendimento divergente do agendamento.';
    END IF;
  END IF;
END$$

CREATE TRIGGER `trg_prontuarios_bi_consistencia`
BEFORE INSERT ON `prontuarios`
FOR EACH ROW
BEGIN
  DECLARE v_animal_id BIGINT UNSIGNED;
  DECLARE v_vet_id BIGINT UNSIGNED;
  SELECT animal_id, veterinario_id INTO v_animal_id, v_vet_id FROM atendimentos WHERE id = NEW.atendimento_id;
  IF v_animal_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Atendimento inválido.';
  END IF;
  IF v_animal_id <> NEW.animal_id OR v_vet_id <> NEW.veterinario_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Prontuário divergente do atendimento.';
  END IF;
END$$

CREATE TRIGGER `trg_prontuarios_bu_consistencia`
BEFORE UPDATE ON `prontuarios`
FOR EACH ROW
BEGIN
  DECLARE v_animal_id BIGINT UNSIGNED;
  DECLARE v_vet_id BIGINT UNSIGNED;
  SELECT animal_id, veterinario_id INTO v_animal_id, v_vet_id FROM atendimentos WHERE id = NEW.atendimento_id;
  IF v_animal_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Atendimento inválido.';
  END IF;
  IF v_animal_id <> NEW.animal_id OR v_vet_id <> NEW.veterinario_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Prontuário divergente do atendimento.';
  END IF;
END$$

DELIMITER ;

-- ============================================================================
-- 8) SEED INICIAL (RBAC + CONFIGURAÇÃO)
-- Pode ser executado após criar as tabelas.
-- ============================================================================

INSERT INTO `papeis` (`nome`, `slug`, `descricao`) VALUES
  ('Administrador', 'admin', 'Acesso administrativo completo'),
  ('Veterinário', 'veterinario', 'Acesso clínico e operacional'),
  ('Tutor', 'tutor', 'Acesso do tutor aos próprios animais e agendamentos')
ON DUPLICATE KEY UPDATE `nome` = VALUES(`nome`), `descricao` = VALUES(`descricao`);

INSERT INTO `permissoes` (`chave`, `modulo`, `descricao`) VALUES
  ('usuarios.ver', 'usuarios', 'Visualizar usuários'),
  ('usuarios.criar', 'usuarios', 'Criar usuários'),
  ('usuarios.editar', 'usuarios', 'Editar usuários'),
  ('usuarios.inativar', 'usuarios', 'Ativar/inativar usuários'),
  ('auditoria.ver', 'auditoria', 'Visualizar auditoria'),
  ('relatorios.financeiro.ver', 'relatorios', 'Visualizar relatório financeiro'),
  ('relatorios.agendamentos.ver', 'relatorios', 'Visualizar relatório de agendamentos'),
  ('tutores.ver', 'tutores', 'Visualizar tutores'),
  ('tutores.criar', 'tutores', 'Criar tutores'),
  ('tutores.editar', 'tutores', 'Editar tutores'),
  ('animais.ver', 'animais', 'Visualizar animais'),
  ('animais.ver_proprios', 'animais', 'Visualizar próprios animais (tutor)'),
  ('animais.criar', 'animais', 'Criar animais'),
  ('animais.editar', 'animais', 'Editar animais'),
  ('agendamentos.ver', 'agendamentos', 'Visualizar agendamentos'),
  ('agendamentos.ver_proprios', 'agendamentos', 'Visualizar próprios agendamentos (tutor)'),
  ('agendamentos.criar', 'agendamentos', 'Criar agendamento'),
  ('agendamentos.confirmar', 'agendamentos', 'Confirmar agendamento'),
  ('agendamentos.cancelar', 'agendamentos', 'Cancelar agendamento'),
  ('atendimentos.ver', 'atendimentos', 'Visualizar atendimentos'),
  ('atendimentos.criar', 'atendimentos', 'Criar/iniciar atendimento'),
  ('atendimentos.editar', 'atendimentos', 'Editar atendimento'),
  ('prontuarios.ver', 'prontuarios', 'Visualizar prontuários'),
  ('prontuarios.criar', 'prontuarios', 'Criar prontuário'),
  ('prontuarios.editar', 'prontuarios', 'Editar prontuário'),
  ('catalogo.ver', 'catalogo', 'Visualizar serviços/produtos'),
  ('catalogo.editar', 'catalogo', 'Criar/editar serviços/produtos'),
  ('financeiro.ver', 'financeiro', 'Visualizar financeiro'),
  ('pagamentos.registrar', 'financeiro', 'Registrar pagamentos'),
  ('configuracoes.editar', 'configuracoes', 'Editar configurações')
ON DUPLICATE KEY UPDATE `descricao` = VALUES(`descricao`), `modulo` = VALUES(`modulo`);

-- ADMIN: todas as permissões
INSERT IGNORE INTO `papel_permissao` (`papel_id`, `permissao_id`)
SELECT p.id, perm.id
FROM papeis p
JOIN permissoes perm
WHERE p.slug = 'admin';

-- VETERINARIO: acesso clínico/operacional completo (sem gestão de usuários)
INSERT IGNORE INTO `papel_permissao` (`papel_id`, `permissao_id`)
SELECT p.id, perm.id
FROM papeis p
JOIN permissoes perm ON perm.chave IN (
  'tutores.ver','tutores.criar','tutores.editar',
  'animais.ver','animais.criar','animais.editar',
  'agendamentos.ver','agendamentos.criar','agendamentos.confirmar','agendamentos.cancelar',
  'atendimentos.ver','atendimentos.criar','atendimentos.editar',
  'prontuarios.ver','prontuarios.criar','prontuarios.editar',
  'catalogo.ver','catalogo.editar',
  'financeiro.ver','pagamentos.registrar',
  'relatorios.financeiro.ver','relatorios.agendamentos.ver',
  'configuracoes.editar'
)
WHERE p.slug = 'veterinario';

-- TUTOR: acesso próprio (filtro por tutor vinculado no backend PHP)
INSERT IGNORE INTO `papel_permissao` (`papel_id`, `permissao_id`)
SELECT p.id, perm.id
FROM papeis p
JOIN permissoes perm ON perm.chave IN (
  'animais.ver_proprios',
  'agendamentos.ver_proprios',
  'agendamentos.criar',
  'agendamentos.cancelar',
  'catalogo.ver'
)
WHERE p.slug = 'tutor';

-- Configuração padrão da clínica (linha única)
INSERT INTO `configuracoes_clinica` (`id`, `nome_clinica`, `telefone`, `endereco`, `antecedencia_minima_min`, `duracao_padrao_min`)
VALUES (1, 'VetCare', '(11) 3456-7890', 'Rua das Acácias, 120 - São Paulo/SP', 60, 30)
ON DUPLICATE KEY UPDATE
  `nome_clinica` = VALUES(`nome_clinica`),
  `telefone` = VALUES(`telefone`),
  `endereco` = VALUES(`endereco`);

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- FIM - VetCare Schema v2
-- ============================================================================

-- Sessao 4 (seguranca): controle de tentativas de login e reset de senha
CREATE TABLE IF NOT EXISTS login_tentativas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  ip VARCHAR(64) NULL,
  sucesso TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_login_tentativas_email_created (email, created_at),
  INDEX idx_login_tentativas_ip_created (ip, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS password_resets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_password_resets_usuario (usuario_id),
  INDEX idx_password_resets_token (token_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;