import { Router } from 'express';
import { z } from 'zod';
import { query, transacao } from '../db.js';
import { HttpError, naoEncontrado } from '../erros.js';
import { somenteBibliotecario } from '../auth.js';
import { validar, livroSchema, exemplarSchema, idParam, isbn } from '../validacao.js';
import { rota } from './util.js';

const router = Router();

// Total de exemplares ativos e quantos estão disponíveis (sem empréstimo em aberto)
const SELECT_LIVRO = `
  SELECT l.*,
         COUNT(e.id) FILTER (WHERE e.ativo)::int                     AS total_exemplares,
         COUNT(e.id) FILTER (WHERE e.ativo AND emp.id IS NULL)::int  AS disponiveis
    FROM livros l
    LEFT JOIN exemplares e    ON e.livro_id = l.id
    LEFT JOIN emprestimos emp ON emp.exemplar_id = e.id AND emp.data_devolucao IS NULL`;

// GET /api/livros?busca=texto  -> busca por título, autor ou ISBN
router.get('/', validar(z.object({ busca: z.string().trim().max(100).optional() }), 'query'), rota(async (req, res) => {
  const busca = req.validado.query.busca;
  const params = [];
  let where = '';
  if (busca) {
    params.push(`%${busca}%`, `%${busca.replace(/[-\s]/g, '')}%`);
    where = 'WHERE l.titulo ILIKE $1 OR l.autores ILIKE $1 OR l.isbn ILIKE $2';
  }
  const { rows } = await query(`${SELECT_LIVRO} ${where} GROUP BY l.id ORDER BY l.titulo`, params);
  res.json(rows);
}));

// Diferencial: busca dados do livro pelo ISBN na API pública da Open Library
router.get('/openlibrary/:isbn', somenteBibliotecario, validar(z.object({ isbn }), 'params'), rota(async (req, res) => {
  const codigo = req.validado.params.isbn;
  let dados;
  try {
    const resposta = await fetch(
      `https://openlibrary.org/api/books?bibkeys=ISBN:${codigo}&format=json&jscmd=data`,
      { signal: AbortSignal.timeout(8000) },
    );
    dados = (await resposta.json())[`ISBN:${codigo}`];
  } catch {
    throw new HttpError(502, 'Não foi possível consultar a Open Library agora. Preencha os dados manualmente.');
  }
  if (!dados) throw new HttpError(404, 'ISBN não encontrado na Open Library.');
  const ano = Number((dados.publish_date || '').match(/\d{4}/)?.[0]) || null;
  res.json({
    isbn: codigo,
    titulo: dados.title || '',
    autores: (dados.authors || []).map((a) => a.name).join(', '),
    editora: dados.publishers?.[0]?.name || '',
    ano,
  });
}));

router.get('/:id', validar(idParam, 'params'), rota(async (req, res) => {
  const { id } = req.validado.params;
  const { rows } = await query(`${SELECT_LIVRO} WHERE l.id = $1 GROUP BY l.id`, [id]);
  if (!rows[0]) throw naoEncontrado('Livro');
  const exemplares = await query(
    `SELECT e.id, e.codigo, e.ativo,
            emp.id AS emprestimo_id, emp.data_prevista,
            CASE WHEN NOT e.ativo THEN 'inativo'
                 WHEN emp.id IS NOT NULL THEN 'emprestado'
                 ELSE 'disponivel' END AS situacao
       FROM exemplares e
       LEFT JOIN emprestimos emp ON emp.exemplar_id = e.id AND emp.data_devolucao IS NULL
      WHERE e.livro_id = $1
      ORDER BY e.codigo`,
    [id],
  );
  res.json({ ...rows[0], exemplares: exemplares.rows });
}));

router.post('/', somenteBibliotecario, validar(livroSchema), rota(async (req, res) => {
  const l = req.validado.body;
  const existe = await query('SELECT 1 FROM livros WHERE isbn = $1', [l.isbn]);
  if (existe.rowCount) throw new HttpError(409, 'Já existe um livro cadastrado com esse ISBN.');
  const { rows } = await query(
    `INSERT INTO livros (isbn, titulo, autores, editora, ano) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [l.isbn, l.titulo, l.autores, l.editora, l.ano ?? null],
  );
  res.status(201).json(rows[0]);
}));

router.put('/:id', somenteBibliotecario, validar(idParam, 'params'), validar(livroSchema), rota(async (req, res) => {
  const { id } = req.validado.params;
  const l = req.validado.body;
  const duplicado = await query('SELECT 1 FROM livros WHERE isbn = $1 AND id <> $2', [l.isbn, id]);
  if (duplicado.rowCount) throw new HttpError(409, 'Já existe outro livro com esse ISBN.');
  const { rows } = await query(
    `UPDATE livros SET isbn=$1, titulo=$2, autores=$3, editora=$4, ano=$5 WHERE id=$6 RETURNING *`,
    [l.isbn, l.titulo, l.autores, l.editora, l.ano ?? null, id],
  );
  if (!rows[0]) throw naoEncontrado('Livro');
  res.json(rows[0]);
}));

// Livro com histórico de empréstimos não pode ser excluído (preserva o histórico)
router.delete('/:id', somenteBibliotecario, validar(idParam, 'params'), rota(async (req, res) => {
  const { id } = req.validado.params;
  const livro = await query('SELECT 1 FROM livros WHERE id = $1', [id]);
  if (!livro.rowCount) throw naoEncontrado('Livro');
  const historico = await query(
    `SELECT 1 FROM emprestimos emp JOIN exemplares e ON e.id = emp.exemplar_id WHERE e.livro_id = $1 LIMIT 1`,
    [id],
  );
  if (historico.rowCount)
    throw new HttpError(409, 'Livro com histórico de empréstimos não pode ser excluído. Inative os exemplares.');
  await query('DELETE FROM livros WHERE id = $1', [id]);
  res.status(204).end();
}));

// POST /api/livros/:id/exemplares  -> adiciona um exemplar físico
router.post('/:id/exemplares', somenteBibliotecario, validar(idParam, 'params'), validar(exemplarSchema), rota(async (req, res) => {
  const { id } = req.validado.params;
  const { codigo } = req.validado.body;
  const exemplar = await transacao(async (c) => {
    const livro = await c.query('SELECT 1 FROM livros WHERE id = $1', [id]);
    if (!livro.rowCount) throw naoEncontrado('Livro');
    const dup = await c.query('SELECT 1 FROM exemplares WHERE codigo = $1', [codigo]);
    if (dup.rowCount) throw new HttpError(409, 'Já existe um exemplar com esse código.');
    const { rows } = await c.query(
      'INSERT INTO exemplares (livro_id, codigo) VALUES ($1, $2) RETURNING *',
      [id, codigo],
    );
    return rows[0];
  });
  res.status(201).json(exemplar);
}));

export default router;
