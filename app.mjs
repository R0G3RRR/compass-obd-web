import {Elm,frames,pid,faults} from './obd.mjs'
const $=id=>document.getElementById(id)
const sensors=[
 ['Rotação','rpm','010C','M3 18a10 10 0 1 1 18 0M12 14l5-6M6 12h1m5-7v2m5 5h1'],
 ['Velocidade','km/h','010D','M3 20l5-16h8l5 16M12 6v3m0 5v4'],
 ['Arrefecimento','°C','0105','M10 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0M13 17v-7M4 6h2m-2 5h2'],
 ['Tensão','V','0142','M3 7h18v12H3zM6 4h3m6 0h3M6 13h4m5 0h3m-1.5-2v4']
]
const legend={P0299:'Pressão do turbo abaixo da esperada.',P0300:'Falhas de combustão aleatórias ou em vários cilindros.',P0101:'Sinal do medidor de massa de ar fora da faixa esperada.',P0118:'Sinal alto do sensor de temperatura do líquido de arrefecimento.',P0401:'Fluxo insuficiente na recirculação de gases (EGR).',P2002:'Eficiência do filtro de partículas abaixo do limite.',P0562:'Tensão baixa no sistema elétrico.',P0420:'Eficiência do catalisador abaixo do limite.',P0087:'Pressão baixa na linha de combustível.',P0191:'Sinal de pressão do combustível fora da faixa esperada.',P0171:'Mistura pobre no banco 1.',P0128:'Temperatura do líquido abaixo da esperada para a válvula termostática.'}
const modes=[['03','Registrados'],['07','Pendentes'],['0A','Permanentes']]
const logs=[]
let current,number=0
function log(cmd,text){
  logs.push(cmd+' → '+(text||'sem resposta'))
  if(logs.length>100)logs.shift()
  $('log').textContent=logs.join('\n')
  $('log').scrollTop=$('log').scrollHeight
  $('save').disabled=false
}
function alertText(text=''){$('alert').hidden=!text;$('alert').textContent=text}
function status(state,title,hint){
  $('status').textContent=state
  $('title').textContent=title
  $('hint').textContent=hint
}
function paint(values=[]){
  $('meters').innerHTML=sensors.map(([name,unit,,path],i)=>'<article><div class="metric"><svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+name+'</div><output>'+(values[i]==null?'—':values[i].toLocaleString('pt-BR',{maximumFractionDigits:1}))+' <small>'+unit+'</small></output></article>').join('')
}
paint()
const initial=['status','title','hint'].map(id=>$(id).textContent)
function lock(b){for(const id of ['bt','usb','demo','protocol','rate'])$(id).disabled=b}
async function end(s,error){
  if(!s || current!==s)return
  current=null
  clearTimeout(s.timer)
  $('scan').disabled=true
  $('scan').textContent='Verificar falhas'
  $('session').hidden=true
  $('choices').hidden=false
  $('status').classList.remove('online')
  $('result').replaceChildren()
  $('time').textContent='Aguardando leitura'
  paint()
  status(...initial)
  alertText(error?.message)
  await s.elm?.close()
  lock(false)
}
async function connect(type){
  if(current)return
  alertText()
  if(type!=='Demo' && !navigator.serial?.requestPort){
    alertText('Web Serial indisponível. Abra no Chrome atualizado pelo link HTTPS ou teste a demonstração.')
    return
  }
  const s=current={type,paused:false,scanning:false,ready:false}
  lock(true)
  $('settings').open=false
  $('pause').textContent='Pausar leituras'
  $('result').replaceChildren()
  logs.length=0
  log('Sessão',type+' · '+new Date().toLocaleString('pt-BR'))
  try{
    if(type!=='Demo'){
      const port=await navigator.serial.requestPort()
      const bt=type==='Bluetooth'
      const info=port.getInfo()
      if((bt && info.usbVendorId!=null)||(!bt && info.bluetoothServiceClassId)){
        throw Error('A porta escolhida não corresponde à conexão. Confira o adaptador selecionado.')
      }
      status('Conectando','Identificando ELM327','Aguarde a resposta do adaptador e do veículo.')
      const elm=s.elm=new Elm(port,log,e=>end(s,e))
      await elm.open(bt?38400:Number($('rate').value))
      const id=await elm.ask('ATI')
      if(!/ELM327|ELM 327|OBDII|OBDLink|STN\d/i.test(id))throw Error('Adaptador não reconhecido. Confira a porta e a velocidade USB.')
      const protocol=$('protocol').value
      for(const cmd of ['ATD','ATE0','ATL0','ATH1','ATTP'+protocol,'ATCAF1','ATCFC1']){
        const response=await elm.ask(cmd)
        if(!/\bOK\b/i.test(response))throw Error('O adaptador recusou '+cmd+'. Veja o registro de comunicação.')
      }
      const first=await elm.ask('0100',10000)
      let addr=pid(first,0)
      if(!addr){
        const test=await elm.ask('010C',7000)
        if(pid(test,12)!=null)addr=frames(test).find(x=>x.b[0]===65&&x.b[1]===12)?.id
      }
      if(!addr)throw Error('ELM327 conectado, mas sem resposta OBD-II válida. Confira a ignição e o protocolo CAN.')
      if(current!==s)return
      status('Conectado · '+type,'Veículo conectado','CAN '+(protocol==='7'?'29':'11')+' bits · 500 kbit/s · ECU '+addr)
    }else{
      status('Demonstração','Bancada virtual','Dados fictícios para explorar o painel e simular uma consulta de falhas.')
    }
    $('choices').hidden=true
    $('session').hidden=false
    $('status').classList.add('online')
    s.ready=true
    tick(s)
  }catch(e){
    const msg=e.name==='NotFoundError'?'Seleção cancelada. Se o ELM não apareceu, confira o pareamento ou use USB no computador.':e.name==='NetworkError'?'Porta indisponível. Feche outros apps OBD e reconecte.':e.message
    await end(s,Error(msg))
  }
}
async function tick(s){
  if(current!==s || !s.ready || s.busy || document.hidden)return
  clearTimeout(s.timer)
  s.busy=true
  try{
    if(s.scanning)await scan(s)
    else if(!s.paused){
      const values=[]
      if(!s.elm){
        number++
        values.push(Math.round(822+Math.sin(number)*17),0,86+Math.round(Math.sin(number/4)),14.1+Math.sin(number)*.1)
      }else{
        for(const [,,cmd] of sensors){
          if(current!==s||s.scanning||s.paused||document.hidden)return
          values.push(pid(await s.elm.ask(cmd),parseInt(cmd.slice(2),16)))
        }
        const missing=values.every(v=>v==null)
        const fromElm=values[3]==null
        if(fromElm){
          const voltage=(await s.elm.ask('ATRV')).match(/(\d+\.?\d*)\s*V/i)
          if(voltage)values[3]=Number(voltage[1])
        }
        if(current!==s)return
        s.misses=missing?(s.misses||0)+1:0
        if(s.misses>=3)throw Error('O veículo parou de responder. Confira a ignição e reconecte.')
        alertText(missing?'Sem resposta dos sensores do veículo. Tentando novamente…':values[3]!=null && fromElm?'Tensão medida pelo adaptador ELM327.':'')
      }
      if(current!==s)return
      paint(values)
      $('time').textContent=(s.elm?'Última leitura ':'Simulação ')+new Date().toLocaleTimeString('pt-BR')
    }
  }catch(e){await end(s,e)}
  finally{
    s.busy=false
    if(current===s){
      $('scan').disabled=s.scanning
      if(!document.hidden && (s.scanning||!s.paused))s.timer=setTimeout(()=>tick(s),s.scanning?0:1100)
    }
  }
}
async function scan(s){
  const box=$('result')
  box.replaceChildren()
  for(const [mode,label] of modes){
    const raw=s.elm?await s.elm.ask(mode,7000):({'03':'18 DA F1 10 04 43 01 02 99','07':'18 DA F1 10 02 47 00','0A':'18 DA F1 10 02 4A 00'})[mode]
    if(current!==s)return
    if(!s.elm)log('Simulação '+mode,raw)
    const list=faults(raw,parseInt(mode,16))
    const article=document.createElement('article')
    const title=document.createElement('strong')
    title.textContent=(s.elm?'':'Exemplo · ')+label
    article.append(title)
    const add=text=>{const p=document.createElement('p');p.textContent=text;article.append(p)}
    if(!list.length)add('Leitura indisponível ou resposta incompleta.')
    for(const {id,codes} of list){
      if(!codes.length)add(id+' · Nenhum código retornado.')
      for(const code of codes)add(code+' · '+id+' — '+(legend[code]||'Consulte a descrição do fabricante para este código.'))
    }
    if(list.length && list.every(x=>!x.codes.length))article.className='ok'
    box.append(article)
  }
  s.scanning=false
  $('scan').textContent='Verificar novamente'
}
$('scan').onclick=()=>{
  if(!current?.ready||current.scanning)return
  current.scanning=true
  $('scan').disabled=true
  $('scan').textContent='Consultando…'
  tick(current)
}
$('pause').onclick=()=>{
  const s=current
  s.paused=!s.paused
  $('pause').textContent=s.paused?'Retomar leituras':'Pausar leituras'
  if(!s.paused)tick(s)
}
$('bt').onclick=()=>connect('Bluetooth')
$('usb').onclick=()=>connect('USB')
$('demo').onclick=()=>connect('Demo')
$('stop').onclick=()=>end(current)
$('help').onclick=()=>$('guide').showModal()
$('save').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([logs.join('\n')+'\n\n'+$('result').innerText],{type:'text/plain;charset=utf-8'}))
  a.download='compass-obd.txt'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden && current)tick(current)})
window.addEventListener('pagehide',()=>end(current))



