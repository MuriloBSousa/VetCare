# VetCare

Sistema web para gestão de clínica veterinária, com foco em organização de cadastros, rotina clínica, agendamentos e controle financeiro.

O projeto evoluiu em etapas:
- **v1.0.0 (front-end):** aplicação React + TypeScript com persistência local (LocalStorage), login por perfil e módulos administrativos.
- **v2.0.0:** backend em **PHP + MySQL** (RBAC) e integração do front com a API (módulos principais).
- **v2.1.0:** conclusão da migração dos cadastros/configurações para API, ajustes de RBAC/auditoria e melhorias no dashboard.
- **v2.1.1:** ajustes de UI no dashboard (layout responsivo, resumo rápido, correção de cortes/overflow), ajuste do rodapé da sidebar e refinamentos visuais/ortográficos.
- **v2.2.0 (Sessão 3 concluída):** paginação/filtros no backend (usuários, agendamentos, pagamentos, atendimentos, prontuários e auditoria), auditoria ampliada nas operações de escrita (usuários, agendamentos, atendimentos, prontuários, pagamentos, itens, tutores, animais e catálogo/configurações) e melhorias de UX com filtros/paginação/loading/estados vazios nas telas principais (Usuários, Agendamentos, Financeiro, Relatórios/Auditoria).
- **v2.3.0 (Sessão 4 concluída):** segurança/autenticação reforçada (limite de tentativas de login, refresh de sessão/token, troca de senha, fluxo de esqueci/redefinir senha), CORS configurável por ambiente, carregamento de .env no backend e telas de login/configurações atualizadas.
- **v2.3.1 (hotfix):** correção de tela em branco após login (compatibilidade do Dashboard/Agenda com respostas paginadas da API).
- **v2.4.0:** landing page de apresentação, cadastro público (tutor) e fluxo de login/cadastro com Google (OAuth) integrado ao backend/front.

---

## Resumo do que foi feito (dia 26/12/2026)

### 1) Backend PHP + MySQL (API)
- Estrutura criada em `backend/` (API simples em PHP, sem framework).
- Conexão PDO com MySQL (`backend/config/database.php`).
- Padronização de resposta JSON: `success`, `message`, `data`, `errors`.
- CORS configurado para ambiente local (Vite/XAMPP).
- Autenticação com token Bearer (sessões em `usuario_sessoes`, hash SHA-256).
- RBAC no backend (papéis/permissões).

**Fases concluídas no backend:**
- **Fase 1 — Auth/Usuários (RBAC)**
  - `POST /api/login`
  - `GET /api/me`
  - `POST /api/logout`
  - `GET/POST /api/usuarios`
  - `GET/PUT /api/usuarios/{id}`
  - `PATCH /api/usuarios/{id}/status`
- **Fase 2 — Tutores/Animais**
  - `GET/POST /api/tutores`
  - `GET/PUT /api/tutores/{id}`
  - `GET/POST /api/animais`
  - `GET/PUT /api/animais/{id}`
  - Regra: tutor vê apenas os próprios dados/animais
- **Fase 3 — Agendamentos**
  - `GET/POST /api/agendamentos`
  - `GET /api/agendamentos/{id}`
  - `PATCH /api/agendamentos/{id}/status` (confirmar/recusar/cancelar)
  - Validações: tutor/animal/veterinário/serviço, vínculo animal-tutor, conflito de horário, permissões por papel
- **Fase 4 — Atendimentos/Prontuários**
  - `GET/POST /api/atendimentos`
  - `GET /api/atendimentos/{id}`
  - `PATCH /api/atendimentos/{id}/status`
  - `GET/POST /api/prontuarios`
  - `GET /api/prontuarios/{id}`
  - Revisão de prontuário ao editar (histórico)
- **Fase 5 — Financeiro/Pagamentos**
  - `GET/POST /api/pagamentos`
  - `PATCH /api/pagamentos/{id}/cancelar`
  - `GET/POST /api/atendimentos/{id}/itens`
  - Suporte a campos para PIX/cartão (gateway/referência/payload)
- **Fase 6 — Relatórios/Auditoria**
  - `GET /api/auditoria`
  - `GET /api/relatorios/financeiro?periodo=dia|semana|mes|ano&data=YYYY-MM-DD`
  - `GET /api/relatorios/agendamentos?periodo=dia|semana|mes|ano&data=YYYY-MM-DD`

**Endpoints de apoio (catálogo) adicionados para integração do front:**
- `GET /api/servicos`
- `GET /api/veterinarios`
- `GET /api/especies`
- `GET /api/racas`

### 2) Banco de dados (MySQL / RBAC)
Arquivos em `sql/`:
- `vetcare_schema_v2.sql` — schema v2 (RBAC + domínio + índices + constraints + triggers + seed de papéis/permissões/config)
- `vetcare_seed_v2.sql` — dados fictícios para todas as tabelas (inclui usuários de teste)

