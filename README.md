# VetCare (v1.0.0) — Primeira versão

Aplicação web local de demonstração para **gestão de clínica veterinária**, desenvolvida com **React + TypeScript + Vite**.

Esta é a **primeira versão** do projeto. O objetivo desta versão foi montar a base do sistema (cadastros, rotina clínica, financeiro e relatórios) e implementar a **parte de cadastro de usuários com perfis de acesso (login)** para testes iniciais.

> **Importante:** esta versão usa armazenamento local no navegador (`localStorage`) e dados fictícios. Não há backend/banco de dados externo. Use apenas dados fictícios.

---

## O que foi feito nesta primeira versão

### 1. Base do sistema (estrutura inicial)
- Criação do projeto com **React + TypeScript + Vite**.
- Organização da aplicação em camadas/pastas:
  - `src/pages` (telas)
  - `src/components` (componentes reutilizáveis)
  - `src/services` (regras de negócio e persistência)
  - `src/data` (seed/dados fictícios)
  - `src/hooks` (hooks de estado)
  - `src/layouts` (layout/navegação)
  - `src/types.ts` (modelagem de dados)
- Implementação de layout responsivo com menu lateral e navegação por módulos.
- Persistência local no navegador com `localStorage` (carregamento, salvamento e reset de dados de demonstração).

### 2. Modelagem de dados (banco local/demo)
- Definição dos modelos principais do sistema em `src/types.ts`.
- Criação de banco local versionado (JSON no `localStorage`) com tabelas/coleções como:
  - tutores, animais, espécies, raças, veterinários
  - catálogo de serviços/produtos
  - agendamentos, atendimentos, prontuários
  - itens e pagamentos (financeiro)
  - horários/bloqueios/configurações
  - **usuários** e **auditoria** (novos nesta etapa)
- Criação de seed com **dados fictícios** para testes (`src/data/seed.ts`).

### 3. Cadastro de usuários e login (entregue nesta etapa)
Foi implementada a parte de **cadastro de usuários** com perfis e autenticação local.

#### Perfis de usuário
- **Administrador**
- **Médico Veterinário**
- **Tutor** (responsável pelo animal)

#### Atributos por perfil (modelagem)
**Usuário (base):** nome, e-mail, senha, telefone, CPF, perfil, status (ativo/inativo), data de cadastro.

**Veterinário (atributos específicos):**
- CRMV
- Especialidade

**Tutor (atributos específicos):**
- Endereço
- Cidade
- Vínculo com o cadastro de tutor (responsável pelo animal)

**Administrador (atributos específicos):**
- Cargo

> Observação: o **animal** é uma entidade própria no sistema (com seus atributos), mas **não possui login**. Quem acessa é o **tutor**.

#### Funcionalidades de usuários
- Tela de **login** (`src/pages/Login.tsx`).
- Sessão local do usuário logado (`src/services/auth.ts` + `src/hooks/useAuth.ts`).
- Tela de **Usuários** (`src/pages/Users.tsx`) com:
  - listagem de usuários
  - busca e filtros (perfil/status)
  - visualização de detalhes
  - cadastro e edição de usuários (administrador)
  - ativação/inativação de perfil (administrador)
- Registro de **auditoria** de ações (ex.: login/logout, cadastro, edição, inativação).

### 4. Permissões por perfil (regras desta versão)
- **Veterinário**
  - Acessa a interface completa: animais, prontuários, rotina clínica e gestão.
  - Possui login.

- **Tutor**
  - Possui login.
  - Pode visualizar **seus animais** (vínculo por tutor).
  - Pode **solicitar agendamento** e **escolher serviço**.
  - Não acessa áreas administrativas/clínicas internas.

- **Administrador**
  - Pode visualizar **todos os usuários** do sistema.
  - **Somente o administrador** pode cadastrar/editar/ativar/inativar perfis.
  - Pode visualizar o **processo de auditoria**.
  - Pode visualizar **relatórios financeiros** e **relatórios de agendamentos**.

### 5. Módulos funcionais do sistema (v1)
- **Dashboard** (visão geral, com adaptação por perfil)
- **Tutores** (cadastro e consulta)
- **Animais** (cadastro e consulta; tutor vê apenas os seus)
- **Agenda / Agendamentos / Atendimentos**
- **Prontuários**
- **Serviços e produtos** (catálogo)
- **Financeiro** (itens/pagamentos/saldo)
- **Relatórios**
- **Configurações** (clínica, expediente, cadastros auxiliares, dados locais)

### 6. Relatórios (admin/gestão) com período
A tela de relatórios foi preparada para gerar/visualizar relatórios por período:
- **Diário**
- **Semanal**
- **Mensal**
- **Anual**

Tipos de relatório:
- **Financeiro** (pagamentos recebidos, saldo pendente, atendimentos no período)
- **Agendamentos** (quantidade, status e listagem no período)

Também há exportação em **CSV** conforme o filtro selecionado.

### 7. Dados fictícios para teste
O seed (`src/data/seed.ts`) inclui dados de demonstração para facilitar os testes:
- usuários (admin, veterinários e tutores)
- tutores e animais vinculados
- serviços/produtos
- agendamentos
- atendimentos/prontuários
- pagamentos (incluindo caso com saldo pendente)
- registros de auditoria

---

## Contas de teste (primeira versão)

Senha padrão para as contas de teste: **`123456`**

- **Administrador:** `admin@vetcare.com`
- **Veterinário:** `ana.souza@vetcare.com`
- **Tutor:** `mariana.costa@email.com`

Outras contas fictícias também existem no seed (veterinário e tutores).

---

## Tecnologias utilizadas

- **React**
- **TypeScript**
- **Vite**
- **React Router DOM**
- **date-fns**
- **Recharts** (gráficos)
- **Lucide React** (ícones)
- **Zod / React Hook Form** (base de formulários/validação em partes do projeto)
- **localStorage** (persistência local)

---

## Estrutura do projeto

```text
src/
├─ components/      # componentes reutilizáveis
├─ data/            # seed (dados fictícios)
├─ hooks/           # hooks (auth/database)
├─ layouts/         # layout da aplicação
├─ pages/           # telas/módulos
├─ services/        # auth, storage e regras de negócio
├─ types.ts         # modelos/tipos do sistema
├─ utils/           # utilitários/formatação
├─ main.tsx         # entrada da aplicação e rotas
└─ style.css        # estilos globais
```

---

## Como executar localmente

### Pré-requisito
- Node.js (versão compatível com o projeto/Vite)

### Passos
```bash
npm install
npm run dev
```

Depois, abra o endereço exibido no terminal (normalmente `http://localhost:5173`).

### Build
```bash
npm run build
```

---

## Limitações desta versão (v1)

- Persistência local no navegador (`localStorage`) — não é banco de dados externo.
- Sem backend/API.
- Autenticação local para demonstração (não é modelo de produção).
- Sem integração real de pagamento (PIX/cartão) nesta versão.
- Uso recomendado apenas com **dados fictícios**.

---

## Próximos passos sugeridos (evolução)

- Integração com backend e banco de dados real (SQL).
- Autenticação segura (hash de senha, tokens/sessão no servidor).
- Controle de permissões no backend.
- Pagamentos reais (PIX dinâmico via QR Code e cartão via gateway).
- Auditoria mais detalhada e trilha de alterações por entidade.
