import { Router } from 'express';
import { query } from '../db.js';
import { somenteBibliotecario } from '../auth.js';
import { hoje } from '../datas.js';
import { SELECT_EMPRESTIMO, enriquecer } from '../situacao.js';
import { rota } from './util.js';

const router = Router();

// GET /api/relatorios/atrasos  -> empréstimos em aberto com prazo vencido
router.get('/atrasos', somenteBibliotecario, rota(async (_req, res) => {
  const dataHoje = hoje();
  const { rows } = await query(
    `${SELECT_EMPRESTIMO} WHERE emp.data_devolucao IS NULL AND emp.data_prevista < $1
      ORDER BY emp.data_prevista ASC`,
    [dataHoje],
  );
  const itens = rows.map((e) => enriquecer(e, dataHoje));
  res.json({
    data_referencia: dataHoje,
    total: itens.length,
    multa_prevista_total_centavos: itens.reduce((s, e) => s + e.multa_prevista_centavos, 0),
    itens,
  });
}));

// GET /api/relatorios/ranking  -> diferencial: livros mais emprestados
router.get('/ranking', rota(async (_req, res) => {
  const { rows } = await query(
    `SELECT l.id, l.titulo, l.autores, COUNT(emp.id)::int AS total_emprestimos
       FROM livros l
       JOIN exemplares e    ON e.livro_id = l.id
       JOIN emprestimos emp ON emp.exemplar_id = e.id
      GROUP BY l.id
      ORDER BY total_emprestimos DESC, l.titulo
      LIMIT 10`,
  );
  res.json(rows);
}));

export default router;
