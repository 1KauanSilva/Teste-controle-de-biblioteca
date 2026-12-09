import express from 'express';
import cors from 'cors';
import { autenticar } from './auth.js';
import { HttpError, traduzirErroBanco } from './erros.js';
import authRoutes from './routes/auth.js';
import livrosRoutes from './routes/livros.js';
import exemplaresRoutes from './routes/exemplares.js';
import emprestimosRoutes from './routes/emprestimos.js';
import leitoresRoutes from './routes/leitores.js';
import relatoriosRoutes from './routes/relatorios.js';

export function criarApp() {
  const app = express();
  app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

  app.use('/api/auth', authRoutes);
  // Todas as rotas abaixo exigem login
  app.use('/api/livros', autenticar, livrosRoutes);
  app.use('/api/exemplares', autenticar, exemplaresRoutes);
  app.use('/api/emprestimos', autenticar, emprestimosRoutes);
  app.use('/api/leitores', autenticar, leitoresRoutes);
  app.use('/api/relatorios', autenticar, relatoriosRoutes);

  app.use((req, _res, next) => next(new HttpError(404, `Rota ${req.method} ${req.path} não encontrada.`)));

  // Middleware de erro: sempre responde { erro, detalhes? }
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') err = new HttpError(400, 'JSON malformado no corpo da requisição.');
    if (!(err instanceof HttpError)) err = traduzirErroBanco(err) || err;
    if (!(err instanceof HttpError)) {
      console.error(err);
      err = new HttpError(500, 'Erro interno do servidor.');
    }
    res.status(err.status).json({ erro: err.message, ...(err.detalhes && { detalhes: err.detalhes }) });
  });

  return app;
}
