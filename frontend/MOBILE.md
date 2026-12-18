# Aplicativo Android Cinefilia

O aplicativo usa o mesmo frontend do site, com navegação adaptada ao celular. O backend e o banco continuam separados.

## Pré-requisitos

Instale Node.js 20 ou superior, npm, Android Studio e o SDK Android. Abra o projeto no Android Studio para executar em um emulador ou celular.

## Preparar

Publique o backend em uma URL HTTPS acessível pelo celular. Configure o endereço real no PowerShell, dentro de frontend.

```powershell
npm install
$env:CINEFILIA_API_URL = "https://seu-backend.exemplo"
npm run android:add
npm run android:open
```

O comando android:add cria a pasta android na primeira execução. No Android Studio, selecione um dispositivo e execute o aplicativo.

## Atualizar

Depois de alterar o frontend ou a URL do backend, execute

```powershell
npm run android:sync
npm run android:open
```

A URL deve conter apenas a origem HTTPS, sem /api. O aplicativo precisa de conexão com a internet para carregar dados. O site continua disponível pelo comando node server.mjs.

O projeto nativo e o APK são gerados localmente pelos comandos acima. A versão iOS ainda não está preparada.
