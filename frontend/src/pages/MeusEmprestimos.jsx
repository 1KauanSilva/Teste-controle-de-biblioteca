import { useCallback, useEffect, useState } from 'react';
import { api, formatarData, formatarReais } from '../api.js';
import Mensagem from '../components/Mensagem.jsx';
import StatusEmprestimo from '../components/StatusEmprestimo.jsx';

export default function MeusEmprestimos() {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [sucesso, setSucesso] = useState(null);

  const carregar = useCallback(() => api('/emprestimos/meus').then(setDados).catch(setErro), []);
  useEffect(() => { carregar(); }, [carregar]);

  async function renovar(id) {
    setErro(null);
    setSucesso(null);
    try {
      const r = await api(`/emprestimos/${id}/renovacao`, { metodo: 'POST' });
      setSucesso(`Renovado! Nova data de devolução: ${formatarData(r.data_prevista)}.`);
      await carregar();
    } catch (err) {
      setErro(err);
    }
  }

  if (!dados) return <Mensagem erro={erro} />;
  const { situacao, emprestimos } = dados;
  const ativos = emprestimos.filter((e) => !e.data_devolucao);
  const historico = emprestimos.filter((e) => e.data_devolucao);

  return (
    <section>
      <h2>Meus empréstimos</h2>
      <div className="indicadores">
        <div className="indicador"><span>{situacao.ativos}/3</span>empréstimos ativos</div>
        <div className="indicador"><span>{formatarReais(situacao.multa_aberta_centavos)}</span>multa em aberto</div>
        <div className={`indicador ${situacao.pode_emprestar ? '' : 'indicador-alerta'}`}>
          <span>{situacao.pode_emprestar ? 'Liberado' : 'Bloqueado'}</span>
          {situacao.motivo_bloqueio || 'para novos empréstimos'}
        </div>
      </div>

      <Mensagem erro={erro} sucesso={sucesso} aoFechar={() => { setErro(null); setSucesso(null); }} />

      <h3>Em andamento</h3>
      {ativos.length === 0 ? <p className="vazio">Você não tem livros emprestados.</p> : (
        <table className="tabela">
          <thead><tr><th>Livro</th><th>Emprestado em</th><th>Devolver até</th><th>Renovações</th><th>Situação</th><th></th></tr></thead>
          <tbody>
            {ativos.map((e) => (
              <tr key={e.id} className={e.atrasado ? 'linha-atrasada' : ''}>
                <td>{e.titulo}</td>
                <td>{formatarData(e.data_emprestimo)}</td>
                <td><strong>{formatarData(e.data_prevista)}</strong></td>
                <td>{e.renovacoes}/2</td>
                <td><StatusEmprestimo emp={e} /></td>
                <td>
                  <button className="botao-secundario pequeno" onClick={() => renovar(e.id)}>Renovar +7 dias</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3>Histórico</h3>
      {historico.length === 0 ? <p className="vazio">Sem devoluções ainda.</p> : (
        <table className="tabela">
          <thead><tr><th>Livro</th><th>Emprestado em</th><th>Devolvido em</th><th>Situação</th></tr></thead>
          <tbody>
            {historico.map((e) => (
              <tr key={e.id}>
                <td>{e.titulo}</td>
                <td>{formatarData(e.data_emprestimo)}</td>
                <td>{formatarData(e.data_devolucao)}</td>
                <td><StatusEmprestimo emp={e} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
