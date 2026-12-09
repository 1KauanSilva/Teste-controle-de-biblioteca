// Executor simples de migrations: aplica, em ordem, os .sql de /migrations ainda não aplicados.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { query, transacao } from './db.js';

const pasta = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations');

export async function aguardarBanco(tentativas = 30) {
  for (let i = 1; i <= tentativas; i++) {
    try {
      await query('SELECT 1');
      return;
    } catch (erro) {
      console.log(`Aguardando banco (${i}/${tentativas}): ${erro.message}`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw new Error('Banco de dados não ficou disponível.');
}

export async function migrar() {
  await query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    nome VARCHAR(200) PRIMARY KEY, aplicada_em TIMESTAMPTZ NOT NULL DEFAULT now())`);
  const aplicadas = new Set((await query('SELECT nome FROM schema_migrations')).rows.map((r) => r.nome));
  const arquivos = (await fs.readdir(pasta)).filter((f) => f.endsWith('.sql')).sort();

  for (const arquivo of arquivos) {
    if (aplicadas.has(arquivo)) continue;
    const sql = await fs.readFile(path.join(pasta, arquivo), 'utf8');
    await transacao(async (c) => {
      await c.query(sql);
      await c.query('INSERT INTO schema_migrations (nome) VALUES ($1)', [arquivo]);
    });
    console.log(`Migration aplicada: ${arquivo}`);
  }
}
