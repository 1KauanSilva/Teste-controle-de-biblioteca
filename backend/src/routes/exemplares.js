import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { HttpError, naoEncontrado } from '../erros.js';
import { somenteBibliotecario } from '../auth.js';
import { validar, idParam, exemplarAtualizacaoSchema } from '../validacao.js';
import { rota } from './util.js';

const router = Router();
router.use(somenteBibliotecario);

// GET /api/exemplares?disponivel=true&busca=  -> usado na tela de novo empréstimo
router.get(
  '/',
  validar(z.object({ disponivel: z.enum(['true', 'false']).optional(), busca: z.string().trim().max(100).optional() }), 'query'),
  rota(async (req, res) => {
    const { disponivel, busca } = req.validado.query;
    const condicoes = [];
    const params = [];
    if (disponivel === 'true') condicoes.push('e.ativo AND emp.id IS NULL');
    if (busca) {
      params.push(`%${busca}%`);
      condicoes.push(`(e.codigo ILIKE $${params.length} OR l.titulo ILIKE $${params.length})`);
    }
    const { rows } = await query(
      `SELECT e.id, e.codigo, e.ativo, l.id AS livro_id, l.titulo, l.isbn,
              (emp.id IS NOT NULL) AS emprestado
         FROM exemplares e
         JOIN livros l ON l.id = e.livro_id
         LEFT JOIN emprestimos emp ON emp.exemplar_id = e.id AND emp.data_devolucao IS NULL
        ${condicoes.length ? 'WHERE ' + condicoes.join(' AND ') : ''}
        ORDER BY l.titulo, e.codigo`,
      params,
    );
    res.json(rows);
  }),
);

// PUT /api/exemplares/:id  { codigo?, ativo? }  -> editar código ou inativar/reativar
router.put('/:id', validar(idParam, 'params'), validar(exemplarAtualizacaoSchema), rota(async (req, res) => {
  const { id } = req.validado.params;
  const { codigo, ativo } = req.validado.body;
  const atual = await query(
    `SELECT e.*, emp.id AS emprestimo_id FROM exemplares e
       LEFT JOIN emprestimos emp ON emp.exemplar_id = e.id AND emp.data_devolucao IS NULL
      WHERE e.id = $1`,
    [id],
  );
  if (!atual.rows[0]) throw naoEncontrado('Exemplar');
  if (ativo === false && atual.rows[0].emprestimo_id)
    throw new HttpError(409, 'Exemplar emprestado não pode ser inativado. Registre a devolução primeiro.');
  if (codigo) {
    const dup = await query('SELECT 1 FROM exemplares WHERE codigo = $1 AND id <> $2', [codigo, id]);
    if (dup.rowCount) throw new HttpError(409, 'Já existe um exemplar com esse código.');
  }
  const { rows } = await query(
    'UPDATE exemplares SET codigo = COALESCE($1, codigo), ativo = COALESCE($2, ativo) WHERE id = $3 RETURNING *',
    [codigo ?? null, ativo ?? null, id],
  );
  res.json(rows[0]);
}));

// Exemplar com histórico não pode ser excluído, só inativado
router.delete('/:id', validar(idParam, 'params'), rota(async (req, res) => {
  const { id } = req.validado.params;
  const existe = await query('SELECT 1 FROM exemplares WHERE id = $1', [id]);
  if (!existe.rowCount) throw naoEncontrado('Exemplar');
  const historico = await query('SELECT 1 FROM emprestimos WHERE exemplar_id = $1 LIMIT 1', [id]);
  if (historico.rowCount)
    throw new HttpError(409, 'Exemplar com histórico de empréstimos não pode ser excluído, apenas inativado.');
  await query('DELETE FROM exemplares WHERE id = $1', [id]);
  res.status(204).end();
}));

export default router;
