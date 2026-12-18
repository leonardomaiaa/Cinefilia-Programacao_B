# Cinefilia — app mobile (React Native)

Aplicativo para Android e iOS feito com [Expo](https://expo.dev), React Native e TypeScript. Tem as mesmas funções do frontend web (`../frontend`) e usa a mesma API do backend.

## Funções

- Cadastro, login e logout (sessão guardada de forma segura no aparelho; token expirado derruba a sessão).
- Catálogo de filmes, detalhe do filme com nota média e avaliações da comunidade.
- Avaliar um filme (nota de 1 a 5, data em que assistiu, resenha) e excluir a própria avaliação.
- Comentários nas avaliações (ver, comentar e excluir os próprios).
- Diário pessoal com estatísticas (filmes assistidos, nota média, tendência, favorito, distribuição das notas, filmes por mês) e avaliações agrupadas por mês.
- Listas de filmes: criar, abrir, adicionar e remover filmes, excluir a lista; adicionar um filme a uma lista pela página do filme.
- Administrador: cadastrar filme, enviar pôster pela galeria (JPEG, PNG ou WebP, até 5 MB), remover pôster, excluir filme e excluir qualquer avaliação ou comentário.

## Executar

Pré-requisitos: Node.js 20 ou superior e o app **Expo Go** no celular (ou um emulador Android/iOS). O backend precisa estar rodando (veja o README da raiz).

```bash
cd mobile
npm install
npx expo start
```

Escaneie o QR code com o Expo Go (o celular precisa estar na mesma rede do computador; o firewall deve liberar as portas 8081 e 3000).

### Endereço da API

O app descobre o endereço da API sozinho em desenvolvimento: usa o IP do computador que roda o Expo, na porta 3000. Para usar outro endereço, crie `mobile/.env` (modelo em `.env.example`):

```env
EXPO_PUBLIC_API_URL=https://seu-backend.exemplo
```

Use só a origem, sem `/api` no final. Sem a variável e fora do Expo Go, o app usa `http://10.0.2.2:3000` no emulador Android e `http://localhost:3000` no simulador iOS.

## Gerar o app instalável

Para produção, o backend precisa estar em uma URL **HTTPS** pública e `EXPO_PUBLIC_API_URL` deve apontar para ela.

```bash
npx eas-cli@latest build --platform android --profile preview   # APK para testes
```

O projeto usa os ícones padrão do Expo em `assets/`; troque-os pelos do Cinefilia antes de publicar.

## Estrutura

```
App.tsx              navegação (abas + pilha) e provedores
src/api.ts           chamadas à API (token, erros, upload)
src/auth.tsx         sessão do usuário
src/screens/         Home, Movie, Diary, Lists, List, Auth, Account
src/components/      interface reutilizável e cartão de avaliação com comentários
```

Verificação de tipos: `npx tsc --noEmit`.
