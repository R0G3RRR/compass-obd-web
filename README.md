# Compass OBD Web

[Abra o protótipo no Chrome](https://r0g3rrr.github.io/compass-obd-web/)

Projeto independente do aplicativo Android. Diagnóstico OBD-II somente para leitura via Web Serial, com interface em português e demonstração local.

## Teste no veículo

1. Estacione, acione o freio de estacionamento e conecte o ELM327. Ligue a ignição e feche os demais aplicativos OBD.
2. Para Bluetooth clássico (SPP), pareie o adaptador no Android. Use Chrome atualizado, com suporte a RFCOMM no Android desde a [versão 138](https://developer.chrome.com/release-notes/138). Para USB serial, prefira Chrome no computador e confira a velocidade em **Configurar conexão**. O suporte USB no Android depende do aparelho e do conversor.
3. Escolha Bluetooth ou USB e autorize somente a porta do ELM327. O seletor do navegador pode listar os dois tipos de dispositivo. O padrão é a seleção automática pelo adaptador. Se necessário, selecione manualmente o protocolo, como CAN de 29 bits a 500 kbit/s para o Compass MP 2018 diesel.
4. Confira rotação, velocidade, temperatura do líquido de arrefecimento e tensão. Use **Verificar falhas** para consultar DTCs de emissões. Para guardar as últimas 100 consultas, abra **Registro de comunicação** e baixe o relatório antes de sair da página.
5. Desconecte ao terminar. Não manuseie o celular ao dirigir.

## Limites e privacidade

- A demonstração usa respostas fictícias. Adaptadores BLE, Wi-Fi, protocolos antigos e módulos proprietários não são suportados nesta versão.
- As leituras seguem os modos 01, 02 (registro da falha em CAN), 03, 07 e 0A. Cobertura e velocidade dependem do veículo. Códigos sem descrição local exigem consulta ao fabricante. Um código isolado não confirma defeito de uma peça.
- Não apaga falhas, não faz resets e não executa testes de atuadores. A lista de consultas permitidas fica em obd.mjs.
- A página processa os dados localmente, sem conta, IA ou envio de telemetria. GitHub Pages serve os arquivos estáticos. Revise o registro antes de compartilhar.

## Compatibilidade e guia de falhas

- CAN ISO 15765-4 de 11 e 29 bits a 250 ou 500 kbit/s. Suporte experimental a ISO 9141-2, ISO 14230-4 KWP2000 e SAE J1850 PWM/VPW. Os testes são simulados. A cobertura de cada veículo e do ELM327 depende do hardware e da implementação.
- A consulta manual aceita P, B, C e U. Isso não implica que seja possível interrogar ABS, carroceria ou airbag pelo diagnóstico de emissões. Os dados congelados ficam associados ao código e à ECU informados no quadro 0.
- O catálogo contém descrições técnicas em inglês e orientações adicionais em português para falhas comuns. As definições de fabricante requerem documentação própria.
- Code data from OBD Codes List, https://obdcodeslist.com/code-data.html
- Fonte com [licença de reutilização e atribuição](https://github.com/tekseport/obd2-codes/tree/ddadc77e443ebd39182d3a89e8ed5ccd3b6f59b4). Foram excluídas faixas de fabricante e entradas reservadas. A base não substitui a referência técnica do veículo.
- [Aplicativo Compass OBD para Android](https://github.com/R0G3RRR/compass-obd).

## Desenvolvimento

Use Node.js 20 ou superior para rodar `node --test test.mjs`. Para servir localmente, execute `python -m http.server 8080 --bind 127.0.0.1` e abra http://localhost:8080. Em outros dispositivos use HTTPS.

Referência técnica do navegador — [Web Serial](https://developer.chrome.com/docs/capabilities/serial/).
