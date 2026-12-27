# Compass OBD Web · Jeep Compass

[Abrir o protótipo](https://r0g3rrr.github.io/compass-obd-web/) · [Aplicativo para Android](https://github.com/R0G3RRR/compass-obd)

Esta etapa é dedicada ao Jeep Compass. A referência é o Compass MP 2.0 Multijet diesel 2018, com ELM327 e CAN de 29 bits a 500 kbit/s. A página não identifica automaticamente o modelo. A conexão física com o navegador precisa de validação em cada versão.

## Uso

1. Estacione, acione o freio de estacionamento e ligue a ignição. Feche os outros aplicativos OBD.
2. Pareie o ELM327 Bluetooth clássico no Android e use o Chrome atualizado. Para USB serial, prefira Chrome no computador e ajuste a velocidade em **Configurar Jeep Compass**.
3. Escolha Bluetooth ou USB e autorize apenas a porta do adaptador. O padrão é CAN de 29 bits. A opção de 11 bits é manual e depende da versão.
4. Toque em **Verificar falhas**. Abra o código para ver os detalhes disponíveis. A demonstração usa dados fictícios.
5. Se desejar, baixe o relatório local antes de sair e revise os dados antes de compartilhar. Desconecte ao terminar. Não manuseie o celular ao dirigir.

## Escopo

- Leituras OBD-II de emissões, códigos registrados, pendentes e permanentes, luz de injeção e condições no instante da falha quando disponíveis.
- O guia local em português contém orientações para códigos selecionados. A consulta manual inclui referências de carroceria. O site não faz varredura de todos os módulos. Confirme a definição e o subtipo de cada código para o ano, motor e central do Compass.
- Sem envio dos dados do veículo, cadastro, banco compartilhado, inteligência artificial, limpeza de falhas ou acionamentos.
- As versões anteriores à 0.3 usavam também um catálogo externo. A atribuição da versão antiga está no [histórico](https://github.com/R0G3RRR/compass-obd-web/blob/4055808/README.md).

## Desenvolvimento

Execute `node --test test.mjs` com Node.js 20 ou superior. Para servir localmente, use `python -m http.server 8080 --bind 127.0.0.1` e abra http://localhost:8080. Em outros dispositivos use HTTPS.
