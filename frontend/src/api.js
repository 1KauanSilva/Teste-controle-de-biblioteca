// Cliente HTTP da API. O token JWT fica no localStorage.
const BASE = import.meta.env.VITE_API_URL || '/api';

export function obterSessao() {
  try {
    return JSON.parse(localStorage.getItem('sessao')) || null;
  } catch {
    return null;
  }
}

export function salvarSessao(sessao) {
  if (sessao) localStorage.setItem('sessao', JSON.stringify(sessao));
  else localStorage.removeItem('sessao');
}

export async function api(caminho, { metodo = 'GET', corpo } = {}) {
  const sessao = obterSessao();
  let resposta;
  try {
    resposta = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      headers: {
        ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
        ...(sessao?.token && { Authorization: `Bearer ${sessao.token}` }),
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new Error('Não foi possível conectar à API. Verifique se o backend está rodando.');
  }

  if (resposta.status === 401 && sessao) {
    salvarSessao(null);
    window.location.href = '/login';
  }
  if (resposta.status === 204) return null;

  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const erro = new Error(dados.erro || `Erro ${resposta.status}`);
    erro.status = resposta.status;
    erro.detalhes = dados.detalhes || [];
    throw erro;
  }
  return dados;
}

export const formatarReais = (centavos) =>
  (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatarData = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—');
