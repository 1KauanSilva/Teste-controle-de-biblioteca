import jwt from 'jsonwebtoken';
import { HttpError } from './erros.js';

const segredo = () => process.env.JWT_SECRET || 'troque-este-segredo-em-producao';

export function gerarToken(usuario) {
  return jwt.sign({ id: usuario.id, nome: usuario.nome, perfil: usuario.perfil }, segredo(), { expiresIn: '8h' });
}

// Exige header "Authorization: Bearer <token>"
export function autenticar(req, _res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) return next(new HttpError(401, 'Faça login para continuar.'));
  try {
    req.usuario = jwt.verify(token, segredo());
    next();
  } catch {
    next(new HttpError(401, 'Sessão inválida ou expirada. Faça login novamente.'));
  }
}

export const exigirPerfil = (...perfis) => (req, _res, next) => {
  if (!perfis.includes(req.usuario?.perfil))
    return next(new HttpError(403, 'Você não tem permissão para esta operação.'));
  next();
};

export const somenteBibliotecario = exigirPerfil('bibliotecario');
