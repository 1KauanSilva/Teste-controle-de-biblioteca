import { Router } from 'express';
import { query, transacao } from '../db.js';
import { HttpError, naoEncontrado } from '../erros.js';
import { somenteBibliotecario } from '../auth.js';
import { validar, idParam, emprestimoSchema, filtroEmprestimosSchema } from '../validacao.js';
import { hoje } from '../datas.js';
import { calcularDataPrevista, calcularMulta, avaliarRenovacao } from '../regras.js';
import { SELECT_EMPRESTIMO, enriquecer, situacaoLeitor } from '../situacao.js';
import { rota } from './util.js';

const router = Router();

// GET /api/emprestimos/meus  -> leitor vê os próprios empréstimos (ativos e histórico)
router.get('/meus', rota(async (req, res) => {
  const dataHoje = hoje();
  const { rows } = await query(
    `${SELECT_EMPRESTIMO} WHERE emp.leitor_id = $1
      ORDER BY (emp.data_devolucao IS NULL) DESC, emp.data_prevista DESC`,
    [req.usuario.id],
  );
  const situacao = await situacaoLeitor(req.usuario.id, dataHoje);
  res.json({ situacao, emprestimos: rows.map((e) => enriquecer(e, dataHoje)) });
}));

// GET /api/emprestimos?status=ativos|atrasados|devolvidos|todos&leitor_id=
router.get('/', somenteBibliotecario, validar(filtroEmprestimosSchema, 'query'), rota(async (req, res) => {
  const { status, leitor_id } = req.validado.query;
  const dataHoje = hoje();
  const condicoes = [];
  const params = [];
  if (status === 'ativos') condicoes.push('emp.data_devolucao IS NULL');
  if (status === 'devolvidos') condicoes.push('emp.data_devolucao IS NOT NULL');
  if (status === 'atrasados') {
    params.push(dataHoje);
    condicoes.push(`emp.data_devolucao IS NULL AND emp.data_prevista < $${params.length}`);
  }
  if (leitor_id) {
    params.push(leitor_id);
    condicoes.push(`emp.leitor_id = $${params.length}`);
  }
  const { rows } = await query(
    `${SELECT_EMPRESTIMO} ${condicoes.length ? 'WHERE ' + condicoes.join(' AND ') : ''}
      ORDER BY emp.data_prevista ASC, emp.id`,
    params,
  );
  res.json(rows.map((e) => enriquecer(e, dataHoje)));
}));

// POST /api/emprestimos  { leitor_id, exemplar_id }  -> bibliotecário registra empréstimo
router.post('/', somenteBibliotecario, validar(emprestimoSchema), rota(async (req, res) => {
  const { leitor_id, exemplar_id } = req.validado.body;
  const dataHoje = hoje();

  const id = await transacao(async (c) => {
    // Trava o leitor para que dois empréstimos simultâneos não furem o limite de 3
    const leitor = await c.query('SELECT id, perfil FROM usuarios WHERE id = $1 FOR UPDATE', [leitor_id]);
    if (!leitor.rows[0]) throw naoEncontrado('Leitor');
    if (leitor.rows[0].perfil !== 'leitor') throw new HttpError(422, 'Empréstimos só podem ser feitos para leitores.');

    const exemplar = await c.query('SELECT id, ativo FROM exemplares WHERE id = $1 FOR UPDATE', [exemplar_id]);
    if (!exemplar.rows[0]) throw naoEncontrado('Exemplar');
    if (!exemplar.rows[0].ativo) throw new HttpError(422, 'Exemplar inativo não pode ser emprestado.');

    const emUso = await c.query(
      'SELECT 1 FROM emprestimos WHERE exemplar_id = $1 AND data_devolucao IS NULL',
      [exemplar_id],
    );
    if (emUso.rowCount) throw new HttpError(409, 'Este exemplar já está emprestado.');

    const situacao = await situacaoLeitor(leitor_id, dataHoje, c);
    if (!situacao.pode_emprestar) throw new HttpError(422, situacao.motivo_bloqueio);

    const { rows } = await c.query(
      `INSERT INTO emprestimos (exemplar_id, leitor_id, bibliotecario_id, data_emprestimo, data_prevista)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [exemplar_id, leitor_id, req.usuario.id, dataHoje, calcularDataPrevista(dataHoje)],
    );
    return rows[0].id;
  });

  res.status(201).json(await buscar(id));
}));

// POST /api/emprestimos/:id/devolucao  -> registra devolução e calcula multa
router.post('/:id/devolucao', somenteBibliotecario, validar(idParam, 'params'), rota(async (req, res) => {
  const { id } = req.validado.params;
  const dataHoje = hoje();
  await transacao(async (c) => {
    const { rows } = await c.query('SELECT * FROM emprestimos WHERE id = $1 FOR UPDATE', [id]);
    const emp = rows[0];
    if (!emp) throw naoEncontrado('Empréstimo');
    if (emp.data_devolucao) throw new HttpError(422, 'Este empréstimo já foi devolvido.');
    await c.query(
      'UPDATE emprestimos SET data_devolucao = $1, multa_centavos = $2 WHERE id = $3',
      [dataHoje, calcularMulta(emp.data_prevista, dataHoje), id],
    );
  });
  res.json(await buscar(id));
}));

// POST /api/emprestimos/:id/renovacao  -> leitor (dono) ou bibliotecário
router.post('/:id/renovacao', validar(idParam, 'params'), rota(async (req, res) => {
  const { id } = req.validado.params;
  const dataHoje = hoje();
  await transacao(async (c) => {
    const { rows } = await c.query('SELECT * FROM emprestimos WHERE id = $1 FOR UPDATE', [id]);
    const emp = rows[0];
    // Leitor não descobre empréstimos de outras pessoas: responde 404
    if (!emp || (req.usuario.perfil === 'leitor' && emp.leitor_id !== req.usuario.id))
      throw naoEncontrado('Empréstimo');
    const resultado = avaliarRenovacao(emp, dataHoje);
    if (!resultado.permitido) throw new HttpError(422, resultado.motivo);
    await c.query(
      'UPDATE emprestimos SET data_prevista = $1, renovacoes = renovacoes + 1 WHERE id = $2',
      [resultado.novaDataPrevista, id],
    );
  });
  res.json(await buscar(id));
}));

// POST /api/emprestimos/:id/pagamento-multa  -> bibliotecário quita a multa
router.post('/:id/pagamento-multa', somenteBibliotecario, validar(idParam, 'params'), rota(async (req, res) => {
  const { id } = req.validado.params;
  const { rows } = await query('SELECT * FROM emprestimos WHERE id = $1', [id]);
  const emp = rows[0];
  if (!emp) throw naoEncontrado('Empréstimo');
  if (emp.multa_centavos === 0) throw new HttpError(422, 'Este empréstimo não tem multa.');
  if (emp.multa_paga) throw new HttpError(422, 'A multa deste empréstimo já foi paga.');
  await query('UPDATE emprestimos SET multa_paga = TRUE WHERE id = $1', [id]);
  res.json(await buscar(id));
}));

async function buscar(id) {
  const { rows } = await query(`${SELECT_EMPRESTIMO} WHERE emp.id = $1`, [id]);
  return enriquecer(rows[0], hoje());
}

export default router;
