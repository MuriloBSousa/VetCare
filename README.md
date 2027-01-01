# VetCare

Sistema web para gestão de clínica veterinária.

O projeto possui:
- **Front-end:** React + TypeScript + Vite
- **Back-end:** PHP (API REST) + MySQL
- **Autenticação:** sessão por token (Bearer) + RBAC (perfis/permissões)

---

## Versões publicadas (GitHub)
- `v2.0.0` - base da migração para API/RBAC e módulos principais
- `v2.1.0` / `v2.1.1` - correções e ajustes de integração
- `v2.2.0` / `v2.2.1` - Sessão 3 (paginação/filtros/auditoria/UX)
- `v2.3.0` / `v2.3.1` - Sessão 4 (segurança/autenticação) + hotfix dashboard
- `v2.4.0` - landing page + cadastro público (Tutor) + login com Google (OAuth)

---

## Novidades desta atualização (v2.5.0)
### Cadastro e acesso
- Cadastro público com seleção de perfil: **Tutor** ou **Veterinário** (Administrador só pode ser criado por outro administrador).
- Validação de senha forte: mínimo 6 caracteres, 1 letra maiúscula, 1 número e 1 caractere especial (front + backend).
- Login/cadastro com Google considerando o perfil selecionado no primeiro acesso.
- Correção do erro de cadastro (tutores) e preservação dos dados do formulário em caso de erro.

### Tutor (Meus animais)
- Tutor pode cadastrar e editar os próprios animais.
- Campo "Tutor responsável" removido para o tutor (vínculo automático com o próprio perfil).
- Campos do animal: Nome*, Espécie*, Raça, Sexo*, Data de nascimento, Peso, Cor, Alergias conhecidas, Observações.

### Agendamentos
- Veterinário/admin cadastra **disponibilidade** (data/hora início/fim) por veterinário.
- Tutor visualiza disponibilidades e solicita agendamento dentro das janelas disponíveis.
- Fluxo de remarcação: veterinário clica **Pedir para remarcar** → status **A remarcar** (amarelo) → tutor escolhe novo horário → volta para **Pendente**.
- Validação no backend para impedir agendamento fora da disponibilidade (quando há disponibilidade cadastrada).

### Banco/local (XAMPP)
- Migração aplicada: `agendamentos.status` inclui `a_remarcar` e nova tabela `veterinario_disponibilidades`.

---

## Estrutura do repositório
- `src/`, `public/`, `package.json` - Front-end React (Vite)
- `backend/` - API PHP (controllers, models, routes, config, middleware)
- `sql/` - Scripts SQL (schema, seed, migrações)
- `PROXIMOS_PASSOS.txt` - checklist/roadmap

---

## Como rodar localmente

### 1) Banco de dados (MySQL)
Crie o banco `vetcare` e importe:
1. `sql/vetcare_schema_v2.sql`
2. `sql/vetcare_seed_v2.sql`

### 2) Backend (PHP)
Opção A (PHP embutido):
```bash
cd backend
php -S localhost:8000 -t public
```

Opção B (XAMPP/Apache): usar `http://localhost/VetCare/backend/public/api`

Configuração (opcional): copie `backend/.env.example` para `backend/.env`.
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`
- `CORS_ALLOWED_ORIGINS`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `FRONTEND_URL`

### 3) Front-end (React/Vite)
```bash
npm install
npm run dev
```
Crie um `.env` na raiz do front se necessário:
```env
VITE_API_URL=http://localhost/VetCare/backend/public/api
```

---

## Credenciais de teste (seed v2)
Senha padrão: `123456`
- **Administrador:** `admin@vetcare.com`
- **Veterinários:** `ana.souza@vetcare.com`, `carlos.lima@vetcare.com`
- **Tutores:** `mariana.costa@email.com`, `rafael.almeida@email.com`

---

## Status
- Backend API com RBAC e módulos principais integrados.
- Front integrado à API.
- Landing page + cadastro/login + Google OAuth implementados.
- Cadastro tutor/veterinário com senha forte e fluxo de agendamento com disponibilidade/remarcação implementados.

## Pendências (próximos passos)
Ver `PROXIMOS_PASSOS.txt` para o checklist atualizado (consolidação, regras de negócio, segurança/produção, financeiro gateway, testes e deploy).
