// Dados de exemplo carregados na primeira subida (só roda se não houver usuários).
// As datas são relativas a "hoje" para que sempre existam casos de atraso e multa para demonstrar.
import bcrypt from 'bcryptjs';
import { query, transacao } from './db.js';
import { hoje, somarDias } from './datas.js';
import { calcularDataPrevista, calcularMulta } from './regras.js';

const LIVROS = [
  ['9780132350884', 'Clean Code', 'Robert C. Martin', 'Prentice Hall', 2008, 3],
  ['9788576082675', 'Código Limpo', 'Robert C. Martin', 'Alta Books', 2009, 2],
  ['9780135957059', 'The Pragmatic Programmer', 'David Thomas, Andrew Hunt', 'Addison-Wesley', 2019, 2],
  ['9780201633610', 'Design Patterns', 'Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides', 'Addison-Wesley', 1994, 2],
  ['9780134757599', 'Refactoring', 'Martin Fowler', 'Addison-Wesley', 2018, 1],
  ['9781617292231', 'Grokking Algorithms', 'Aditya Y. Bhargava', 'Manning', 2016, 2],
  ['9788575225639', 'Entendendo Algoritmos', 'Aditya Y. Bhargava', 'Novatec', 2017, 2],
  ['9780262046305', 'Introduction to Algorithms', 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein', 'MIT Press', 2022, 1],
  ['9780321125217', 'Domain-Driven Design', 'Eric Evans', 'Addison-Wesley', 2003, 1],
  ['9780201835953', 'The Mythical Man-Month', 'Frederick P. Brooks Jr.', 'Addison-Wesley', 1995, 1],
];

const USUARIOS = [
  ['Ana Souza', 'bibliotecaria@biblioteca.com', 'biblio123', 'bibliotecario'],
  ['João Silva', 'joao@biblioteca.com', 'leitor123', 'leitor'],     // situação regular
  ['Maria Oliveira', 'maria@biblioteca.com', 'leitor123', 'leitor'], // tem empréstimo atrasado
  ['Pedro Santos', 'pedro@biblioteca.com', 'leitor123', 'leitor'],   // tem multa em aberto
  ['Carla Lima', 'carla@biblioteca.com', 'leitor123', 'leitor'],     // já tem 3 empréstimos ativos
];

export async function semear() {
  const { rows } = await query('SELECT COUNT(*)::int AS n FROM usuarios');
  if (rows[0].n > 0) return;

  await transacao(async (c) => {
    const usuarios = {};
    for (const [nome, email, senha, perfil] of USUARIOS) {
      const hash = await bcrypt.hash(senha, 10);
      const r = await c.query(
        'INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES ($1,$2,$3,$4) RETURNING id',
        [nome, email, hash, perfil],
      );
      usuarios[email.split('@')[0]] = r.rows[0].id;
    }

    const exemplares = {}; // isbn -> [ids]
    for (const [isbn, titulo, autores, editora, ano, qtd] of LIVROS) {
      const r = await c.query(
        'INSERT INTO livros (isbn, titulo, autores, editora, ano) VALUES ($1,$2,$3,$4,$5) RETURNING id',
        [isbn, titulo, autores, editora, ano],
      );
      const livroId = r.rows[0].id;
      exemplares[isbn] = [];
      for (let n = 1; n <= qtd; n++) {
        const e = await c.query(
          'INSERT INTO exemplares (livro_id, codigo) VALUES ($1, $2) RETURNING id',
          [livroId, `L${String(livroId).padStart(3, '0')}-${n}`],
        );
        exemplares[isbn].push(e.rows[0].id);
      }
    }

    const h = hoje();
    const bib = usuarios.bibliotecaria;
    // [leitor, isbn, índice do exemplar, dias atrás do empréstimo, renovações, dias atrás da devolução (null = ativo), multa paga]
    const EMPRESTIMOS = [
      ['joao', '9780132350884', 0, 3, 0, null, false],
      ['joao', '9780135957059', 0, 40, 0, 35, false],   // devolvido no prazo
      ['maria', '9781617292231', 0, 12, 0, null, false], // atrasado 5 dias
      ['pedro', '9780201633610', 0, 30, 0, 20, false],   // devolvido 3 dias atrasado, multa R$ 3,00 em aberto
      ['carla', '9788576082675', 0, 2, 0, null, false],
      ['carla', '9788575225639', 0, 5, 0, null, false],
      ['carla', '9780134757599', 0, 15, 2, null, false], // já renovado 2 vezes
      ['carla', '9780132350884', 1, 60, 1, 50, true],    // multa antiga já paga
      ['maria', '9780132350884', 2, 90, 0, 85, false],
    ];

    for (const [leitor, isbn, idx, diasAtras, renovacoes, devolvidoHa, multaPaga] of EMPRESTIMOS) {
      const dataEmp = somarDias(h, -diasAtras);
      const prevista = somarDias(calcularDataPrevista(dataEmp), renovacoes * 7);
      const devolucao = devolvidoHa === null ? null : somarDias(h, -devolvidoHa);
      const multa = devolucao ? calcularMulta(prevista, devolucao) : 0;
      await c.query(
        `INSERT INTO emprestimos (exemplar_id, leitor_id, bibliotecario_id, data_emprestimo, data_prevista,
                                  data_devolucao, renovacoes, multa_centavos, multa_paga)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [exemplares[isbn][idx], usuarios[leitor], bib, dataEmp, prevista, devolucao, renovacoes, multa, multaPaga && multa > 0],
      );
    }
  });
  console.log('Seed carregado: usuários, livros, exemplares e empréstimos de exemplo.');
}
