import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import Mensagem from '../components/Mensagem.jsx';

const CONTAS_TESTE = [
  ['Bibliotecária', 'bibliotecaria@biblioteca.com', 'biblio123'],
  ['Leitor (regular)', 'joao@biblioteca.com', 'leitor123'],
  ['Leitora (em atraso)', 'maria@biblioteca.com', 'leitor123'],
];

export default function Login() {
  const { usuario, entrar } = useAuth();
  const navegar = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  async function enviar(e) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrar(email, senha);
      navegar('/');
    } catch (err) {
      setErro(err);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="cartao-login">
      <h1>📚 Biblioteca</h1>
      <p className="sutil">Empréstimos e devoluções</p>
      <Mensagem erro={erro} />
      <form onSubmit={enviar} className="formulario">
        <label>
          E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        </label>
        <label>
          Senha
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </label>
        <button className="botao" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
      <p>
        Não tem conta? <Link to="/cadastro">Cadastre-se como leitor</Link>
      </p>
      <div className="contas-teste">
        <p className="sutil">Contas de teste (clique para preencher):</p>
        {CONTAS_TESTE.map(([rotulo, e, s]) => (
          <button key={e} type="button" className="botao-secundario pequeno" onClick={() => { setEmail(e); setSenha(s); }}>
            {rotulo}
          </button>
        ))}
      </div>
    </div>
  );
}
