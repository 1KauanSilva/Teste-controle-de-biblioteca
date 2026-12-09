import { useEffect, useState } from 'react';
import { api, formatarData, formatarReais } from '../api.js';
import Mensagem from '../components/Mensagem.jsx';

export default function Atrasos() {
  const [rel, setRel] = useState(null);
  const [erro, setErro] = useState(null);

  useEffect(() => { api('/relatorios/atrasos').then(setRel).catch(setErro); }, []);

  return (
    <section>
      <h2>Relatório de empréstimos em atraso</h2>
      <Mensagem erro={erro} />
      {rel && (
        <>
          <div className="indicadores">
            <div className="indicador"><span>{rel.total}</span>empréstimos atrasados</div>
            <div className="indicador"><span>{formatarReais(rel.multa_prevista_total_centavos)}</span>em multas se devolvidos hoje</div>
            <div className="indicador"><span>{formatarData(rel.data_referencia)}</span>data de referência</div>
          </div>
          {rel.itens.length === 0 ? (
            <p className="vazio">Nenhum empréstimo em atraso. 🎉</p>
          ) : (
            <table className="tabela">
              <thead>
                <tr><th>Leitor</th><th>Contato</th><th>Livro</th><th>Exemplar</th><th>Prevista</th><th>Dias de atraso</th><th>Multa até hoje</th></tr>
              </thead>
              <tbody>
                {rel.itens.map((e) => (
                  <tr key={e.id} className="linha-atrasada">
                    <td>{e.leitor_nome}</td>
                    <td>{e.leitor_email}</td>
                    <td>{e.titulo}</td>
                    <td className="mono">{e.exemplar_codigo}</td>
                    <td>{formatarData(e.data_prevista)}</td>
                    <td>{e.dias_atraso}</td>
                    <td>{formatarReais(e.multa_prevista_centavos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}
