// Erro com código HTTP. As rotas lançam e o middleware de erro responde.
export class HttpError extends Error {
  constructor(status, mensagem, detalhes) {
    super(mensagem);
    this.status = status;
    this.detalhes = detalhes;
  }
}

export const naoEncontrado = (o) => new HttpError(404, `${o} não encontrado.`);

// Converte erros do PostgreSQL em respostas HTTP claras
export function traduzirErroBanco(erro) {
  if (erro.code === '23505') return new HttpError(409, 'Registro duplicado: já existe um cadastro com esse valor.');
  if (erro.code === '23503') return new HttpError(409, 'Operação bloqueada: o registro está vinculado a outros dados.');
  if (erro.code === '23514') return new HttpError(422, 'Os dados violam uma regra do banco de dados.');
  return null;
}
