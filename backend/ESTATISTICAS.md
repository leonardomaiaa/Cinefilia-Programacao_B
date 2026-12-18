# Estatísticas do diário

O endpoint `GET /api/reviews/statistics` retorna as estatísticas do diário do usuário autenticado. Envie o token de login no cabeçalho `Authorization: Bearer TOKEN`.

Exemplo de resposta

```json
{
  "total": 20,
  "moviesCount": 18,
  "average": 4.25,
  "positivePercentage": 85
}
```

- `total` é a quantidade de avaliações.
- `moviesCount` conta filmes distintos avaliados.
- `average` é a média das notas informadas.
- `positivePercentage` é a porcentagem de notas 4 ou 5 entre as notas informadas.

Média e percentual são arredondados para duas casas decimais e retornam `null` quando não há notas. A consulta considera o diário inteiro, mesmo quando a listagem de avaliações está paginada.

O método `calculateStatistics`, em `src/reviews/reviews.statistics.ts`, faz os cálculos. O serviço obtém os totais no repositório e chama esse método. A tela Meu diário consome o endpoint.

Para executar os testes dos cálculos após instalar as dependências, use `npm test` na pasta `backend`.
