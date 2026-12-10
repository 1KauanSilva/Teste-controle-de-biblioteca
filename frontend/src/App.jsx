import { Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Login from './pages/Login.jsx';
import Cadastro from './pages/Cadastro.jsx';
import Acervo from './pages/Acervo.jsx';
import LivroDetalhe from './pages/LivroDetalhe.jsx';
import LivroForm from './pages/LivroForm.jsx';
import Emprestimos from './pages/Emprestimos.jsx';
import Leitores from './pages/Leitores.jsx';
import Atrasos from './pages/Atrasos.jsx';
import MeusEmprestimos from './pages/MeusEmprestimos.jsx';
import Ranking from './pages/Ranking.jsx';

function Protegida({ children, somenteBibliotecario }) {
  const { usuario, ehBibliotecario } = useAuth();
  if (!usuario) return <Navigate to="/login" replace />;
  if (somenteBibliotecario && !ehBibliotecario) return <Navigate to="/" replace />;
  return children;
}

function Topo() {
  const { usuario, ehBibliotecario, sair } = useAuth();
  const navegar = useNavigate();
  if (!usuario) return null;
  return (
    <header className="topo">
      <div className="marca">📚 Biblioteca</div>
      <nav>
        <NavLink to="/" end>Acervo</NavLink>
        {ehBibliotecario ? (
          <>
            <NavLink to="/emprestimos">Empréstimos</NavLink>
            <NavLink to="/leitores">Leitores</NavLink>
            <NavLink to="/atrasos">Atrasos</NavLink>
          </>
        ) : (
          <NavLink to="/meus-emprestimos">Meus empréstimos</NavLink>
        )}
        <NavLink to="/ranking">Mais emprestados</NavLink>
      </nav>
      <div className="usuario">
        <span>
          {usuario.nome} <small>({ehBibliotecario ? 'bibliotecário' : 'leitor'})</small>
        </span>
        <button className="botao-link" onClick={() => { sair(); navegar('/login'); }}>Sair</button>
      </div>
    </header>
  );
}

export default function App() {
  const B = (el) => <Protegida somenteBibliotecario>{el}</Protegida>;
  const P = (el) => <Protegida>{el}</Protegida>;
  return (
    <>
      <Topo />
      <main className="conteudo">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Cadastro />} />
          <Route path="/" element={P(<Acervo />)} />
          <Route path="/livros/novo" element={B(<LivroForm />)} />
          <Route path="/livros/:id" element={P(<LivroDetalhe />)} />
          <Route path="/livros/:id/editar" element={B(<LivroForm />)} />
          <Route path="/emprestimos" element={B(<Emprestimos />)} />
          <Route path="/leitores" element={B(<Leitores />)} />
          <Route path="/atrasos" element={B(<Atrasos />)} />
          <Route path="/meus-emprestimos" element={P(<MeusEmprestimos />)} />
          <Route path="/ranking" element={P(<Ranking />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="rodape">Biblioteca · Teste Técnico Full Stack · 2026</footer>
    </>
  );
}
