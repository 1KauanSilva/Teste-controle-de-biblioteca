import { formatarReais } from '../api.js';

// Selo visual com a situação do empréstimo
export default function StatusEmprestimo({ emp }) {
  if (emp.data_devolucao) {
    if (emp.multa_em_aberto) return <span className="selo selo-erro">Devolvido · multa {formatarReais(emp.multa_centavos)} em aberto</span>;
    if (emp.multa_centavos > 0) return <span className="selo selo-neutro">Devolvido · multa paga</span>;
    return <span className="selo selo-neutro">Devolvido</span>;
  }
  if (emp.atrasado)
    return (
      <span className="selo selo-erro">
        Atrasado {emp.dias_atraso} {emp.dias_atraso === 1 ? 'dia' : 'dias'} · {formatarReais(emp.multa_prevista_centavos)}
      </span>
    );
  return <span className="selo selo-ok">Em dia</span>;
}
