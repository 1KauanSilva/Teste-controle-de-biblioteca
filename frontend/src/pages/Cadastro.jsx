import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import Mensagem from '../components/Mensagem.jsx';

export default function Cadastro() {
  const { registrar } = useAuth();
  const navegar = useNavigate();
  const [form, setForm] = useState({ nome: '', email: '', senha: '' });
  const [erro, setErro] = useState(null);

  async function enviar(e) {
    e.preventDefault();
    setErro(null);
    try {
      await registrar(form.nome, form.email, form.senha);
      navegar('/');
    } catch (err) {
      setErro(err);
    }
  }

  const campo = (nome) => ({ value: form[nome], onChange: (e) => setForm({ ...form, [nome]: e.target.value }) });

  return (
    <div className="cartao-login">
      <h1>Criar conta de leitor</h1>
      <Mensagem erro={erro} />
      <form onSubmit={enviar} className="formulario">
        <label>Nome<input {...campo('nome')} autoFocus /></label>
        <label>E-mail<input type="email" {...campo('email')} /></label>
        <label>Senha (mín. 6 caracteres)<input type="password" {...campo('senha')} /></label>
        <button className="botao">Cadastrar</button>
      </form>
      <p><Link to="/login">Voltar para o login</Link></p>
    </div>
  );
}
