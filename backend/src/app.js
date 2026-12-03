import cors from 'cors';
import express from 'express';
import { classificarChamado } from './services/geminiService.js';

const USER_TYPES = new Set(['comum', 'adm']);
const PRIORITIES = new Set(['BAIXO', 'MEDIO', 'ALTO', 'PENDENTE']);
const STATUSES = new Set(['PENDENTE', 'RESOLVIDO']);
const PATCH_FIELDS = new Set(['tipo_usuario', 'status', 'nivel_prioridade']);

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function sendError(res, status, code, message) {
  return res.status(status).json({ sucesso: false, erro: code, msg: message });
}

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function getTicket(db, id) {
  return db.prepare(
    'SELECT id, descricao, nivel_prioridade, status FROM chamados WHERE id = ?',
  ).get(id);
}

export function createApp(db, triageService = classificarChamado) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.post('/api/login', (req, res) => {
    const { nome, senha } = req.body ?? {};
    if (typeof nome !== 'string' || !nome.trim() || typeof senha !== 'string' || !senha) {
      return sendError(res, 400, 'DADOS_INVALIDOS', 'Informe nome e senha.');
    }

    const user = db.prepare(
      'SELECT tipo_usuario FROM usuarios WHERE nome = ? AND senha = ?',
    ).get(nome, senha);

    if (!user) {
      return sendError(res, 404, 'CREDENCIAIS_INVALIDAS', 'Usuário não encontrado ou senha incorreta.');
    }

    return res.status(200).json({
      sucesso: true,
      msg: 'Login realizado com sucesso!',
      data: { tipo_usuario: user.tipo_usuario },
    });
  });

  app.post('/api/chamados', asyncHandler(async (req, res) => {
    const body = req.body;
    if (!isObject(body) || typeof body.tipo_usuario !== 'string' || typeof body.descricao !== 'string') {
      return sendError(res, 400, 'DADOS_INVALIDOS', 'Informe tipo_usuario e descricao.');
    }

    if (!USER_TYPES.has(body.tipo_usuario)) {
      return sendError(res, 400, 'DADOS_INVALIDOS', 'O tipo_usuario informado é inválido.');
    }
    if (body.tipo_usuario !== 'comum') {
      return sendError(res, 403, 'ACESSO_NEGADO', 'Apenas usuários comuns podem abrir chamados.');
    }

    const descricao = body.descricao.trim();
    if (!descricao) {
      return sendError(res, 400, 'DADOS_INVALIDOS', 'A descrição do chamado não pode estar vazia.');
    }

    let nivelPrioridade = 'PENDENTE';
    try {
      const classification = await triageService(descricao);
      if (typeof classification !== 'string' || !PRIORITIES.has(classification) || classification === 'PENDENTE') {
        throw new Error('O serviço de triagem retornou uma prioridade inválida.');
      }
      nivelPrioridade = classification;
    } catch (error) {
      console.error('Falha na classificação do chamado; registrando como PENDENTE:', error);
    }

    const result = db.prepare(
      `INSERT INTO chamados (descricao, nivel_prioridade, status)
       VALUES (?, ?, 'PENDENTE')`,
    ).run(descricao, nivelPrioridade);

    return res.status(201).json({
      sucesso: true,
      msg: 'Chamado cadastrado com sucesso!',
      data: getTicket(db, result.lastInsertRowid),
    });
  }));

  app.get('/api/chamados', (req, res) => {
    const tipoUsuario = req.get('x-tipo-usuario');
    if (!tipoUsuario) {
      return sendError(res, 400, 'DADOS_INVALIDOS', 'Informe o cabeçalho x-tipo-usuario.');
    }
    if (!USER_TYPES.has(tipoUsuario)) {
      return sendError(res, 400, 'DADOS_INVALIDOS', 'O cabeçalho x-tipo-usuario é inválido.');
    }
    if (tipoUsuario !== 'adm') {
      return sendError(res, 403, 'ACESSO_NEGADO', 'Apenas administradores podem listar chamados.');
    }

    const filters = [];
    const values = [];
    const { status, nivel_prioridade: nivelPrioridade } = req.query;

    if (status !== undefined) {
      if (typeof status !== 'string' || !STATUSES.has(status)) {
        return sendError(res, 400, 'DADOS_INVALIDOS', 'O filtro status é inválido.');
      }
      filters.push('status = ?');
      values.push(status);
    }
    if (nivelPrioridade !== undefined) {
      if (typeof nivelPrioridade !== 'string' || !PRIORITIES.has(nivelPrioridade)) {
        return sendError(res, 400, 'DADOS_INVALIDOS', 'O filtro nivel_prioridade é inválido.');
      }
      filters.push('nivel_prioridade = ?');
      values.push(nivelPrioridade);
    }

    const where = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : '';
    const data = db.prepare(
      `SELECT id, descricao, nivel_prioridade, status
       FROM chamados ${where}
       ORDER BY id DESC`,
    ).all(...values);

    return res.status(200).json({ sucesso: true, data });
  });

  app.patch('/api/chamados/:id', (req, res) => {
    const { id: rawId } = req.params;
    const id = Number(rawId);
    if (!Number.isSafeInteger(id) || id < 1) {
      return sendError(res, 400, 'DADOS_INVALIDOS', 'O id do chamado deve ser um inteiro positivo.');
    }

    const body = req.body;
    if (!isObject(body) || typeof body.tipo_usuario !== 'string') {
      return sendError(res, 400, 'DADOS_INVALIDOS', 'Informe tipo_usuario e pelo menos um campo para atualizar.');
    }
    if (!USER_TYPES.has(body.tipo_usuario)) {
      return sendError(res, 400, 'DADOS_INVALIDOS', 'O tipo_usuario informado é inválido.');
    }
    if (body.tipo_usuario !== 'adm') {
      return sendError(res, 403, 'ACESSO_NEGADO', 'Apenas administradores podem editar chamados.');
    }
    if (Object.keys(body).some((field) => !PATCH_FIELDS.has(field))) {
      return sendError(res, 400, 'DADOS_INVALIDOS', 'A requisição contém campos não permitidos.');
    }

    const updates = [];
    const values = [];
    if (body.status !== undefined) {
      if (typeof body.status !== 'string' || !STATUSES.has(body.status)) {
        return sendError(res, 400, 'DADOS_INVALIDOS', 'O status informado é inválido.');
      }
      updates.push('status = ?');
      values.push(body.status);
    }
    if (body.nivel_prioridade !== undefined) {
      if (typeof body.nivel_prioridade !== 'string' || !PRIORITIES.has(body.nivel_prioridade)) {
        return sendError(res, 400, 'DADOS_INVALIDOS', 'O nível de prioridade informado é inválido.');
      }
      updates.push('nivel_prioridade = ?');
      values.push(body.nivel_prioridade);
    }
    if (updates.length === 0) {
      return sendError(res, 400, 'DADOS_INVALIDOS', 'Informe status e/ou nivel_prioridade para atualizar.');
    }

    const ticket = getTicket(db, id);
    if (!ticket) {
      return sendError(res, 404, 'CHAMADO_NAO_ENCONTRADO', 'Chamado não encontrado.');
    }

    db.prepare(`UPDATE chamados SET ${updates.join(', ')} WHERE id = ?`).run(...values, id);
    return res.status(200).json({
      sucesso: true,
      msg: 'Chamado atualizado com sucesso!',
      data: getTicket(db, id),
    });
  });

  app.use((req, res) => sendError(res, 404, 'ROTA_NAO_ENCONTRADA', 'Rota não encontrada.'));

  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }
    if (error?.type === 'entity.parse.failed') {
      return sendError(res, 400, 'JSON_INVALIDO', 'O corpo da requisição contém JSON inválido.');
    }
    console.error('Erro interno na API:', error);
    return sendError(res, 500, 'ERRO_INTERNO', 'Erro interno no servidor.');
  });

  return app;
}
