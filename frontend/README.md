# Cinefilia — frontend mobile

Interface responsiva para celular e desktop, feita em JavaScript puro, sem etapa de compilação. Inclui catálogo pesquisável, detalhe do filme, avaliações, comentários, diário pessoal, listas e autenticação.

## Executar

O frontend encaminha as chamadas `/api` e `/uploads` para o backend, evitando configuração de CORS. Inicie o backend na porta 3000 e, em outro terminal:

```bash
API_URL=http://localhost:3000 PORT=5173 node server.mjs
```

Abra `http://localhost:5173`. No Windows PowerShell, configure as variáveis assim:

```powershell
$env:API_URL = "http://localhost:3000"
$env:PORT = "5173"
node server.mjs
```

Para abrir no celular durante o desenvolvimento, conecte o celular à mesma rede do computador e acesse o endereço IP local do computador na porta 5173. O firewall precisa permitir essa conexão.

## Recursos de interface

- Barra de navegação inferior no celular e navegação superior em telas maiores.
- Catálogo em cartões com busca por título.
- Páginas adaptadas para o registro de avaliações, diário e listas.
- Campos dimensionados para toque, áreas seguras do celular e preferência por movimento reduzido.

O app precisa do backend e do banco de dados configurados; consulte o README da raiz do projeto.
