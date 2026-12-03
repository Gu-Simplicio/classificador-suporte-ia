# Especificação da Interface

## 1. Stacks
* **React com Vite:** O design será construído utilizando React e inicializando com `npm create vite@latest`
* **TailwindCSS:** O estilo será criado utilizando TailwindCSS, instalando os pacotes `tailwindcss` e `@tailwindcss/vite`

## 2. Layout e Componentes
* **Tela 1 - Tela de login:** Formulário centralizado com inputs para `nome de usuário` e `senha` e o botão `Entrar`;
* **Tela 2 - Tela de usuário comum:** Formulário com o título `Insira seu problema:` e o input com placeholder `Descreva seu problema`, além do botão `Cadastrar chamado`. Após o envio do chamado, se iniciará um loading, bloqueando os controles e exibindo uma animação de carregamento e, após isso, um modal que exibe a mensagem de erro/sucesso;
* **Tela 3 - Tela de usuário adm:** Tabela centralizada exibindo todos os chamados atuais, com as colunas `Id`, `Descrição`, `Nível de Prioridade`, `Status`, no topo da tabela existe um botão de filtro que, quando clicado, exibe um modal para editar quais chamados devem ser exibidos baseando-se no status e nível de prioridade. Além disso, quando clicar encima de um chamado, abre-se um modal para editar o status e nível de prioridade dele;

## 3. Regras de Estado da UI
* **Tela 1 - Login:** Ao clicar em `Entrar`, o formulário some por alguns segundos, aparecendo um ícone de carregamento no lugar, até que o usuário seja redirecionado para outra tela;
* **Tela 2 - Cadastro de chamados:** Ao clicar em `Cadastrar chamado`, o formulário é retirado e, após o fim da requisição irá aparecer um modal de sucesso ou erro;
* **Tela 3 - Estado inicial (Load):** Ao carregar a página, executar `GET /api/chamados` e exibir o texto "Carregando.." junto à um ícone de carregamento, até a resposta chegar (fazer igual quando for chamado algum filtro);
* **Tela 3 - Sem chamados:** Caso `GET /api/chamados` retornar uma lista vazia, deixar de exibir a tabela e exibir apenas o texto "Sem chamados salvos";
* **Todas as telas:** Sempre que algum botão for clicado e executar algum chamado para API, deve-se desabilitar o botão clicado para evitar cliques duplos.

## 4. Mapeamento de Respostas HTTP
* **`200`**: Exibir "msg" retornado pela API dentro do modal de resposta, com uma coloração esverdiada;
* **`400` / `403`:** Exibir "msg" retornado pela API dentro do modal de resposta, com uma coloração avermelhada;
* **Falha de Rede / `500`:** Exibir "Erro interno no servidor", e o estilo do modal terá uma coloração acizentada.;