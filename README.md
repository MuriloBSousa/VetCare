# VetCare

Aplicação local de demonstração para gestão veterinária, desenvolvida com React, TypeScript e Vite. Os dados são armazenados no navegador com localStorage. Não há login, servidor de dados ou serviços externos em execução.

**Use somente dados fictícios.** Esta versão não possui controle de acesso e não está preparada para armazenar informações reais de tutores ou pacientes nem para publicação na internet. Limpar os dados do navegador pode apagar os registros.

## Executar

Instale uma versão atual do Node.js compatível com o Vite instalado, como Node.js 24.

```sh
npm install
npm run dev
```

Abra o endereço local exibido no terminal. A primeira visita inicializa uma única vez os registros fictícios de demonstração. O navegador mantém os dados ao recarregar a página.

## Usar

- Cadastre tutores e animais e configure espécies, raças e veterinários em Configurações.
- Cadastre serviços e produtos com preço e duração dos serviços.
- Solicite um agendamento e confirme ou recuse manualmente. A agenda verifica expediente, bloqueios, antecedência e conflitos com horários confirmados.
- Inicie um atendimento confirmado ou crie um atendimento avulso. Registre o prontuário, adicione itens e registre pagamentos integrais ou parciais.
- Consulte o histórico, os saldos e os relatórios. Os preços dos itens são preservados no momento da inclusão.
- Em Configurações → Dados locais, exporte uma cópia JSON, restaure a demonstração ou limpe os registros. A limpeza e a restauração substituem os dados locais após confirmação.

## Organização

- `src/types.ts` contém os modelos relacionados.
- `src/services/storage.ts` concentra a persistência local e a assinatura de alterações.
- `src/services/domain.ts` reúne as regras de agenda, atendimento, prontuário e financeiro.
- `src/data/seed.ts` cria os dados iniciais fictícios.
- `src/pages` contém os módulos da aplicação e `src/components` os componentes reutilizáveis.
- `src/layouts` organiza a navegação responsiva.

O armazenamento é síncrono e vinculado ao navegador e ao endereço local. Uma futura integração com API exigirá adaptar as operações para chamadas assíncronas e implementar a persistência no servidor. A versão atual não garante transações entre abas simultâneas.

## Verificar

```sh
npm test
npm run build
```

Os testes de navegador usam um Chrome ou Edge instalado. Caso esteja em outro caminho, defina a variável de ambiente `BROWSER_PATH` com o caminho do executável.

```sh
node scripts/flow-check.mjs
node scripts/visual-check.mjs
```

O primeiro verifica um fluxo completo com dados temporários. O segundo verifica a navegação e gera capturas em `artifacts/`.
