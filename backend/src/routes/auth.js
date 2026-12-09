import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db.js';
import { HttpError } from '../erros.js';
import { gerarToken, autenticar } from '../auth.js';
import { validar, loginSchema, registroSchema } from '../validacao.js';
import { rota } from './util.js';

const router = Router();

router.post('/login', validar(loginSchema), rota(async (req, res) => {
  const { email, senha } = req.validado.body;
  const { rows } = await query('SELECT * FROM usuarios WHERE email = $1', [email]);
  const usuario = rows[0];
  if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash)))
    throw new HttpError(401, 'E-mail ou senha incorretos.');
  res.json({ token: gerarToken(usuario), usuario: publico(usuario) });
}));

// Auto cadastro: sempre cria perfil "leitor"
router.post('/registro', validar(registroSchema), rota(async (req, res) => {
  const { nome, email, senha } = req.validado.body;
  const existe = await query('SELECT 1 FROM usuarios WHERE email = $1', [email]);
  if (existe.rowCount) throw new HttpError(409, 'Já existe um usuário com esse e-mail.');
  const hash = await bcrypt.hash(senha, 10);
  const { rows } = await query(
    `INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES ($1, $2, $3, 'leitor') RETURNING *`,
    [nome, email, hash],
  );
  res.status(201).json({ token: gerarToken(rows[0]), usuario: publico(rows[0]) });
}));

router.get('/me', autenticar, rota(async (req, res) => {
  const { rows } = await query('SELECT * FROM usuarios WHERE id = $1', [req.usuario.id]);
  if (!rows[0]) throw new HttpError(401, 'Usuário não existe mais.');
  res.json(publico(rows[0]));
}));

const publico = ({ id, nome, email, perfil }) => ({ id, nome, email, perfil });

export default router;
