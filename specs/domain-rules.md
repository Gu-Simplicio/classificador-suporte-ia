# Especificação de domínio - Sistema de classificador de chamados por IA

## 1. Entidades:
- **Usuário**: Possui `id`, `nome`, `senha` e `tipo_usuario`.
- **Chamado**: Possui `id`, `descricao`, `data_criacao`, `nivel_prioridade` e `status`.

## 2. Regras de Negócio (Invariáveis)
* **RN01 - Apenas 2 usuários:** Como este sistema é apenas um MVP, existirão apenas 2 usuários, chamados 'usuário', com a senha '1234' e o tipo_usuario = 'comum', e o 'adm', com a senha '1234' e o tipo_usuario = 'adm';
* **RN02 - Ciclo de vida dos chamados:* os chamados são criados pelo usuário comum, que conseguirá enviar a descrição de seu problema, após isso a API irá checar seu nível de prioridade e salvar num banco SQLite, enquanto o adm apenas irá ver a lista dos chamados, podendo editar o nível de prioridade e o status (alterando de pendente para resolvido);
* **RN03 - Níveis de permissão dos usuários:** Usuários comuns apenas criam chamados, enquanto adm's podem listar chamados, alterar seu nível de prioridade e seu status;
* **RN04 - Classificação via Inteligência Artifical:** O nível de prioridade de cada chamado deve ser classificado através do chamado da API do Gemini e, caso algo de errado ocorra, o chamado será salvo com a priodidade salva como `PENDENTE`;
* **RN05 - Tratamento de erros:** Sempre que ouver algum erro na chamada da API do Gemini, o erro deve ser salvo em um arquivo de logs, em backend/logs/ para que seja consultado futuramente;

## 3. Padrão de Erros
Em caso de erro na API, deve ser retornado um JSON no formato `{"erro": "CODIGO_DO_ERRO", "msg": "Descrição legível"}`