# Classificador de Tickets de Suporte via IA

## Sumário

- [Descrição do Projeto](#descrição-do-projeto)
- [Estrutura do Repositório](#estrutura-do-repositório)
- [Como rodar o projeto](#como-rodar-o-projeto)
  - [Rodando com Docker Compose](#rodando-com-docker-compose)
  - [Instalando as Dependências](#instalando-as-dependências)
- [Como saber se meu projeto está funcionando?](#como-saber-se-meu-projeto-está-funcionando)
- [Restrições do projeto](#restrições-do-projeto)

## Descrição do Projeto

Sistema web de suporte técnico com triagem automática de chamados. O usuário descreve um problema pela interface; o backend solicita ao Gemini uma classificação de prioridade e registra o chamado em um banco SQLite. Um administrador pode consultar, filtrar e atualizar os chamados.

O projeto segue **Spec-Driven Development (SDD)**: os contratos de domínio, API, banco de dados, integração com IA e interface estão descritos antes de sua implementação em `specs/`.

## Estrutura do Repositório

```text
.
├── specs/
│   ├── ai-triage.spec.md  # Regras e formato de resposta da triagem Gemini
│   ├── backend-spec.md    # Arquitetura e critérios de aceite do backend
│   ├── domain-rules.md    # Regras de negócio e permissões
│   ├── openapi.yaml       # Contrato das rotas REST
│   ├── schema.sql         # Schema SQLite e usuários iniciais
│   └── ui-spec.md         # Telas e estados da interface
├── backend/
│   ├── src/               # API Express, banco de dados e serviço Gemini
│   ├── tests/             # Testes automatizados do backend
│   ├── Dockerfile
│   └── .env               # Criado localmente para configurações; não versionar
├── frontend/
│   ├── src/               # Aplicação React
│   ├── Dockerfile
│   └── nginx.conf         # Servidor web e proxy da API em Docker
└── docker-compose.yaml
```

## Como rodar o projeto

O projeto pode ser executado com Docker Compose ou localmente, instalando as dependências de backend e frontend. Para a classificação real, é necessária uma chave da API Gemini.

### Rodando com Docker Compose

1. Crie `backend/.env` e adicione sua chave:

   ```dotenv
   GEMINI_API_KEY=sua_chave_da_api_gemini
   ```

   O Compose carrega esse arquivo no serviço backend. Não coloque a chave no frontend, em arquivos versionados ou diretamente em comandos que possam ficar salvos no histórico do terminal.

2. Na raiz do projeto, construa e inicie os serviços:

   ```bash
   docker compose up --build
   ```

3. Abra [http://localhost:5173](http://localhost:5173). O frontend encaminha as chamadas `/api` ao backend; o banco de dados e os logs da API ficam no volume Docker `backend_data`.

Para encerrar os serviços, pressione `Ctrl+C` e execute `docker compose down`. Os dados persistidos no volume são mantidos; `docker compose down -v` também remove o volume e apaga os dados armazenados.

### Instalando as Dependências

Requisitos: Node.js 24 ou superior e npm.

1. Crie `backend/.env` com a chave Gemini:

   ```dotenv
   GEMINI_API_KEY=sua_chave_da_api_gemini
   ```

   `PORT` é opcional; se omitida, o backend usa a porta `3000`.

2. Em um terminal, instale e inicie o backend:

   ```bash
   cd backend
   npm install
   npm start
   ```

3. Em outro terminal, instale e inicie o frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. Abra [http://localhost:5173](http://localhost:5173). Durante o desenvolvimento, o Vite encaminha as requisições da API para `http://localhost:3000`.

## Como saber se meu projeto está funcionando?

- **Login:** entre como usuário comum com usuário == `usuário` e senha == `1234` ou como administrador com usuário == `adm` e senha == `1234`.
- **Abrir chamado:** na tela comum, envie uma descrição. A interface mostra o estado de análise e uma confirmação; o chamado é salvo com prioridade classificada pelo Gemini.
- **Administrar chamados:** saia, entre como `adm`, confira a lista, filtre por status/prioridade e selecione uma linha para editar.
- **Persistência:** atualize a página ou reinicie os serviços. A sessão de interface permanece no navegador; os chamados permanecem no banco SQLite/volume Docker.
- **Testes automatizados do backend:** na raiz do repositório, execute:

  ```bash
  npm --prefix backend test
  npm --prefix backend run check
  ```

- **Build do frontend:** na raiz do repositório, execute:

  ```bash
  npm --prefix frontend run build
  ```

Os testes do backend usam uma classificação simulada e não precisam de uma chave Gemini. Se a chave não estiver definida ou a API falhar durante o uso normal, o chamado ainda é salvo com prioridade `PENDENTE`; os detalhes do erro da integração são registrados em `backend/logs/gemini-errors.log`.

## Restrições do projeto

- Este é um projeto demonstrativo com foco na integração com a API Gemini. O login foi mantido simples e **não possui mecanismos avançados de autenticação**: os usuários são pré-cadastrados, ambos usam a senha `1234`, e a interface mantém apenas o tipo de usuário no `localStorage`.
- O perfil enviado pela interface não equivale a uma sessão autenticada segura. Portanto, o mecanismo atual não deve ser tratado como controle de acesso adequado para produção nem usado para proteger dados reais.
- A classificação real depende de uma chave `GEMINI_API_KEY` válida e de conectividade com o serviço Gemini. Sem ela, os chamados ainda podem ser registrados, mas ficam com prioridade `PENDENTE`.