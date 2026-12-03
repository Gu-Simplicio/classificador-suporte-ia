CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL UNIQUE,
    senha TEXT NOT NULL,
    tipo_usuario TEXT NOT NULL CHECK (tipo_usuario IN ('adm', 'comum'))
);

INSERT OR IGNORE INTO usuarios (nome, senha, tipo_usuario)
VALUES
    ('adm', '1234', 'adm'),
    ('usuário', '1234', 'comum');

CREATE TABLE IF NOT EXISTS chamados (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    descricao TEXT NOT NULL CHECK (length(trim(descricao)) > 0),
    nivel_prioridade TEXT NOT NULL CHECK (nivel_prioridade IN ('BAIXO', 'MEDIO', 'ALTO', 'PENDENTE')),
    status TEXT NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE', 'RESOLVIDO'))
);