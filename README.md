# Compass OBD Web

[Abra o protótipo no Chrome](https://r0g3rrr.github.io/compass-obd-web/)

Projeto independente do aplicativo Android. Diagnóstico OBD-II somente para leitura via Web Serial, com interface em português e demonstração local.

## Teste no veículo

1. Estacione, acione o freio de estacionamento e conecte o ELM327. Ligue a ignição e feche os demais aplicativos OBD.
2. Para Bluetooth clássico (SPP), pareie o adaptador no Android. Use Chrome atualizado, com suporte a RFCOMM no Android desde a [versão 138](https://developer.chrome.com/release-notes/138). Para USB serial, prefira Chrome no computador e confira a velocidade em **Configurar conexão**. O suporte USB no Android depende do aparelho e do conversor.
3. Escolha Bluetooth ou USB e autorize somente a porta do ELM327. O seletor do navegador pode listar os dois tipos de dispositivo. O padrão é CAN de 29 bits a 500 kbit/s. Para outros veículos compatíveis, existe a opção de 11 bits a 500 kbit/s.
4. Confira rotação, velocidade, temperatura do líquido de arrefecimento e tensão. Use **Verificar falhas** para consultar DTCs de emissões. Para guardar as últimas 100 consultas, abra **Registro de comunicação** e baixe o relatório antes de sair da página.
5. Desconecte ao terminar. Não manuseie o celular ao dirigir.

## Limites e privacidade

- A demonstração usa respostas fictícias. Adaptadores BLE, Wi-Fi, protocolos antigos e módulos proprietários não são suportados nesta versão.
- As leituras seguem os modos 01, 03, 07 e 0A. Cobertura e velocidade dependem do veículo. Códigos sem descrição local exigem consulta ao fabricante. Um código isolado não confirma defeito de uma peça.
- Não apaga falhas, não faz resets e não executa testes de atuadores. A lista de consultas permitidas fica em obd.mjs.
- A página processa os dados localmente, sem conta, IA ou envio de telemetria. GitHub Pages serve os arquivos estáticos. Revise o registro antes de compartilhar.

## Desenvolvimento

Use Node.js 20 ou superior para rodar `node --test test.mjs`. Para servir localmente, execute `python -m http.server 8080 --bind 127.0.0.1` e abra http://localhost:8080. Em outros dispositivos use HTTPS.

Referência técnica do navegador — [Web Serial](https://developer.chrome.com/docs/capabilities/serial/).
