import { criarApp } from './app.js';
import { aguardarBanco, migrar } from './migrar.js';
import { semear } from './seed.js';

const porta = Number(process.env.PORT) || 8080;

async function iniciar() {
  await aguardarBanco();
  await migrar();
  await semear();
  criarApp().listen(porta, () => console.log(`API da biblioteca rodando em http://localhost:${porta}`));
}

iniciar().catch((erro) => {
  console.error('Falha ao iniciar a API:', erro);
  process.exit(1);
});
