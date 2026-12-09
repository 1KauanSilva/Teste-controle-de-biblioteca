import { useEffect, useState } from 'react';
import { api, formatarReais } from '../api.js';
import Mensagem from '../components/Mensagem.jsx';

export default function Leitores() {
  const [leitores, setLeitores] = useState([]);
  const [erro, setErro] = useState(null);

  useEffect(() => { api('/leitores').then(setLeitores).catch(setErro); }, []);

  return (
    <section>
      <h2>Leitores</h2>
      <p className="sutil">Situação de cada leitor para novos empréstimos. Multas são quitadas na tela de Empréstimos (filtro "Devolvidos").</p>
      <Mensagem erro={erro} />
      <table className="tabela">
        <thead>
          <tr><th>Nome</th><th>E-mail</th><th>Ativos</th><th>Atrasados</th><th>Multa em aberto</th><th>Pode emprestar?</th></tr>
        </thead>
        <tbody>
          {leitores.map((l) => (
            <tr key={l.id}>
              <td>{l.nome}</td>
              <td>{l.email}</td>
              <td>{l.ativos}/3</td>
              <td>{l.atrasados > 0 ? <span className="selo selo-erro">{l.atrasados}</span> : 0}</td>
              <td>{l.multa_aberta_centavos > 0 ? <span className="selo selo-erro">{formatarReais(l.multa_aberta_centavos)}</span> : '—'}</td>
              <td>
                {l.pode_emprestar
                  ? <span className="selo selo-ok">Sim</span>
                  : <span className="selo selo-alerta" title={l.motivo_bloqueio}>Não — {l.motivo_bloqueio}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
