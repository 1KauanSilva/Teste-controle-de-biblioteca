// Testes HTTP da API: autenticação, permissões e validação.
// Todos os casos são barrados antes de chegar ao banco, então rodam sem PostgreSQL.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { criarApp } from '../src/app.js';
import { gerarToken } from '../src/auth.js';

const app = criarApp();
const tokenLeitor = gerarToken({ id: 99, nome: 'Leitor Teste', perfil: 'leitor' });
const tokenBib = gerarToken({ id: 1, nome: 'Bib Teste', perfil: 'bibliotecario' });

test('GET /api/health responde ok', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: 'ok' });
});

test('rotas protegidas exigem login (401)', async () => {
  const res = await request(app).get('/api/livros');
  assert.equal(res.status, 401);
  assert.ok(res.body.erro);
});

test('token inválido é rejeitado (401)', async () => {
  const res = await request(app).get('/api/livros').set('Authorization', 'Bearer token-falso');
  assert.equal(res.status, 401);
});

test('login com e-mail inválido retorna 400 com detalhes do campo', async () => {
  const res = await request(app).post('/api/auth/login').send({ email: 'nao-e-email', senha: '' });
  assert.equal(res.status, 400);
  const campos = res.body.detalhes.map((d) => d.campo);
  assert.ok(campos.includes('email'));
  assert.ok(campos.includes('senha'));
});

test('leitor não pode cadastrar livro (403)', async () => {
  const res = await request(app)
    .post('/api/livros')
    .set('Authorization', `Bearer ${tokenLeitor}`)
    .send({ isbn: '9780132350884', titulo: 'Clean Code', autores: 'Robert C. Martin' });
  assert.equal(res.status, 403);
});

test('leitor não pode registrar empréstimo (403)', async () => {
  const res = await request(app)
    .post('/api/emprestimos')
    .set('Authorization', `Bearer ${tokenLeitor}`)
    .send({ leitor_id: 2, exemplar_id: 1 });
  assert.equal(res.status, 403);
});

test('cadastro de livro com ISBN inválido retorna 400', async () => {
  const res = await request(app)
    .post('/api/livros')
    .set('Authorization', `Bearer ${tokenBib}`)
    .send({ isbn: '123', titulo: 'X', autores: 'Y' });
  assert.equal(res.status, 400);
  assert.equal(res.body.detalhes[0].campo, 'isbn');
});

test('empréstimo sem leitor e exemplar retorna 400', async () => {
  const res = await request(app).post('/api/emprestimos').set('Authorization', `Bearer ${tokenBib}`).send({});
  assert.equal(res.status, 400);
});

test('JSON malformado retorna 400', async () => {
  const res = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{"email": ');
  assert.equal(res.status, 400);
});

test('rota inexistente retorna 404', async () => {
  const res = await request(app).get('/api/nao-existe');
  assert.equal(res.status, 404);
});
