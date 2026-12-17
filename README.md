# Cinefilia

> Um diário digital para quem ama filmes: registre o que assistiu, avalie e guarde suas impressões.

## Sobre o projeto

O Cinefilia nasceu da vontade de ter um lugar simples para organizar a relação com os filmes que a gente assiste. A ideia é inspirada em apps de catalogação de filmes (como o Letterboxd), mas com uma proposta mais enxuta e pensada para quem só quer registrar rapidamente o que viu, sem tantas funções extras.

A proposta é permitir que o usuário monte, aos poucos, um histórico pessoal de tudo que assistiu: quando viu, que nota deu e o que achou. Com o tempo, esse histórico vira uma espécie de "diário de cinema", onde é possível olhar pra trás e lembrar de filmes, resenhas e sensações de meses ou anos atrás.

O projeto terá duas frentes: um frontend **Web**, pensado para quem quer navegar pelo histórico com calma e escrever resenhas mais elaboradas, e um app **Mobile**, feito para o momento logo após assistir a um filme, quando a vontade de registrar a nota e as primeiras impressões ainda está fresca.

## Funcionalidades

-  Cadastro e login de usuário
-  Cadastrar um filme assistido (nome, data e nota)
-  Escrever uma resenha/comentário sobre o filme
-  Ver histórico de filmes assistidos
-  Criar listas de filmes (ex: "quero assistir", "favoritos")
-  Perfil do usuário com o histórico de filmes e nota média



## Backend (API)

Documentação interativa (Swagger): `http://localhost:3000/api-docs`

### Como rodar

```bash
cd backend
npm install
```

Crie o arquivo `backend/.env`:

```env
DATABASE_URL=postgres://usuario:senha@host:5432/banco
JWT_SECRET=uma-chave-secreta-longa
PORT=3000                      # opcional (padrão 3000)
PUBLIC_URL=http://localhost:3000   # opcional: URL pública da API, usada nas URLs das imagens enviadas
UPLOADS_DIR=uploads            # opcional: pasta das imagens enviadas (padrão ./uploads)
```

```bash
npm run migrate                              # ATENÇÃO: apaga e recria todo o schema (migration 001_erase)
psql "$DATABASE_URL" -f seed.sql             # dados de exemplo
npm run dev                                  # ou npm start
```

Usuários criados pelo `seed.sql`:

| E-mail                  | Senha       | Perfil        |
|-------------------------|-------------|---------------|
| `leonardo@example.com`  | `admin1234` | administrador |
| `amigo@example.com`     | `amigo1234` | usuário comum |

### Permissões

| Recurso                  | Visitante (sem login)  | Usuário comum                                  | Administrador                           |
|--------------------------|------------------------|------------------------------------------------|-----------------------------------------|
| Filmes                   | listar / ver           | listar / ver                                   | **cadastrar, editar, remover, enviar pôster** |
| Avaliações               | listar / ver           | criar; editar e remover as **próprias**        | + **remover qualquer avaliação**        |
| Comentários              | listar / ver           | comentar **qualquer** avaliação; editar e remover os próprios | + remover qualquer comentário |
| Usuários                 | cadastro e login       | ver, editar e excluir a **própria** conta      | listar, ver, editar, excluir **qualquer** conta e alterar `is_admin` |
| Listas e itens de lista  | —                      | CRUD apenas das **próprias** (privadas)        | igual a um usuário comum (não vê listas de outros) |

- O cadastro público (`POST /api/auth/register`) **sempre** cria usuário comum. Um administrador promove outro com `PUT /api/users/:id` `{ "is_admin": true }`.
- O papel de administrador é lido do banco a cada requisição: promover, rebaixar ou excluir um usuário vale imediatamente, sem precisar de novo login.
- Não é possível rebaixar nem excluir o **último** administrador.

### Endpoints

| Método | Rota | Quem |
|--------|------|------|
| POST | `/api/auth/register`, `/api/auth/login` | público |
| GET | `/api/users` | admin |
| GET, PUT, DELETE | `/api/users/:id` | próprio usuário ou admin |
| GET | `/api/movies`, `/api/movies/:id` | público |
| POST, PUT, DELETE | `/api/movies`, `/api/movies/:id` | admin |
| PUT, DELETE | `/api/movies/:id/poster` | admin |
| GET | `/api/reviews` (`?movie_id=`, `?user_id=`, `?limit=`, `?offset=`), `/api/reviews/:id` | público |
| POST | `/api/reviews` | logado |
| PUT | `/api/reviews/:id` | autor |
| DELETE | `/api/reviews/:id` | autor ou admin |
| GET | `/api/reviews/:reviewId/comments`, `/api/comments/:id` | público |
| POST | `/api/reviews/:reviewId/comments` | logado |
| PUT | `/api/comments/:id` | autor |
| DELETE | `/api/comments/:id` | autor ou admin |
| GET, POST | `/api/lists` | dono |
| GET, PUT, DELETE | `/api/lists/:id` | dono |
| GET, POST | `/api/lists/:listId/items` | dono |
| GET, PUT, DELETE | `/api/lists/:listId/items/:itemId` | dono |

Os `PUT` aceitam atualização parcial (só os campos enviados mudam), exceto `PUT /api/movies/:id`, que mantém o formato original (campos obrigatórios), com `poster_url` opcional.

### Listas

Uma lista é criada com os filmes escolhidos pelo usuário:

```json
POST /api/lists
{ "name": "Quero assistir", "description": "Fim de semana", "movie_ids": [3, 1, 2] }
```

A ordem de `movie_ids` vira a posição (1, 2, 3...). Depois é possível adicionar, mover e remover filmes pelos endpoints de itens. As posições são sempre `1..n`, sem buracos.

Cada item guarda `list_id` **e** `user_id`, e o banco garante (chave estrangeira composta) que o `user_id` do item é o dono da lista. Listas e itens são privados: para outro usuário (ou administrador) eles respondem `404`.

### Imagens dos filmes

`poster_url` pode ser:

1. um **link externo** (ex.: TMDB), enviado em `POST/PUT /api/movies`; ou
2. uma **imagem enviada pela API**: `PUT /api/movies/:id/poster` com `multipart/form-data`, campo `poster` (JPEG, PNG ou WebP, até 5 MB).

```bash
curl -X PUT http://localhost:3000/api/movies/1/poster \
  -H "Authorization: Bearer $TOKEN" \
  -F "poster=@capa.jpg"
```

Para o frontend/mobile é indiferente: a API sempre devolve `poster_url` como URL completa e pronta para usar em um `<img>`. As imagens enviadas ficam em `UPLOADS_DIR` e são servidas em `/uploads/posters/...`. O tipo do arquivo é verificado pelo conteúdo (não pela extensão), o nome é aleatório, e o arquivo é apagado ao trocar/remover o pôster ou excluir o filme.

> **Produção:** em hospedagens com disco efêmero (Render, Heroku, Railway etc.) os arquivos enviados somem a cada deploy. Nesse caso, troque a implementação de `backend/src/storage/storage.ts` por S3/Cloudinary/Supabase Storage; o contrato da API (`poster_url`) não muda.
