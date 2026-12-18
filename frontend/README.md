# Cinefilia — frontend web

Interface web responsiva, feita em JavaScript puro, sem etapa de compilação. Inclui catálogo, detalhe do filme, avaliações, comentários, diário pessoal com estatísticas, listas e autenticação.

O aplicativo de celular (React Native) fica na pasta [`../mobile`](../mobile).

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


O site precisa do backend e do banco de dados configurados; consulte o README da raiz do projeto.
