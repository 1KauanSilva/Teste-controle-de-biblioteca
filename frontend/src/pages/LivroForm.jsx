import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import Mensagem from '../components/Mensagem.jsx';

const VAZIO = { isbn: '', titulo: '', autores: '', editora: '', ano: '' };

export default function LivroForm() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navegar = useNavigate();
  const [form, setForm] = useState(VAZIO);
  const [erro, setErro] = useState(null);
  const [sucesso, setSucesso] = useState(null);
  const [buscandoIsbn, setBuscandoIsbn] = useState(false);

  useEffect(() => {
    if (!editando) return;
    api(`/livros/${id}`)
      .then((l) => setForm({ isbn: l.isbn, titulo: l.titulo, autores: l.autores, editora: l.editora || '', ano: l.ano ?? '' }))
      .catch(setErro);
  }, [id, editando]);

  const campo = (nome) => ({ value: form[nome], onChange: (e) => setForm({ ...form, [nome]: e.target.value }) });

  // Diferencial: preenche os campos a partir da Open Library
  async function buscarOpenLibrary() {
    setErro(null);
    setSucesso(null);
    setBuscandoIsbn(true);
    try {
      const d = await api(`/livros/openlibrary/${encodeURIComponent(form.isbn)}`);
      setForm({ ...form, ...d, ano: d.ano ?? '' });
      setSucesso('Dados encontrados na Open Library. Confira antes de salvar.');
    } catch (err) {
      setErro(err);
    } finally {
      setBuscandoIsbn(false);
    }
  }

  async function salvar(e) {
    e.preventDefault();
    setErro(null);
    const corpo = { ...form, ano: form.ano === '' ? null : form.ano, editora: form.editora || null };
    try {
      const livro = await api(editando ? `/livros/${id}` : '/livros', { metodo: editando ? 'PUT' : 'POST', corpo });
      navegar(`/livros/${livro.id}`);
    } catch (err) {
      setErro(err);
    }
  }

  return (
    <section className="estreito">
      <p><Link to={editando ? `/livros/${id}` : '/'}>← Voltar</Link></p>
      <h2>{editando ? 'Editar livro' : 'Novo livro'}</h2>
      <Mensagem erro={erro} sucesso={sucesso} />
      <form onSubmit={salvar} className="formulario">
        <label>
          ISBN
          <div className="linha-form">
            <input {...campo('isbn')} placeholder="978-85-..." />
            <button type="button" className="botao-secundario" onClick={buscarOpenLibrary} disabled={!form.isbn || buscandoIsbn}>
              {buscandoIsbn ? 'Buscando…' : 'Buscar na Open Library'}
            </button>
          </div>
        </label>
        <label>Título<input {...campo('titulo')} /></label>
        <label>Autores (separados por vírgula)<input {...campo('autores')} /></label>
        <label>Editora<input {...campo('editora')} /></label>
        <label>Ano<input type="number" {...campo('ano')} /></label>
        <button className="botao">Salvar</button>
      </form>
      {!editando && <p className="sutil">Depois de salvar, cadastre os exemplares físicos na página do livro.</p>}
    </section>
  );
}
