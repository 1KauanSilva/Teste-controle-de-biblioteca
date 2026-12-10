# 📚 Biblioteca: Empréstimos e Devoluções

Teste técnico Full Stack com Docker. **Proposta 6: Biblioteca (empréstimos e devoluções).**

## Grupo

**Nome do grupo:** `<NOME DO GRUPO>`

| Integrante | Usuário GitHub | Papel principal |
|---|---|---|
| `<Jonathan Felipe Kuss>` | [JFKDEVELOPER](https://github.com/JFKDEVELOPER) | Backend / API |
| `<Kauan Silva >`| [@1KauanSilva](https://github.com/1KauanSilva) | Banco de dados e modelagem|
| `<Nome 3>` | [@usuario3](https://github.com/usuario3) | Frontend |
| `<Nome 4>` | [@usuario4](https://github.com/usuario4) | DevOps (Docker e compose) |
| `<Nome 5>` | [@usuario5](https://github.com/usuario5) | Documentação e testes |

---

## O problema

A biblioteca de uma faculdade ainda controla empréstimos em fichas de papel e não consegue cobrar atrasos. Este sistema substitui as fichas: o bibliotecário registra empréstimos e devoluções, o sistema aplica automaticamente prazos, limites e multas, e o leitor consulta o acervo e acompanha seus empréstimos.

## Funcionalidades entregues

**Obrigatórias**
- Login com dois perfis: **bibliotecário** e **leitor** (com auto cadastro de leitor).
- CRUD de **livros** (ISBN, título, autores, editora, ano) e de **exemplares** (vários exemplares físicos por livro, com inativação).
- Bibliotecário **registra empréstimo e devolução**.
- Leitor **consulta o acervo** (busca por título, autor ou ISBN) com disponibilidade e vê **seus empréstimos**.
- **Relatório de empréstimos em atraso**, com dias de atraso e multa acumulada.

**Regras de negócio (validadas no backend)**

| Regra | Como foi implementada | Resposta da API |
|---|---|---|
| Prazo de 7 dias | `data_prevista = data_emprestimo + 7` | — |
| Renovação de +7 dias, no máximo 2 vezes, só se não estiver atrasado | `avaliarRenovacao()` em `regras.js` | 422 |
| Máximo de 3 empréstimos ativos por leitor | contagem com o leitor travado (`SELECT … FOR UPDATE`) para evitar condição de corrida | 422 |
| Leitor com atraso ou multa em aberto não pega novos livros | `motivoBloqueioEmprestimo()` | 422 |
| Multa de R$ 1,00 por dia de atraso, calculada na devolução | `calcularMulta()`; valor salvo em **centavos (inteiro)** | — |
| Exemplar não pode ser emprestado duas vezes ao mesmo tempo | checagem na API + **índice único parcial** no banco | 409 |
| Livro/exemplar com histórico não pode ser excluído (só inativado) | checagem antes do `DELETE` | 409 |

**Diferenciais (bônus)**
- ✅ Busca dos dados do livro pelo ISBN na **Open Library** (botão no cadastro de livro).
- ✅ **Ranking** dos livros mais emprestados.
- ⬜ Fila de reserva (não implementada).

**Extras**
- Quitação de multa pelo bibliotecário (libera o leitor para novos empréstimos).
- Tela de leitores mostrando quem está bloqueado e por quê.

## Tecnologias

| Camada | Tecnologia | Por quê |
|---|---|---|
| Backend | **Node.js 22 + Express** | Leve, uma só linguagem (JavaScript) no projeto todo, fácil para todos do grupo contribuírem |
| Validação | **Zod** | Schemas declarativos que geram mensagens de erro por campo (400) |
| Autenticação | **JWT + bcrypt** | Padrão de mercado, sem estado no servidor |
| Banco | **PostgreSQL 16** | Relacional, com transações, `FOR UPDATE` e índice único parcial, ideais para as regras de empréstimo |
| Frontend | **React 18 + Vite + React Router** | Componentes reutilizáveis e build rápido |
| Servidor web | **nginx** | Serve o build do React e faz proxy de `/api` para o backend (sem problemas de CORS) |
| Testes | **node:test + Supertest** | Test runner nativo do Node, sem dependência extra |
| Infra | **Docker + Docker Compose** | Sobe tudo com um comando |

---

## Como rodar

**Pré-requisito:** apenas [Docker](https://docs.docker.com/get-docker/) (com Docker Compose).

```bash
git clone https://github.com/<usuario>/teste-tecnico-<nome-do-grupo>.git
cd teste-tecnico-<nome-do-grupo>
docker compose up --build
```

Pronto. Na primeira subida o backend cria as tabelas (migrations) e carrega dados de exemplo (seed). Aguarde aparecer `API da biblioteca rodando` no log.

| Serviço | URL |
|---|---|
| **Frontend** | http://localhost:3000 |
| **API** | http://localhost:8080/api (ex.: http://localhost:8080/api/health) |
| Banco (PostgreSQL) | só na rede interna do Docker (serviço `db`, porta 5432) |

**Variáveis de ambiente (opcional):** o projeto sobe sem `.env`. Para personalizar portas, senha do banco ou segredo JWT:

```bash
cp .env.example .env   # edite os valores e rode docker compose up --build de novo
```

**Comandos úteis**

```bash
docker compose down        # para os containers (os dados continuam no volume)
docker compose down -v     # para e APAGA o banco (na próxima subida o seed roda de novo)
docker compose logs -f backend
```

## Usuários de teste

Todos são criados pelo seed. A tela de login tem botões que preenchem essas contas.

| Perfil | E-mail | Senha | Situação para demonstrar |
|---|---|---|---|
| Bibliotecário | `bibliotecaria@biblioteca.com` | `biblio123` | Acesso total |
| Leitor | `joao@biblioteca.com` | `leitor123` | Regular, pode pegar livros |
| Leitor | `maria@biblioteca.com` | `leitor123` | **Empréstimo atrasado** → bloqueada |
| Leitor | `pedro@biblioteca.com` | `leitor123` | **Multa em aberto** (R$ 3,00) → bloqueado |
| Leitor | `carla@biblioteca.com` | `leitor123` | **3 empréstimos ativos** (no limite) e um já renovado 2 vezes |

> As datas do seed são calculadas a partir do dia em que o banco é criado, então sempre há um atraso para demonstrar.

## Testes automatizados

21 testes no backend (regras de negócio + respostas HTTP de autenticação, permissão e validação). Não precisam de banco.

```bash
# com o ambiente rodando:
docker compose exec backend npm test

# ou localmente, com Node 22:
cd backend && npm install && npm test
```

---

## Endpoints da API

Base: `http://localhost:8080/api`. Rotas marcadas com 🔒 exigem `Authorization: Bearer <token>`; 📕 = só bibliotecário.

Erros sempre no formato `{ "erro": "mensagem", "detalhes": [{ "campo": "...", "mensagem": "..." }] }`.

| Método | Rota | Descrição | Códigos |
|---|---|---|---|
| GET | `/health` | Verifica se a API está no ar | 200 |
| POST | `/auth/login` | Login `{ email, senha }` → `{ token, usuario }` | 200, 400, 401 |
| POST | `/auth/registro` | Cria conta de leitor `{ nome, email, senha }` | 201, 400, 409 |
| GET | `/auth/me` 🔒 | Dados do usuário logado | 200, 401 |
| GET | `/livros?busca=` 🔒 | Lista/busca livros (título, autor, ISBN) com disponibilidade | 200 |
| GET | `/livros/:id` 🔒 | Detalhe do livro com exemplares e situação de cada um | 200, 404 |
| POST | `/livros` 📕 | Cadastra livro | 201, 400, 409 |
| PUT | `/livros/:id` 📕 | Edita livro | 200, 400, 404, 409 |
| DELETE | `/livros/:id` 📕 | Exclui livro (bloqueado se tiver histórico) | 204, 404, 409 |
| GET | `/livros/openlibrary/:isbn` 📕 | Busca dados do ISBN na Open Library | 200, 400, 404, 502 |
| POST | `/livros/:id/exemplares` 📕 | Adiciona exemplar `{ codigo }` | 201, 400, 404, 409 |
| GET | `/exemplares?disponivel=true&busca=` 📕 | Lista exemplares | 200 |
| PUT | `/exemplares/:id` 📕 | Edita código ou inativa/reativa `{ codigo?, ativo? }` | 200, 400, 404, 409 |
| DELETE | `/exemplares/:id` 📕 | Exclui exemplar (bloqueado se tiver histórico) | 204, 404, 409 |
| GET | `/leitores` 📕 | Leitores com ativos, atrasos, multa e se podem emprestar | 200 |
| GET | `/emprestimos?status=ativos\|atrasados\|devolvidos\|todos&leitor_id=` 📕 | Lista empréstimos | 200, 400 |
| GET | `/emprestimos/meus` 🔒 | Empréstimos e situação do leitor logado | 200 |
| POST | `/emprestimos` 📕 | Registra empréstimo `{ leitor_id, exemplar_id }` | 201, 400, 404, 409, 422 |
| POST | `/emprestimos/:id/devolucao` 📕 | Registra devolução e calcula multa | 200, 404, 422 |
| POST | `/emprestimos/:id/renovacao` 🔒 | Renova (+7 dias); leitor só renova os próprios | 200, 404, 422 |
| POST | `/emprestimos/:id/pagamento-multa` 📕 | Quita a multa | 200, 404, 422 |
| GET | `/relatorios/atrasos` 📕 | Relatório de empréstimos em atraso | 200 |
| GET | `/relatorios/ranking` 🔒 | Top 10 livros mais emprestados | 200 |

<details>
<summary>Exemplo com curl</summary>

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"bibliotecaria@biblioteca.com","senha":"biblio123"}' | sed 's/.*"token":"\([^"]*\)".*/\1/')

# Tentar emprestar para a Carla (já tem 3) → 422
curl -i -X POST http://localhost:8080/api/emprestimos \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"leitor_id":5,"exemplar_id":17}'
```
</details>

---

## Arquitetura

```mermaid
flowchart LR
    U[Navegador] -->|http://localhost:3000| F
    subgraph Docker Compose
        F["frontend<br/>nginx + build React"] -->|/api/* proxy| B["backend<br/>Node + Express :8080"]
        B -->|SQL| D[("db<br/>PostgreSQL 16")]
        D --- V[(volume pgdata)]
    end
    B -.->|HTTPS opcional| OL[Open Library API]
```

- O **frontend** é compilado no build da imagem e servido pelo nginx, que repassa `/api` para o serviço `backend`.
- O **backend** só sobe depois que o `db` passa no healthcheck (`pg_isready`). Ao iniciar, ele aplica as migrations de `backend/migrations` e roda o seed se o banco estiver vazio.
- O **banco** guarda os dados no volume nomeado `pgdata`, então nada se perde ao reiniciar.

### Estrutura de pastas

```
├── docker-compose.yml
├── .env.example
├── backend/
│   ├── Dockerfile
│   ├── migrations/001_inicial.sql   # criação das tabelas
│   ├── src/
│   │   ├── server.js     # sobe a API (aguarda banco → migrations → seed)
│   │   ├── app.js        # rotas e tratamento de erros
│   │   ├── regras.js     # regras de negócio (funções puras, testadas)
│   │   ├── validacao.js  # schemas Zod
│   │   ├── seed.js       # dados de exemplo
│   │   └── routes/       # auth, livros, exemplares, emprestimos, leitores, relatorios
│   └── tests/            # node:test + supertest
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    └── src/
        ├── api.js        # cliente HTTP
        ├── App.jsx       # rotas e menu por perfil
        └── pages/        # telas
```

## Modelo de dados

```mermaid
erDiagram
    USUARIOS ||--o{ EMPRESTIMOS : "pega (leitor)"
    USUARIOS ||--o{ EMPRESTIMOS : "registra (bibliotecário)"
    LIVROS ||--|{ EXEMPLARES : possui
    EXEMPLARES ||--o{ EMPRESTIMOS : "é emprestado em"

    USUARIOS {
        int id PK
        varchar nome
        varchar email UK
        varchar senha_hash
        varchar perfil "bibliotecario | leitor"
    }
    LIVROS {
        int id PK
        varchar isbn UK "10 ou 13 dígitos"
        varchar titulo
        varchar autores
        varchar editora
        int ano
    }
    EXEMPLARES {
        int id PK
        int livro_id FK
        varchar codigo UK
        bool ativo
    }
    EMPRESTIMOS {
        int id PK
        int exemplar_id FK
        int leitor_id FK
        int bibliotecario_id FK
        date data_emprestimo
        date data_prevista
        date data_devolucao "NULL = ativo"
        int renovacoes "0 a 2"
        int multa_centavos
        bool multa_paga
    }
```

Decisões de modelagem:
- A **disponibilidade não é um campo**: um exemplar está emprestado se existe empréstimo com `data_devolucao IS NULL`. Assim, o dado nunca fica inconsistente.
- O índice único parcial `emprestimo_ativo_por_exemplar` impede, no próprio banco, dois empréstimos ativos do mesmo exemplar.
- Dinheiro em **centavos inteiros** (`multa_centavos`), sem erro de arredondamento.
- Datas tratadas como `DATE` (sem hora) e "hoje" calculado no fuso `America/Sao_Paulo`.

---

## Divisão de tarefas

| Integrante | O que fez | PRs |
|---|---|---|
| `<Nome 1>` | Rotas de empréstimo, devolução e renovação; regras de negócio | #… |
| `<Kauan Silva>` | Modelagem, migration inicial, seed, consultas de situação do leitor | #1|
| `<Nome 3>` | Telas de acervo, livro, empréstimos, meus empréstimos | #… |
| `<Nome 4>` | Dockerfiles, docker-compose, nginx, healthchecks, .env.example | #… |
| `<Nome 5>` | Testes automatizados, README, diagramas, relatórios (atrasos/ranking) | #… |

Fluxo de trabalho: cada tarefa virou uma Issue no quadro do GitHub Projects, foi desenvolvida em uma branch `feature/...` e entrou na `main` por Pull Request com pelo menos 1 revisão de outro integrante.
