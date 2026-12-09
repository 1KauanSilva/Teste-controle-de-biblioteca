// Consultas compartilhadas sobre empréstimos e situação do leitor
import { query } from './db.js';
import { diasDeAtraso, estaAtrasado, MULTA_POR_DIA_CENTAVOS, motivoBloqueioEmprestimo } from './regras.js';

export const SELECT_EMPRESTIMO = `
  SELECT emp.*, ex.codigo AS exemplar_codigo, l.id AS livro_id, l.titulo, l.isbn,
         u.nome AS leitor_nome, u.email AS leitor_email
    FROM emprestimos emp
    JOIN exemplares ex ON ex.id = emp.exemplar_id
    JOIN livros l      ON l.id = ex.livro_id
    JOIN usuarios u    ON u.id = emp.leitor_id`;

// Acrescenta campos calculados (atraso e multa prevista) para o frontend exibir
export function enriquecer(emprestimo, dataHoje) {
  const atrasado = estaAtrasado(emprestimo, dataHoje);
  const dias = atrasado ? diasDeAtraso(emprestimo.data_prevista, dataHoje) : 0;
  return {
    ...emprestimo,
    atrasado,
    dias_atraso: dias,
    multa_prevista_centavos: dias * MULTA_POR_DIA_CENTAVOS,
    multa_em_aberto: emprestimo.multa_centavos > 0 && !emprestimo.multa_paga,
  };
}

// Conta empréstimos ativos, atrasados e multa em aberto de um leitor.
// Recebe um "executor" (pool ou cliente de transação).
export async function situacaoLeitor(leitorId, dataHoje, executor = { query }) {
  const { rows } = await executor.query(
    `SELECT
       COUNT(*) FILTER (WHERE data_devolucao IS NULL)::int                         AS ativos,
       COUNT(*) FILTER (WHERE data_devolucao IS NULL AND data_prevista < $2)::int   AS atrasados,
       COALESCE(SUM(multa_centavos) FILTER (WHERE NOT multa_paga), 0)::int          AS multa_aberta_centavos
     FROM emprestimos WHERE leitor_id = $1`,
    [leitorId, dataHoje],
  );
  const s = rows[0];
  const motivo = motivoBloqueioEmprestimo({
    ativos: s.ativos,
    atrasados: s.atrasados,
    multaAbertaCentavos: s.multa_aberta_centavos,
  });
  return { ...s, pode_emprestar: !motivo, motivo_bloqueio: motivo };
}
