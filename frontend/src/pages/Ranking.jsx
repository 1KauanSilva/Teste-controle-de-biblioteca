import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Mensagem from '../components/Mensagem.jsx';

export default function Ranking() {
  const [itens, setItens] = useState([]);
  const [erro, setErro] = useState(null);

  useEffect(() => { api('/relatorios/ranking').then(setItens).catch(setErro); }, []);
  const maximo = Math.max(1, ...itens.map((i) => i.total_emprestimos));

  return (
    <section className="estreito">
      <h2>Livros mais emprestados</h2>
      <Mensagem erro={erro} />
      {itens.length === 0 && !erro && <p className="vazio">Ainda não há empréstimos registrados.</p>}
      <ol className="ranking">
        {itens.map((l) => (
          <li key={l.id}>
            <div className="ranking-texto">
              <Link to={`/livros/${l.id}`}>{l.titulo}</Link>
              <small className="sutil">{l.autores}</small>
            </div>
            <div className="barra"><div style={{ width: `${(l.total_emprestimos / maximo) * 100}%` }} /></div>
            <strong>{l.total_emprestimos}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}
