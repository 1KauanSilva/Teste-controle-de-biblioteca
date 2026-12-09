import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, formatarData } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Mensagem from '../components/Mensagem.jsx';

const ROTULO = { disponivel: ['Disponível', 'selo-ok'], emprestado: ['Emprestado', 'selo-alerta'], inativo: ['Inativo', 'selo-neutro'] };

export default function LivroDetalhe() {
  const { id } = useParams();
  const { ehBibliotecario } = useAuth();
  const navegar = useNavigate();
  const [livro, setLivro] = useState(null);
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState(null);
  const [sucesso, setSucesso] = useState(null);

  const carregar = useCallback(() => api(`/livros/${id}`).then(setLivro).catch(setErro), [id]);
  useEffect(() => { carregar(); }, [carregar]);

  async function executar(acao, mensagem) {
    setErro(null);
    setSucesso(null);
    try {
      await acao();
      setSucesso(mensagem);
      await carregar();
    } catch (err) {
      setErro(err);
    }
  }

  async function excluirLivro() {
    if (!window.confirm(`Excluir "${livro.titulo}"?`)) return;
    try {
      await api(`/livros/${id}`, { metodo: 'DELETE' });
      navegar('/');
    } catch (err) {
      setErro(err);
    }
  }

  if (!livro) return <Mensagem erro={erro} />;

  return (
    <section>
      <p><Link to="/">← Voltar ao acervo</Link></p>
      <div className="cabecalho-pagina">
        <div>
          <h2>{livro.titulo}</h2>
          <p className="sutil">
            {livro.autores} · {livro.editora || 'Editora não informada'} · {livro.ano || 's/ ano'} · ISBN <span className="mono">{livro.isbn}</span>
          </p>
        </div>
        {ehBibliotecario && (
          <div className="acoes">
            <Link className="botao-secundario" to={`/livros/${id}/editar`}>Editar</Link>
            <button className="botao-perigo" onClick={excluirLivro}>Excluir</button>
          </div>
        )}
      </div>

      <Mensagem erro={erro} sucesso={sucesso} aoFechar={() => { setErro(null); setSucesso(null); }} />

      <h3>Exemplares ({livro.disponiveis} de {livro.total_exemplares} disponíveis)</h3>
      {livro.exemplares.length === 0 && <p className="vazio">Nenhum exemplar cadastrado.</p>}
      {livro.exemplares.length > 0 && (
        <table className="tabela">
          <thead>
            <tr><th>Código</th><th>Situação</th><th>Devolução prevista</th>{ehBibliotecario && <th>Ações</th>}</tr>
          </thead>
          <tbody>
            {livro.exemplares.map((ex) => (
              <tr key={ex.id}>
                <td className="mono">{ex.codigo}</td>
                <td><span className={`selo ${ROTULO[ex.situacao][1]}`}>{ROTULO[ex.situacao][0]}</span></td>
                <td>{ex.situacao === 'emprestado' ? formatarData(ex.data_prevista) : '—'}</td>
                {ehBibliotecario && (
                  <td className="acoes">
                    <button
                      className="botao-secundario pequeno"
                      onClick={() => executar(
                        () => api(`/exemplares/${ex.id}`, { metodo: 'PUT', corpo: { ativo: !ex.ativo } }),
                        ex.ativo ? 'Exemplar inativado.' : 'Exemplar reativado.',
                      )}
                    >
                      {ex.ativo ? 'Inativar' : 'Reativar'}
                    </button>
                    <button
                      className="botao-perigo pequeno"
                      onClick={() => window.confirm(`Excluir exemplar ${ex.codigo}?`) &&
                        executar(() => api(`/exemplares/${ex.id}`, { metodo: 'DELETE' }), 'Exemplar excluído.')}
                    >
                      Excluir
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {ehBibliotecario && (
        <form
          className="linha-form"
          onSubmit={(e) => {
            e.preventDefault();
            executar(async () => {
              await api(`/livros/${id}/exemplares`, { metodo: 'POST', corpo: { codigo } });
              setCodigo('');
            }, 'Exemplar adicionado.');
          }}
        >
          <input placeholder="Código do novo exemplar (ex.: L001-4)" value={codigo} onChange={(e) => setCodigo(e.target.value)} />
          <button className="botao">Adicionar exemplar</button>
        </form>
      )}
    </section>
  );
}
