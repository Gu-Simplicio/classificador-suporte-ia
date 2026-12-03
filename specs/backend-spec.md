# Especificação do Backend - API REST

# 1. Stacks e Dependências
- **Runtime:** Node.js (v24+), utilizando ES modules (`"type": "module"` no `package.json`) e rodando com TypeScript (com os pacotes `typescript`, `tsx` e `@types/node`)
- **Framework:** `express` com middlewares `express.json()` e `cors`;
- **Variáveis de ambiente:** `dotent` carregando `PORT` (com o padrão 3000) e `GEMINI_API_KEY` do arquivo `backend/.env`;
- **Banco de dados:** SQLite manipulado de maneira síncrona via `better-sqlite3`;
- **Inteligência Artifical:** SDK oficial `@google/genai` implementando conforme `specs/ai-triage.spec.md`
- **Testes Automatizados:** Test runner nativo do Node.js (`node:test` e `node:assert/strict`) combinado com `supertest`.

# 2. Arquitetura e Estrutura de Pastas (`backend/`)
- `backend/src/db.js`: Exporta a função `createDatabase(dbPath)`, que abre a conexão SQLite, lê os arquivos `../spec/schema.sql` e executa as queries de criação de tabelas e dados iniciais;
- `backend/src/services/geminiService.js`: Exporta `classificarChamado(descricao)`, isolando a chamada ao Gemini, retry/fallback e gravação de erros em `backend/logs/gemini-errors.log`.
- `backend/src/app.js`: Exporta `createApp(db, triageService = classificarChamado)`, configurando o Express, CORS e todas as rotas definidas em `specs/openapi.yaml` **sem** chamar `app.listen()`.
- `backend/src/server.js`: Ponto de entrada da aplicação; instancia `createDatabase('./database.sqlite')`, passa para `createApp(db)` e inicia o servidor HTTP na porta configurada.
- `backend/tests/chamados.test.js`: Suíte de testes de integração validando todas as regras de `specs/domain-rules.md`.

## 3. Regras de Implementação e Testabilidade
- **Injeção de Dependências:** O `app.js` deve receber `db` e `triageService` como parâmetros de `createApp()`. Isso permite que os testes injetem um banco em memória (`:memory:`) e uma função simulada (mock) de classificação sem consumir cota real da API do Gemini.
- **Caminhos Relativos Seguros:** A leitura de `../specs/schema.sql` e a escrita em `backend/logs/gemini-errors.log` devem resolver caminhos usando `import.meta.url` (`fileURLToPath`), garantindo funcionamento independente da pasta onde o comando `node` for executado.
- **Filtros Dinâmicos (`GET /api/chamados`):** A consulta SQL deve montar a cláusula `WHERE` dinamicamente apenas para os query params (`status` e/ou `nivel_prioridade`) que forem enviados na requisição, ordenando os resultados por `id DESC`.

## 4. Critérios de Aceite dos Testes (`node --test`)
- Validar login com sucesso (`200`) e falha por usuário/senha inválidos (`404`).
- Validar criação de chamado por usuário `comum` (`201`) tanto quando a IA retorna prioridade válida quanto quando a IA falha (salvando `nivel_prioridade = 'PENDENTE'`).
- Validar bloqueio (`403`) quando `comum` tenta listar ou editar chamados, e quando `adm` tenta criar chamado.
- Validar listagem com e sem filtros (`status` e `nivel_prioridade`).
- Validar atualização de `status` e/ou `nivel_prioridade` via `PATCH` (`200`), erro quando nenhum campo de edição é enviado (`400`) e erro para `id` inexistente (`404`).