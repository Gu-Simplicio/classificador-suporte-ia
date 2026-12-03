# Especificação de Interface — Frontend Web

## 1. Stack e Estrutura
- **Framework:** React inicializado com Vite (`npm create vite@latest`).
- **Estilização:** TailwindCSS (`tailwindcss` e `@tailwindcss/vite`).
- **Gerenciamento de Sessão e Navegação:** O `tipo_usuario` retornado no login deve ser armazenado no estado da aplicação e no `localStorage`. A troca entre Login, Tela Comum e Tela Adm pode ser feita por renderização condicional baseada no perfil autenticado, incluindo um botão **"Sair"** no topo das telas internas para limpar a sessão e voltar ao login.

## 2. Layout e Componentes
- **Tela 1 — Login:** Formulário centralizado com inputs para `nome` e `senha` e botão `Entrar`.
- **Tela 2 — Usuário Comum:** Cabeçalho com botão `Sair` e formulário centralizado contendo o título `Insira seu problema:`, um `<textarea>` ou `<input>` com placeholder `Descreva seu problema` e o botão `Cadastrar chamado`.
- **Tela 3 — Usuário Adm:** Cabeçalho com botão `Sair`, botão `Filtrar` no topo e tabela centralizada exibindo os chamados com as colunas `ID`, `Descrição`, `Nível de Prioridade` e `Status`.
  - **Modal de Filtro:** Aberto ao clicar em `Filtrar`, permite selecionar `status` (`Todos`, `PENDENTE`, `RESOLVIDO`) e `nivel_prioridade` (`Todos`, `BAIXO`, `MEDIO`, `ALTO`, `PENDENTE`) e dispara `GET /api/chamados` com os parâmetros escolhidos e o cabeçalho `x-tipo-usuario: adm`.
  - **Modal de Edição:** Aberto ao clicar em qualquer linha de chamado da tabela, permite alterar `status` e/ou `nivel_prioridade` e salva via `PATCH /api/chamados/{id}` enviando `tipo_usuario: "adm"`.

## 3. Regras de Estado da UI
- **Tela 1 — Login:** Ao clicar em `Entrar`, ocultar o formulário e exibir um spinner com o texto `"Autenticando..."`. Em caso de sucesso (`200`), redirecionar para a tela correspondente ao `tipo_usuario`; em caso de erro, restaurar o formulário e abrir o modal de erro.
- **Tela 2 — Cadastro de Chamados:** Ao clicar em `Cadastrar chamado`, ocultar o formulário e exibir um spinner com o texto `"Analisando e registrando chamado..."` até a resposta da API. Ao finalizar, exibir o modal de resposta (sucesso ou erro) e, ao fechar o modal, restaurar o formulário limpo.
- **Tela 3 — Carregamento e Lista Vazia:** Ao abrir a tela ou aplicar filtros, exibir o texto `"Carregando..."` junto a um ícone de carregamento até `GET /api/chamados` responder. Se o array `data` vier vazio (`[]`), ocultar a tabela e exibir apenas `"Sem chamados salvos"`.
- **Bloqueio de Duplo Clique (Todas as Telas):** Todo botão que dispara uma requisição HTTP deve receber `disabled={loading}` enquanto a chamada estiver em andamento.

## 4. Mapeamento de Respostas HTTP nos Modais
- **`200` / `201` (Sucesso):** Exibir o campo `msg` retornado pela API dentro de um modal com estilização esverdeada.
- **`400` / `403` / `404` (Erro de Validação ou Permissão):** Exibir o campo `msg` retornado pela API dentro de um modal com estilização avermelhada.
- **`500` / Falha de Rede:** Exibir o texto fixo `"Erro interno no servidor"` dentro de um modal com estilização acinzentada.