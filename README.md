# Compass OBD Web · Jeep Compass

[Abrir o protótipo](https://r0g3rrr.github.io/compass-obd-web/) · [Aplicativo para Android](https://github.com/R0G3RRR/compass-obd)

Esta etapa é dedicada ao Jeep Compass. A referência é o Compass MP 2.0 Multijet diesel 2018, com ELM327 e CAN de 29 bits a 500 kbit/s. A página não identifica automaticamente o modelo. A conexão física com o navegador precisa de validação em cada versão.

## Uso

1. Estacione, acione o freio de estacionamento e ligue a ignição. Feche os outros aplicativos OBD.
2. Pareie o ELM327 Bluetooth clássico no Android e use o Chrome atualizado. Para USB serial, prefira Chrome no computador e ajuste a velocidade em **Configurar Jeep Compass**.
3. Escolha Bluetooth ou USB e autorize apenas a porta do adaptador. O padrão é CAN de 29 bits. A opção de 11 bits é manual e depende da versão.
4. Toque em **Verificar falhas**. Abra o código para ver os detalhes disponíveis. A demonstração usa dados fictícios.
5. Se desejar, baixe o relatório local antes de sair e revise os dados antes de compartilhar. Desconecte ao terminar. Não manuseie o celular ao dirigir.

## Escopo (v1.0.12)

- Leituras OBD-II ao vivo com semáforo de status (Normal, Atenção e Perigo) e controle de atualização automática no topo.
- Varredura de falhas OBD-II + UDS nos 5 módulos compatíveis com ELM327 Bluetooth comum (`ECM`, `TCM`, `IPC`, `BCM` e `RFH`), com recuperação automática de corte de resposta e filtro de testes incompletos.
- Leitura somente-leitura de DPF, vida útil do óleo e histórico acumulado de regenerações da ECM (Compass Diesel).
- Guia local em português com suporte a subtipos elétricos FTB (ex.: `U110D-00`, `B259A-49`).
- 100% somente leitura: sem envio de dados, cadastro, limpeza de falhas ou acionamentos.

## Desenvolvimento

Execute `node --test test.mjs` com Node.js 20 ou superior. Para servir localmente, use `python -m http.server 8080 --bind 127.0.0.1` e abra http://localhost:8080. Em outros dispositivos use HTTPS.
