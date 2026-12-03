# Especificação de Domínio — Sistema Classificador de Chamados por IA

## 1. Entidades
- **Usuário (`usuarios`):** Possui `id`, `nome` (único), `senha` e `tipo_usuario` (`comum` ou `adm`).
- **Chamado (`chamados`):** Possui `id`, `descricao`, `nivel_prioridade` (`BAIXO`, `MEDIO`, `ALTO` ou `PENDENTE`) e `status` (`PENDENTE` ou `RESOLVIDO`).

## 2. Regras de Negócio (Invariantes)
- **RN01 — Usuários Fixos do MVP:** Existem apenas 2 usuários pré-cadastrados no banco: `'usuário'` (senha `'1234'`, `tipo_usuario = 'comum'`) e `'adm'` (senha `'1234'`, `tipo_usuario = 'adm'`). No login (`POST /api/login`), se o nome não existir ou a senha divergir, retornar `404 Not Found`.
- **RN02 — Ciclo de Vida dos Chamados:** Usuários do tipo `comum` enviam a descrição do problema (`POST /api/chamados`). O backend classifica a prioridade via Gemini e salva o registro no SQLite com `status = 'PENDENTE'`. Usuários do tipo `adm` listam os chamados (`GET /api/chamados`) e podem alterar `nivel_prioridade` e/ou `status` (`PATCH /api/chamados/{id}`).
- **RN03 — Controle de Permissão:** Apenas `tipo_usuario = 'comum'` pode criar chamados (`POST /api/chamados`), e apenas `tipo_usuario = 'adm'` pode listar (`GET /api/chamados`) ou editar (`PATCH /api/chamados/{id}`). Qualquer tentativa fora do perfil permitido deve retornar `403 Forbidden`.
- **RN04 — Classificação via Inteligência Artificial:** A definição de `nivel_prioridade` deve seguir estritamente as regras e o `responseSchema` definidos em `specs/ai-triage.spec.md`. Caso a chamada ao Gemini falhe por qualquer motivo, o chamado não deve ser rejeitado: ele deve ser salvo no SQLite com `nivel_prioridade = 'PENDENTE'` e `status = 'PENDENTE'`.
- **RN05 — Auditoria de Erros da IA:** Sempre que houver falha na chamada da API do Gemini, o erro detalhado (timestamp ISO, modelo e mensagem) deve ser gravado no arquivo `backend/logs/gemini-errors.log`. O backend deve garantir que o diretório `backend/logs/` seja criado automaticamente caso ainda não exista.

## 3. Padrão de Erros da API
Em caso de falha (`400`, `403`, `404` ou `500`), todas as rotas devem retornar JSON no formato unificado:
```json
{
  "sucesso": false,
  "erro": "CODIGO_DO_ERRO",
  "msg": "Descrição legível do problema"
}