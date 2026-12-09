import { createContext, useContext, useState } from 'react';
import { api, obterSessao, salvarSessao } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(obterSessao);

  async function entrar(email, senha) {
    const dados = await api('/auth/login', { metodo: 'POST', corpo: { email, senha } });
    salvarSessao(dados);
    setSessao(dados);
    return dados.usuario;
  }

  async function registrar(nome, email, senha) {
    const dados = await api('/auth/registro', { metodo: 'POST', corpo: { nome, email, senha } });
    salvarSessao(dados);
    setSessao(dados);
    return dados.usuario;
  }

  function sair() {
    salvarSessao(null);
    setSessao(null);
  }

  const usuario = sessao?.usuario || null;
  return (
    <AuthContext.Provider
      value={{ usuario, ehBibliotecario: usuario?.perfil === 'bibliotecario', entrar, registrar, sair }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