### 3) Integração Front-end (React) com a API PHP (Fase 7)
- Criado cliente de API no front (`src/services/api.ts`) com:
  - `Authorization: Bearer <token>`
  - tratamento de resposta padrão da API
  - `VITE_API_URL` (configurável por ambiente)
- Login/sessão migrados para API (`/login`, `/me`, `/logout`).
- Módulos migrados para API no front:
  - Usuários
  - Tutores/Animais
  - Agendamentos
  - Atendimentos/Prontuários
  - Financeiro/Pagamentos
  - Relatórios/Auditoria (tela)
  - Dashboard e Agenda (leitura via API)
- Ajuste no backend para suportar criação de agendamento pelo tutor (resolução do tutor logado).

### 4) Testes realizados
- Testes de API com PHP built-in server (`php -S ... -t public`) e `curl` (login, CRUDs principais, status de agendamento, relatórios).
- Build do front validado (`npm run build`) após integrações.
- Teste manual no XAMPP:
  - API `health` OK em `http://localhost/VetCare-main/backend/public/api/health`
  - Login no front OK após configurar `.env` com `VITE_API_URL`.

---

## Tecnologias

### Front-end
- React
- TypeScript
- Vite
- React Router DOM
- date-fns
- lucide-react

### Back-end
- PHP (API REST simples)
- PDO (MySQL)
- MySQL (RBAC)

---

## Estrutura do projeto (resumo)

```text
.
├── backend/                  # API PHP (v2)
│   ├── config/
│   ├── controllers/
│   ├── helpers/
│   ├── middleware/
│   ├── models/
│   ├── public/               # index.php + .htaccess
│   └── routes/
├── sql/                      # schema v2 + seed v2
├── src/                      # front-end React (Vite)
├── package.json
└── README.md
```

---

## Como rodar localmente

### Opção A — Desenvolvimento (recomendado)
#### 1. Banco de dados (MySQL)
- Crie/importe o banco `vetcare` no MySQL
- Importe:
  1. `sql/vetcare_schema_v2.sql`
  2. `sql/vetcare_seed_v2.sql`

#### 2. Backend (PHP)
No diretório do projeto:

```bash
cd backend
php -S localhost:8000 -t public
```

API (health): `http://localhost:8000/api/health`

#### 3. Front-end (Vite)
Na raiz do projeto:

```bash
npm install
npm run dev
```

Acesse: `http://localhost:5173`

> Por padrão o front tenta usar `http://localhost:8000/api`. Você também pode configurar `VITE_API_URL`.

### Opção B — XAMPP (Apache + MySQL)
1. Copie o projeto para `C:\xampp\htdocs\...`
2. Inicie **Apache** e **MySQL** no XAMPP
3. Importe os SQLs no MySQL (`vetcare`)
4. Teste a API:
   - `http://localhost/SEU_CAMINHO/backend/public/api/health`
5. Crie um `.env` na raiz do front com:

```env
VITE_API_URL=http://localhost/SEU_CAMINHO/backend/public/api
```

6. Rode o front com `npm run dev` (ou faça build com `npm run build`)

---

## Credenciais de teste (seed v2)
Senha padrão (todos): `123456`

- **Administrador:** `admin@vetcare.com`
- **Veterinários:** `ana.souza@vetcare.com`, `carlos.lima@vetcare.com`
- **Tutores:** `mariana.costa@email.com`, `rafael.almeida@email.com`, `camila.santos@email.com`, `pedro.oliveira@email.com`, `ana.ribeiro@email.com`, `lucas.martins@email.com`

---

## Status atual do projeto
- ✅ Backend API (PHP/MySQL) com RBAC e módulos principais implementados
- ✅ Front integrado com a API nos módulos principais (Fase 7 concluída em 2 passos)
- ⚠️ Ainda existem partes secundárias que podem ser migradas/expandidas (CRUDs de catálogo/configurações no backend, refinamentos de UX, paginação/filtros no servidor, testes automatizados)

---

## Próximos passos (recomendado)
1. **Consolidar ambiente e versionamento**
   - Confirmar estrutura final do repositório (front + backend + sql)
   - Commitar e enviar as alterações para o GitHub
2. **Migrar módulos locais restantes para API**
   - Espécies, raças, serviços/produtos e veterinários (CRUD backend + front)
   - Configurações da clínica (persistência no banco)
3. **Melhorias de segurança e robustez**
   - Refresh/expiração de sessão mais robusta
   - Validações adicionais e mensagens padronizadas
   - Logs/auditoria em mais operações de escrita
4. **Melhorias funcionais**
   - Paginação/filtros no backend
   - Upload de anexos/imagens (ex.: foto do animal)
   - Integração real de pagamentos (PIX/cartão gateway)
5. **Qualidade e deploy**
   - Testes automatizados (API e front)
   - Pipeline CI
   - Documentação de deploy (XAMPP/produção)

---

## Observações
- O projeto foi testado localmente com PHP embutido e também com XAMPP (Apache/MySQL).
- O arquivo `backend/config/database.php` usa variáveis de ambiente (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`) com fallback para ambiente local padrão.