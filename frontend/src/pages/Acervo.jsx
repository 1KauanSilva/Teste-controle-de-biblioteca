import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Mensagem from '../components/Mensagem.jsx';

export default function Acervo() {
  const { ehBibliotecario } = useAuth();
  const [busca, setBusca] = useState('');
  const [livros, setLivros] = useState([]);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(true);

  // Busca com pequeno atraso enquanto o usuário digita
  useEffect(() => {
    const t = setTimeout(() => {
      setCarregando(true);
      api(`/livros${busca ? `?busca=${encodeURIComponent(busca)}` : ''}`)
        .then((d) => { setLivros(d); setErro(null); })
        .catch(setErro)
        .finally(() => setCarregando(false));
    }, 250);
    return () => clearTimeout(t);
  }, [busca]);

  return (
    <section>
      <div className="cabecalho-pagina">
        <h2>Acervo</h2>
        {ehBibliotecario && <Link className="botao" to="/livros/novo">+ Novo livro</Link>}
      </div>
      <input
        className="busca"
        placeholder="Buscar por título, autor ou ISBN…"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        autoFocus
      />
      <Mensagem erro={erro} />
      {!carregando && livros.length === 0 && !erro && <p className="vazio">Nenhum livro encontrado.</p>}
      {livros.length > 0 && (
        <table className="tabela">
          <thead>
            <tr><th>Título</th><th>Autores</th><th>ISBN</th><th>Ano</th><th>Disponibilidade</th></tr>
          </thead>
          <tbody>
            {livros.map((l) => (
              <tr key={l.id}>
                <td><Link to={`/livros/${l.id}`}>{l.titulo}</Link></td>
                <td>{l.autores}</td>
                <td className="mono">{l.isbn}</td>
                <td>{l.ano || '—'}</td>
                <td>
                  {l.total_exemplares === 0 ? (
                    <span className="selo selo-neutro">Sem exemplares</span>
                  ) : l.disponiveis > 0 ? (
                    <span className="selo selo-ok">{l.disponiveis} de {l.total_exemplares} disponível(is)</span>
                  ) : (
                    <span className="selo selo-alerta">Todos emprestados</span>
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
