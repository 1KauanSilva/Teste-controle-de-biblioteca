import pg from 'pg';

// Colunas DATE voltam como texto 'AAAA-MM-DD' (sem conversão de fuso horário)
pg.types.setTypeParser(1082, (valor) => valor);

let pool;

function obterPool() {
  if (!pool) {
    pool = new pg.Pool({
      connectionString:
        process.env.DATABASE_URL ||
        `postgres://${process.env.DB_USER || 'biblioteca'}:${process.env.DB_PASSWORD || 'biblioteca'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'biblioteca'}`,
    });
  }
  return pool;
}

export function query(texto, parametros) {
  return obterPool().query(texto, parametros);
}

// Executa uma função dentro de uma transação (BEGIN/COMMIT/ROLLBACK)
export async function transacao(fn) {
  const cliente = await obterPool().connect();
  try {
    await cliente.query('BEGIN');
    const resultado = await fn(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (erro) {
    await cliente.query('ROLLBACK');
    throw erro;
  } finally {
    cliente.release();
  }
}

export async function encerrar() {
  if (pool) await pool.end();
  pool = undefined;
}
