import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createDatabase } from '../src/db.js';

let db;
let app;
let triageResults;

beforeEach(() => {
  db = createDatabase(':memory:');
  triageResults = [];
  app = createApp(db, async () => {
    const result = triageResults.shift();
    if (result instanceof Error) {
      throw result;
    }
    return result ?? 'BAIXO';
  });
});

afterEach(() => {
  db.close();
});

test('login accepts the seeded users and rejects invalid credentials', async () => {
  const admin = await request(app)
    .post('/api/login')
    .send({ nome: 'adm', senha: '1234' });
  assert.equal(admin.status, 200);
  assert.deepEqual(admin.body.data, { tipo_usuario: 'adm' });

  const regular = await request(app)
    .post('/api/login')
    .send({ nome: 'usuário', senha: '1234' });
  assert.equal(regular.status, 200);
  assert.deepEqual(regular.body.data, { tipo_usuario: 'comum' });

  const invalid = await request(app)
    .post('/api/login')
    .send({ nome: 'adm', senha: 'incorreta' });
  assert.equal(invalid.status, 404);
  assert.equal(invalid.body.sucesso, false);
  assert.ok(invalid.body.erro);
  assert.ok(invalid.body.msg);

  const missing = await request(app).post('/api/login').send({ nome: 'adm' });
  assert.equal(missing.status, 400);
});

test('common users create tickets classified by the triage service', async () => {
  triageResults.push('ALTO');
  const response = await request(app)
    .post('/api/chamados')
    .send({ tipo_usuario: 'comum', descricao: '  Sistema indisponível  ' });

  assert.equal(response.status, 201);
  assert.deepEqual(response.body.data, {
    id: 1,
    descricao: 'Sistema indisponível',
    nivel_prioridade: 'ALTO',
    status: 'PENDENTE',
  });
});

test('a triage failure still saves the ticket with pending priority', async () => {
  const originalError = console.error;
  console.error = () => {};
  try {
    triageResults.push(new Error('Gemini indisponível'));
    const response = await request(app)
      .post('/api/chamados')
      .send({ tipo_usuario: 'comum', descricao: 'Não consigo acessar o sistema' });

    assert.equal(response.status, 201);
    assert.equal(response.body.data.nivel_prioridade, 'PENDENTE');
    assert.equal(response.body.data.status, 'PENDENTE');
  } finally {
    console.error = originalError;
  }
});

test('ticket creation validates user type and non-empty descriptions', async () => {
  const admin = await request(app)
    .post('/api/chamados')
    .send({ tipo_usuario: 'adm', descricao: 'Solicitação' });
  assert.equal(admin.status, 403);

  const invalidUser = await request(app)
    .post('/api/chamados')
    .send({ tipo_usuario: 'visitante', descricao: 'Solicitação' });
  assert.equal(invalidUser.status, 400);

  const blank = await request(app)
    .post('/api/chamados')
    .send({ tipo_usuario: 'comum', descricao: '  ' });
  assert.equal(blank.status, 400);
});

test('admins can list tickets in descending order and filter by both fields', async () => {
  triageResults.push('BAIXO', 'ALTO');
  await request(app).post('/api/chamados').send({
    tipo_usuario: 'comum',
    descricao: 'Dúvida de uso',
  });
  await request(app).post('/api/chamados').send({
    tipo_usuario: 'comum',
    descricao: 'Sistema parado',
  });
  await request(app).patch('/api/chamados/1').send({
    tipo_usuario: 'adm',
    status: 'RESOLVIDO',
  });

  const all = await request(app)
    .get('/api/chamados')
    .set('x-tipo-usuario', 'adm');
  assert.equal(all.status, 200);
  assert.deepEqual(all.body.data.map(({ id }) => id), [2, 1]);

  const filtered = await request(app)
    .get('/api/chamados')
    .set('x-tipo-usuario', 'adm')
    .query({ status: 'PENDENTE', nivel_prioridade: 'ALTO' });
  assert.equal(filtered.status, 200);
  assert.deepEqual(filtered.body.data.map(({ id }) => id), [2]);

  const noMatches = await request(app)
    .get('/api/chamados')
    .set('x-tipo-usuario', 'adm')
    .query({ status: 'RESOLVIDO', nivel_prioridade: 'ALTO' });
  assert.deepEqual(noMatches.body.data, []);
});

test('listing enforces admin access and validates filters', async () => {
  const missingHeader = await request(app).get('/api/chamados');
  assert.equal(missingHeader.status, 400);

  const common = await request(app)
    .get('/api/chamados')
    .set('x-tipo-usuario', 'comum');
  assert.equal(common.status, 403);

  const invalidFilter = await request(app)
    .get('/api/chamados')
    .set('x-tipo-usuario', 'adm')
    .query({ status: 'ABERTO' });
  assert.equal(invalidFilter.status, 400);
});

test('admins update ticket status and priority and receive 404 for missing ids', async () => {
  await request(app).post('/api/chamados').send({
    tipo_usuario: 'comum',
    descricao: 'Erro na tela',
  });

  const updated = await request(app)
    .patch('/api/chamados/1')
    .send({ tipo_usuario: 'adm', status: 'RESOLVIDO', nivel_prioridade: 'MEDIO' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.status, 'RESOLVIDO');
  assert.equal(updated.body.data.nivel_prioridade, 'MEDIO');

  const missing = await request(app)
    .patch('/api/chamados/999')
    .send({ tipo_usuario: 'adm', status: 'RESOLVIDO' });
  assert.equal(missing.status, 404);
});

test('ticket edits reject unauthorized users, invalid values, and empty updates', async () => {
  const common = await request(app)
    .patch('/api/chamados/1')
    .send({ tipo_usuario: 'comum', status: 'RESOLVIDO' });
  assert.equal(common.status, 403);

  const empty = await request(app)
    .patch('/api/chamados/1')
    .send({ tipo_usuario: 'adm' });
  assert.equal(empty.status, 400);

  const invalidStatus = await request(app)
    .patch('/api/chamados/1')
    .send({ tipo_usuario: 'adm', status: 'ABERTO' });
  assert.equal(invalidStatus.status, 400);
});

test('unknown routes and malformed JSON return the unified error format', async () => {
  const unknown = await request(app).get('/api/inexistente');
  assert.equal(unknown.status, 404);
  assert.deepEqual(Object.keys(unknown.body).sort(), ['erro', 'msg', 'sucesso']);

  const malformed = await request(app)
    .post('/api/login')
    .set('content-type', 'application/json')
    .send('{"nome":');
  assert.equal(malformed.status, 400);
  assert.deepEqual(Object.keys(malformed.body).sort(), ['erro', 'msg', 'sucesso']);
});
