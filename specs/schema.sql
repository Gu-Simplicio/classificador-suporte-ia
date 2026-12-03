CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    senha TEXT NOT NULL,
    tipo_usuario TEXT NOT NULL CHECK (tipo_usuario = 'adm' OR tipo_usuario = 'comum')
);

INSERT INTO usuarios(nome, senha, tipo_usuario)
VALUES ('adm', '1234', 'adm'), ('usuário', '1234', 'comum');


CREATE TABLE IF NOT EXISTS chamados(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    descricao TEXT NOT NULL,
    nivel_prioridade TEXT NOT NULL CHECK (nivel_prioridade = 'BAIXO' or nivel_prioridade = 'MEDIO' OR nivel_prioridade = 'ALTO' OR nivel_prioridade = 'PENDENTE'),
    status TEXT NOT NULL CHECK (status = 'PENDENTE' OR status = 'RESOLVIDO') DEFAULT 'PENDENTE'
);