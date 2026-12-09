-- Estrutura inicial da biblioteca

CREATE TABLE usuarios (
  id          SERIAL PRIMARY KEY,
  nome        VARCHAR(120) NOT NULL,
  email       VARCHAR(160) NOT NULL UNIQUE,
  senha_hash  VARCHAR(100) NOT NULL,
  perfil      VARCHAR(20)  NOT NULL CHECK (perfil IN ('bibliotecario', 'leitor')),
  criado_em   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE livros (
  id         SERIAL PRIMARY KEY,
  isbn       VARCHAR(13)  NOT NULL UNIQUE,      -- só dígitos (10 ou 13), sem hífens
  titulo     VARCHAR(255) NOT NULL,
  autores    VARCHAR(255) NOT NULL,             -- separados por vírgula
  editora    VARCHAR(120),
  ano        INTEGER CHECK (ano BETWEEN 1450 AND 2100),
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Cada livro pode ter vários exemplares físicos
CREATE TABLE exemplares (
  id         SERIAL PRIMARY KEY,
  livro_id   INTEGER NOT NULL REFERENCES livros(id) ON DELETE CASCADE,
  codigo     VARCHAR(40) NOT NULL UNIQUE,       -- etiqueta/tombo do exemplar
  ativo      BOOLEAN NOT NULL DEFAULT TRUE,     -- exemplar perdido/danificado fica inativo
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE emprestimos (
  id                SERIAL PRIMARY KEY,
  exemplar_id       INTEGER NOT NULL REFERENCES exemplares(id) ON DELETE RESTRICT,
  leitor_id         INTEGER NOT NULL REFERENCES usuarios(id)  ON DELETE RESTRICT,
  bibliotecario_id  INTEGER NOT NULL REFERENCES usuarios(id)  ON DELETE RESTRICT,
  data_emprestimo   DATE NOT NULL,
  data_prevista     DATE NOT NULL,
  data_devolucao    DATE,
  renovacoes        INTEGER NOT NULL DEFAULT 0 CHECK (renovacoes BETWEEN 0 AND 2),
  multa_centavos    INTEGER NOT NULL DEFAULT 0 CHECK (multa_centavos >= 0),  -- dinheiro em centavos, nunca float
  multa_paga        BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (data_prevista >= data_emprestimo),
  CHECK (data_devolucao IS NULL OR data_devolucao >= data_emprestimo)
);

-- Garante no banco que um exemplar não fica emprestado duas vezes ao mesmo tempo
CREATE UNIQUE INDEX emprestimo_ativo_por_exemplar
  ON emprestimos (exemplar_id) WHERE data_devolucao IS NULL;

CREATE INDEX emprestimos_leitor_idx ON emprestimos (leitor_id);
CREATE INDEX exemplares_livro_idx   ON exemplares (livro_id);
