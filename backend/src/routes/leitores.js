import { Router } from 'express';
import { query } from '../db.js';
import { somenteBibliotecario } from '../auth.js';
import { hoje } from '../datas.js';
import { motivoBloqueioEmprestimo } from '../regras.js';
import { rota } from './util.js';

const router = Router();
router.use(somenteBibliotecario);

// GET /api/leitores  -> lista leitores com a situação (ativos, atrasos, multa, pode emprestar)
router.get('/', rota(async (_req, res) => {
  const { rows } = await query(
    `SELECT u.id, u.nome, u.email,
            COUNT(emp.id) FILTER (WHERE emp.data_devolucao IS NULL)::int                        AS ativos,
            COUNT(emp.id) FILTER (WHERE emp.data_devolucao IS NULL AND emp.data_prevista < $1)::int AS atrasados,
            COALESCE(SUM(emp.multa_centavos) FILTER (WHERE NOT emp.multa_paga), 0)::int           AS multa_aberta_centavos
       FROM usuarios u
       LEFT JOIN emprestimos emp ON emp.leitor_id = u.id
      WHERE u.perfil = 'leitor'
      GROUP BY u.id
      ORDER BY u.nome`,
    [hoje()],
  );
  res.json(
    rows.map((l) => {
      const motivo = motivoBloqueioEmprestimo({
        ativos: l.ativos,
        atrasados: l.atrasados,
        multaAbertaCentavos: l.multa_aberta_centavos,
      });
      return { ...l, pode_emprestar: !motivo, motivo_bloqueio: motivo };
    }),
  );
}));

export default router;
