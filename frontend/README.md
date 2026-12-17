# Cinefilia — Frontend web

JavaScript puro (sem build, sem dependências). Páginas: filmes, detalhe do filme (avaliar e comentar), meu diário, listas, entrar e criar conta. Administradores também cadastram e excluem filmes.

## Rodar com o backend real
```bash
# terminal 1 — backend (precisa do .env e do banco, veja o README da raiz)
cd backend && npm run dev
# terminal 2 — frontend
cd frontend && API_URL=http://localhost:3000 node server.mjs   # http://localhost:5173
```
O `server.mjs` serve `public/` e encaminha `/api` e `/uploads` para o backend. Isso evita CORS: o backend não configura CORS.

## Testar sem banco de dados
```bash

## Ainda não incluído
Editar avaliação/comentário, reordenar itens da lista, enviar pôster por upload, editar a conta e a tela de administração de usuários (a API já suporta todos).
