# ai-ticket-triage

Sistema web de suporte técnico com triagem automática de chamados. O usuário registra a descrição de um problema pela interface, o backend encaminha o relato para um agente configurado na API do Gemini e o chamado é salvo no SQLite já classificado por nível de importância.

Este projeto é desenvolvido seguindo a abordagem **Spec-Driven Development (SDD)**, onde os contratos de API, esquema do banco de dados e formato de resposta da IA são especificados antes da implementação.

## Estrutura do Repositório

```text
ai-ticket-triage/
├── specs/                  # Fonte única de verdade (SDD)
│   ├── ai-triage.spec.md   # Regras de classificação e JSON Schema do agente
│   ├── openapi.yaml        # Contrato das rotas REST
│   ├── schema.sql          # Modelagem da tabela SQLite
│   └── ui-states.md        # Fluxo de telas e estados da interface
├── backend/                # API Node.js + Express + SDK @google/genai + SQLite
├── frontend/               # Interface web para abertura e listagem de chamados
└── .gitignore