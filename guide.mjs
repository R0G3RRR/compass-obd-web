const entries={}
function add(list,title,meaning,causes,check){
  for(const code of list.split(' '))entries[code]={title,meaning,causes,check}
}
add('P0299','Pressão do turbo abaixo da esperada','O motor recebeu menos pressão de ar que a solicitada. Pode haver perda de potência.','Fuga no resfriador do ar de admissão ou nas mangueiras, sensor MAP impreciso ou controle do turbo.','Compare a pressão solicitada com a medida e verifique a estanqueidade da admissão antes de condenar o turbo.')
add('P0234','Pressão do turbo acima da esperada','A pressão de sobrealimentação passou do limite previsto.','Atuador preso, válvula de controle ou leitura incorreta de pressão.','Peça a comparação entre pressão solicitada e medida e a avaliação do comando do atuador.')
add('P0100 P0101 P0102 P0103 P0104','Medição de ar (MAF)','A central registrou um problema no sinal que mede o ar admitido.','Entrada de ar após o sensor, filtro obstruído, conector ou sensor de fluxo.','Confira o duto, o filtro de ar e o conector. Compare a leitura com a referência do fabricante.')
add('P0105 P0106 P0107 P0108 P0109','Pressão de admissão (MAP)','O sinal de pressão do coletor apresentou uma anomalia.','Passagem obstruída, chicote, alimentação elétrica ou sensor MAP.','Com a ignição ligada e motor parado, compare a pressão do coletor com a pressão atmosférica local.')
add('P0115 P0116 P0117 P0118 P0119','Temperatura do líquido de arrefecimento','O sinal de temperatura do motor está fora do comportamento esperado.','Sensor, mau contato ou chicote danificado.','Com o motor totalmente frio, compare a temperatura lida com a ambiente. O código não mede o nível do líquido.')
add('P0128','Aquecimento abaixo do esperado','O motor não atingiu a temperatura esperada no tempo previsto.','Válvula termostática aberta ou leitura de temperatura imprecisa.','Registre a curva de aquecimento e solicite a avaliação do termostato e do sensor.')
add('P0171 P0174','Mistura pobre','A central precisou corrigir uma mistura com excesso de ar em relação ao combustível.','Ar não medido, pressão de combustível baixa ou leitura incorreta da sonda.','Compare correções de mistura em marcha lenta e em outras condições registradas pela oficina.')
add('P0172 P0175','Mistura rica','A proporção de combustível ficou acima do esperado.','Injetor com vazamento, pressão de combustível alta ou leitura de ar incorreta.','Confira as correções de mistura e solicite teste de pressão e estanqueidade.')
add('P0300','Falhas de combustão em múltiplos cilindros','A rotação indica combustão irregular sem um único cilindro definido.','Ignição em motores Otto, alimentação, entrada de ar ou compressão.','Verifique se há códigos de cilindro específicos e compare os contadores de falhas.')
for(let i=1;i<=4;i++){
  const suffix=String(i).padStart(2,'0')
  add('P03'+suffix,'Falha de combustão no cilindro '+i,'A contribuição desse cilindro foi irregular.','Ignição quando aplicável, injetor ou perda de compressão.','Confirme a numeração dos cilindros e compare ignição, injeção e compressão com os demais.')
  add('P02'+suffix,'Circuito do injetor '+i,'A central detectou uma falha elétrica no comando do injetor.','Conector, chicote, bobina ou estágio de comando.','Solicite teste elétrico conforme a especificação. O código não comprova entupimento.')
  add('P06'+(70+i),'Pré-aquecimento do cilindro '+i,'O circuito da vela aquecedora do diesel apresentou falha.','Vela, conector ou módulo de pré-aquecimento.','Compare os circuitos das velas segundo o procedimento da montadora.')
}
add('P0420 P0430','Eficiência do catalisador abaixo do limite','A central detectou conversão de gases abaixo do previsto.','Vazamento no escapamento, mistura incorreta, sonda ou catalisador degradado.','Investigue primeiro falhas de combustão e mistura. Depois compare as sondas antes e depois do catalisador.')
add('P0401 P0402','Fluxo de recirculação de gases (EGR)','O fluxo de gases recirculados ficou diferente do esperado.','Passagens com depósitos, válvula presa, controle ou medição de ar.','Compare posição comandada e real da EGR e confira as passagens.')
add('P2002 P2463','Filtro de partículas (DPF)','O sistema identificou eficiência baixa ou restrição por fuligem, conforme o código.','Acúmulo de fuligem, fuga no escape ou medição de pressão incorreta.','Confira pressão diferencial e histórico de regenerações. O código sozinho não justifica uma regeneração forçada.')
add('P2452 P2453 P2454 P2455','Pressão no filtro de partículas','Há uma anomalia no sinal usado para estimar a restrição do filtro.','Mangueiras de pressão, conector ou sensor diferencial.','Compare o sinal com o motor parado e a referência da montadora antes de avaliar o filtro.')
add('P242A','Temperatura dos gases de escape','A central identificou falha no circuito de temperatura do escape.','Sensor ou chicote exposto a calor.','Confirme a localização do sensor no diagrama da versão e compare as leituras a frio.')
add('P0087 P0088 P0191','Pressão na linha de combustível','A pressão medida ou o sinal do sensor divergiu do esperado.','Filtro, alimentação, regulador, sensor ou bomba.','Solicite comparação entre pressão real e desejada. Não abra linhas de alta pressão.')
add('P252F','Nível de óleo acima do limite','A central registrou nível excessivo de óleo.','Excesso no abastecimento, diluição por combustível ou leitura imprecisa.','Confira o nível pelo procedimento do manual e investigue qualquer aumento desde a última troca.')
add('P0562 P0563','Tensão elétrica fora da faixa','A tensão de alimentação saiu da faixa prevista pela central.','Bateria, sistema de carga, terminais ou aterramento.','Compare a tensão da central com a medição nos terminais e solicite teste do sistema de carga.')
add('P0460','Circuito do marcador de combustível','A central detectou uma falha no sinal de nível de combustível.','Boia, conector ou chicote.','Compare o nível indicado com o histórico de abastecimento e solicite teste do circuito.')
add('P0440 P0441 P0442 P0455 P0456','Sistema de vapores do combustível','O controle de vapores identificou uma anomalia de fluxo ou vedação.','Tampa quando existente, linhas de vapor ou válvula de purga.','Verifique o fechamento da tampa e solicite teste de estanqueidade do sistema EVAP.')
add('U0001 U0002 U0100 U0101 U0140','Comunicação entre centrais','Um módulo registrou problema na rede ou perda de comunicação.','Queda de tensão, alimentação do módulo, conectores ou rede CAN.','Registre qual central gerou o código e verifique a bateria antes de investigar a rede com scanner específico.')
add('P0016 P0017 P0018 P0019','Sincronismo do motor','A posição do comando de válvulas não corresponde à do virabrequim.','Sincronismo mecânico, variador de fase, alimentação de óleo ou sinal dos sensores.','Solicite correlação dos sinais e verificação do sincronismo antes de trocar sensores.')
add('P0335 P0336 P0337 P0338 P0339','Sensor de rotação do motor','A central identificou anomalia no sinal de posição do virabrequim.','Chicote, conector, sensor de rotação ou roda fônica.','Peça a verificação do sinal de rotação e da alimentação do sensor durante a partida.')
add('P0340 P0341 P0342 P0343 P0344','Sensor de fase','O sinal de posição do comando de válvulas apresentou falha.','Sensor, circuito ou sincronismo do motor.','Confira se há códigos de sincronismo e solicite teste comparativo com o sinal do virabrequim.')
add('P0130 P0131 P0132 P0133 P0134 P0135 P0136 P0137 P0138 P0139 P0140 P0141','Sonda de oxigênio','A falha envolve a sonda lambda do banco 1 ou seu circuito de aquecimento.','Chicote, aquecedor, fuga de gases ou alterações da mistura, conforme o código.','Identifique a sonda pelo número na descrição técnica e diferencie falha do aquecedor de falha no sinal.')
add('P0700','Solicitação da central do câmbio','O controle da transmissão solicitou o acendimento da luz de falha.','Existe um registro na central de transmissão que requer identificação própria.','Solicite a leitura específica do módulo do câmbio. Este código sozinho não indica qual componente falhou.')
add('P0A80','Bateria de tração do híbrido','O monitor da bateria de alta tensão identificou uma condição de falha.','Desequilíbrio entre blocos, degradação ou problema na medição.','Procure uma oficina habilitada em alta tensão. Não abra o conjunto. O código não substitui a avaliação dos blocos.')
add('P0500 P0501 P0502 P0503','Sinal de velocidade','A velocidade enviada à central se mostrou inconsistente ou ausente.','Sensor de velocidade, alimentação ou comunicação com o módulo que fornece o sinal.','Identifique a origem da informação nessa versão. A consulta genérica não cobre os sensores individuais do ABS.')
add('P0351 P0352 P0353 P0354','Circuito de bobina de ignição','A central registrou uma anomalia elétrica na ignição.','Bobina, alimentação, terminais, chicote ou estágio de comando.','Verifique no esquema do veículo a correspondência da letra da bobina com os cilindros.')
add('B161A B1626 B162A B162E','Iluminação externa do Compass','No guia do Compass MP, esses códigos estão associados ao circuito das luzes externas.','Lâmpada, mau contato no soquete ou corrente diferente da prevista.','Confirme a função da saída pela identificação da central de carroceria e pelo ano do Compass. Esta é uma referência para consulta manual.')
add('B1012 B11C0','Carroceria e alarme do Compass','O guia do Compass MP relaciona esses registros ao alarme ou a um circuito auxiliar da carroceria.','Conectores, sirene ou configuração de acessórios.','Confirme o módulo e o subtipo de falha com um diagnóstico específico da Jeep.')
add('U110D','Comunicação com a sirene do alarme (BCM)','A central da carroceria (BCM) perdeu comunicação com a sirene eletrônica do alarme antifurto.','Bateria interna da sirene descarregada, oxidação no conector, fusível ou queda de tensão da bateria 12 V.','Verifique a bateria principal, o fusível e o conector da sirene. Não impede rodar com o carro.')
add('B259A','Módulo de Rádio-Frequência (RFH — Chave / TPMS)','O módulo RFH (chave presencial Keyless e sensores de pressão dos pneus TPMS) registrou falha interna ou de componente ligado a ele.','Sensor TPMS com bateria fraca/danificado, queda de tensão 12 V ou falha eletrônica interna do módulo RFH.','Confira a bateria 12 V, a pilha da chave presencial e a leitura dos 4 sensores TPMS no painel.')
const ftbMap={
 '00':'Falha geral sem subtipo elétrico específico','11':'Curto-circuito para o terra (negativo)',
 '12':'Curto-circuito para o positivo (+12 V)','13':'Circuito aberto (conector solto ou fio partido)',
 '14':'Curto ao terra ou circuito aberto','15':'Curto ao positivo ou circuito aberto',
 '16':'Tensão abaixo do mínimo','17':'Tensão acima do máximo','19':'Corrente acima do limite',
 '29':'Sinal inválido ou incoerente','2F':'Sinal intermitente (mau contato)',
 '49':'Falha eletrônica interna do componente','86':'Sinal inválido na rede CAN',
 '87':'Mensagem ausente na rede CAN'
}
const detail={
 P0087:'Pressão de combustível abaixo do previsto', P0088:'Pressão de combustível acima do previsto', P0191:'Sensor de pressão de combustível fora da faixa',
 P0401:'Fluxo insuficiente', P0402:'Fluxo excessivo', P0562:'Tensão baixa', P0563:'Tensão alta',
 P2002:'Eficiência abaixo do limite no banco 1', P2463:'Restrição por acúmulo de fuligem',
 P242A:'Banco 1, sensor 3', P0420:'Banco 1', P0430:'Banco 2',
 P0171:'Banco 1',P0172:'Banco 1',P0174:'Banco 2',P0175:'Banco 2',
 P0440:'Falha no sistema',P0441:'Fluxo de purga incorreto',P0442:'Vazamento pequeno',P0455:'Vazamento grande',P0456:'Vazamento muito pequeno',
 U0001:'Barramento CAN de alta velocidade',U0002:'Desempenho do barramento CAN de alta velocidade',
 U0100:'Comunicação perdida com a central do motor',U0101:'Comunicação perdida com a central do câmbio',U0140:'Comunicação perdida com a central de carroceria'
}
for(const first of [100,105,115,335,340,2452]){
  const names=['Falha no circuito','Faixa ou desempenho inadequado','Sinal baixo','Sinal alto','Sinal intermitente']
  names.forEach((name,i)=>{detail['P'+String(first+i).padStart(4,'0')]=name})
}
for(let i=0;i<12;i++){
  const sensor=i<6?1:2
  detail['P0'+(130+i)]='Banco 1, sensor '+sensor+' · '+['Falha no circuito','Tensão baixa','Tensão alta','Resposta lenta','Sem atividade','Circuito do aquecedor'][i%6]
}
for(let i=0;i<4;i++){
  detail['P035'+(1+i)]='Bobina '+ 'ABCD'[i]+' · circuito primário ou secundário'
  detail['P00'+(16+i)]='Banco '+(i<2?1:2)+' · sensor '+(i%2?'B':'A')
}
const systems={P:'Motor e transmissão',C:'Chassi',B:'Carroceria',U:'Comunicação'}
export const total=Object.keys(entries).length
export function lookup(code){
  const [base,ftb]=code.toUpperCase().split('-')
  const system=systems[base[0]]
  const specific=/^(P1|P3[0-3]|[BCU][12])/.test(base)
  const title=specific?'Definição da montadora':'Sem definição confirmada'
  const check='Confirme o código com a documentação técnica da Jeep para o ano, a motorização e a central do seu Compass.'
  const ftbNote=ftb&&ftbMap[ftb]?ftb+' · '+ftbMap[ftb]:null
  return {system,description:detail[base]||null,ftbNote,title,check,...entries[base]}
}
function element(tag,text){
  const node=document.createElement(tag)
  node.textContent=text
  return node
}
export function card(code,open=false,extra={}){
  const data=lookup(code)
  const box=document.createElement('details')
  box.className='fault'+(extra.critical?' critical':'')
  box.open=open
  const flags=extra.flags?.length?' ['+extra.flags.join(' · ')+']':''
  box.append(element('summary',code+' · '+data.title+flags))
  const field=(label,value)=>{
    if(value)box.append(element('b',label),element('p',value))
  }
  field('Módulo',extra.module)
  field('Sistema',data.system)
  field('O que significa',data.meaning)
  field('Detalhe do código',data.description)
  field('Subtipo elétrico (FTB)',data.ftbNote)
  field('Possíveis causas',data.causes)
  field('O que verificar',data.check)
  const copy=element('button','Copiar código')
  copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(code);copy.textContent='Código copiado'}
    catch{copy.textContent='Selecione o código acima'}
  }
  box.append(copy)
  return box
}
