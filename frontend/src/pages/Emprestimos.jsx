import { useCallback, useEffect, useState } from 'react';
import { api, formatarData, formatarReais } from '../api.js';
import Mensagem from '../components/Mensagem.jsx';
import StatusEmprestimo from '../components/StatusEmprestimo.jsx';

const FILTROS = [['ativos', 'Ativos'], ['atrasados', 'Atrasados'], ['devolvidos', 'Devolvidos'], ['todos', 'Todos']];

export default function Emprestimos() {
  const [status, setStatus] = useState('ativos');
  const [lista, setLista] = useState([]);
  const [leitores, setLeitores] = useState([]);
  const [exemplares, setExemplares] = useState([]);
  const [novo, setNovo] = useState({ leitor_id: '', exemplar_id: '' });
  const [erro, setErro] = useState(null);
  const [sucesso, setSucesso] = useState(null);

  const carregar = useCallback(async () => {
    try {
      const [l, le, ex] = await Promise.all([
        api(`/emprestimos?status=${status}`),
        api('/leitores'),
        api('/exemplares?disponivel=true'),
      ]);
      setLista(l);
      setLeitores(le);
      setExemplares(ex);
    } catch (err) {
      setErro(err);
    }
  }, [status]);

  useEffect(() => { carregar(); }, [carregar]);

  async function executar(acao, mensagem) {
    setErro(null);
    setSucesso(null);
    try {
      const r = await acao();
      setSucesso(typeof mensagem === 'function' ? mensagem(r) : mensagem);
      await carregar();
      return true;
    } catch (err) {
      setErro(err);
      return false;
    }
  }

  const leitorSelecionado = leitores.find((l) => String(l.id) === String(novo.leitor_id));

  return (
    <section>
      <h2>Empréstimos</h2>

      <div className="cartao">
        <h3>Registrar empréstimo</h3>
        <form
          className="linha-form"
          onSubmit={(e) => {
            e.preventDefault();
            executar(
              () => api('/emprestimos', { metodo: 'POST', corpo: novo }),
              (r) => `Empréstimo registrado. Devolução prevista para ${formatarData(r.data_prevista)}.`,
            ).then((ok) => ok && setNovo({ leitor_id: '', exemplar_id: '' }));
          }}
        >
          <select value={novo.leitor_id} onChange={(e) => setNovo({ ...novo, leitor_id: e.target.value })}>
            <option value="">Selecione o leitor…</option>
            {leitores.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nome} — {l.ativos}/3 ativos{l.pode_emprestar ? '' : ' ⚠ bloqueado'}
              </option>
            ))}
          </select>
          <select value={novo.exemplar_id} onChange={(e) => setNovo({ ...novo, exemplar_id: e.target.value })}>
            <option value="">Selecione o exemplar disponível…</option>
            {exemplares.map((ex) => (
              <option key={ex.id} value={ex.id}>{ex.codigo} — {ex.titulo}</option>
            ))}
          </select>
          <button className="botao">Emprestar</button>
        </form>
        {leitorSelecionado && !leitorSelecionado.pode_emprestar && (
          <p className="aviso">⚠ {leitorSelecionado.motivo_bloqueio}</p>
        )}
      </div>

      <Mensagem erro={erro} sucesso={sucesso} aoFechar={() => { setErro(null); setSucesso(null); }} />

      <div className="abas">
        {FILTROS.map(([valor, rotulo]) => (
          <button key={valor} className={status === valor ? 'aba ativa' : 'aba'} onClick={() => setStatus(valor)}>{rotulo}</button>
        ))}
      </div>

      {lista.length === 0 ? (
        <p className="vazio">Nenhum empréstimo nesta lista.</p>
      ) : (
        <table className="tabela">
          <thead>
            <tr><th>Livro</th><th>Exemplar</th><th>Leitor</th><th>Emprestado</th><th>Prevista</th><th>Renov.</th><th>Situação</th><th>Ações</th></tr>
          </thead>
          <tbody>
            {lista.map((emp) => (
              <tr key={emp.id} className={emp.atrasado ? 'linha-atrasada' : ''}>
                <td>{emp.titulo}</td>
                <td className="mono">{emp.exemplar_codigo}</td>
                <td>{emp.leitor_nome}</td>
                <td>{formatarData(emp.data_emprestimo)}</td>
                <td>{formatarData(emp.data_prevista)}</td>
                <td>{emp.renovacoes}/2</td>
                <td><StatusEmprestimo emp={emp} /></td>
                <td className="acoes">
                  {!emp.data_devolucao && (
                    <>
                      <button
                        className="botao pequeno"
                        onClick={() => executar(
                          () => api(`/emprestimos/${emp.id}/devolucao`, { metodo: 'POST' }),
                          (r) => r.multa_centavos > 0
                            ? `Devolução registrada com multa de ${formatarReais(r.multa_centavos)}.`
                            : 'Devolução registrada, sem multa.',
                        )}
                      >Devolver</button>
                      <button
                        className="botao-secundario pequeno"
                        onClick={() => executar(
                          () => api(`/emprestimos/${emp.id}/renovacao`, { metodo: 'POST' }),
                          (r) => `Renovado até ${formatarData(r.data_prevista)}.`,
                        )}
                      >Renovar</button>
                    </>
                  )}
                  {emp.multa_em_aberto && (
                    <button
                      className="botao-secundario pequeno"
                      onClick={() => executar(() => api(`/emprestimos/${emp.id}/pagamento-multa`, { metodo: 'POST' }), 'Multa quitada.')}
                    >Quitar multa</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
