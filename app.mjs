import {card,total} from './guide.mjs?v=3'
import {Elm,frames,pid,faults,protocols,monitors,dtc} from './obd.mjs?v=3'
const $=id=>document.getElementById(id)
const sensors=[
 ['Rotação','rpm','010C','M3 18a10 10 0 1 1 18 0M12 14l5-6M6 12h1m5-7v2m5 5h1'],
 ['Velocidade','km/h','010D','M3 20l5-16h8l5 16M12 6v3m0 5v4'],
 ['Arrefecimento','°C','0105','M10 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0M13 17v-7M4 6h2m-2 5h2'],
 ['Tensão','V','0142','M3 7h18v12H3zM6 4h3m6 0h3M6 13h4m5 0h3m-1.5-2v4']
]
const modes=[['03','Registrados'],['07','Pendentes'],['0A','Permanentes']]
const logs=[]
let lastReport=''
let current,number=0
function log(cmd,text){
  if(text)text=text.split(/\r?\n|\r/).map(line=>{
    const value=line.trim().replace(/SEARCHING\.*/i,'Procurando sinal…')
    if(!value || value===cmd || /^(?:[A-F0-9 ]+|ELM\s?327 v?[0-9.]+|[0-9.]+V)$/i.test(value))return value
    return ({'NO DATA':'Sem dados','OK':'Confirmado','CAN ERROR':'Erro na rede CAN','UNABLE TO CONNECT':'Não foi possível conectar','STOPPED':'Interrompido','BUS INIT: ERROR':'Falha ao iniciar a comunicação','BUFFER FULL':'Memória do adaptador cheia','?':'Comando não reconhecido'})[value.toUpperCase()]||'Resposta não reconhecida'
  }).join('\n')
  logs.push(cmd+' → '+(text||'sem resposta'))
  if(logs.length>100)logs.shift()
  $('log').textContent=logs.join('\n')
  $('log').scrollTop=$('log').scrollHeight
  $('save').disabled=false
}
function message(error){
  if(!error)return ''
  if(error.name==='SecurityError'||error.name==='NotAllowedError')return 'O navegador não autorizou o acesso à porta serial.'
  if(error.name==='Error' && /^(Sem resposta para|Adaptador não|A porta|O adaptador|ELM327 conectado|O veículo|A conexão|Desconectado|Consulta indisponível)/.test(error.message))return error.message
  return 'Não foi possível manter a conexão. Confira a porta, o adaptador e as permissões do navegador.'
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
  alertText(typeof error==='string'?error:message(error))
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
  const s=current={type,protocol:7,paused:false,scanning:false,ready:false}
  lock(true)
  $('settings').open=false
  $('pause').textContent='Pausar leituras'
  $('result').replaceChildren()
  lastReport=''
  logs.length=0
  log('Jeep Compass', (type==='Demo'?'Demonstração':type)+' · '+new Date().toLocaleString('pt-BR'))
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
      const protocol=s.protocol=Number($('protocol').value)
      for(const cmd of ['ATD','ATE0','ATL0','ATH1','ATM0','ATTP'+protocol,'ATCAF1','ATCFC1']){
        const response=await elm.ask(cmd)
        if(!/\bOK\b/i.test(response) && !['ATM0','ATCAF1','ATCFC1'].includes(cmd))throw Error('O adaptador recusou '+cmd+'. Veja o registro de comunicação.')
      }
      const first=await elm.ask('0100',12000)
      let addr=pid(first,0,protocol)
      if(!addr){
        const test=await elm.ask('010C',10000)
        if(pid(test,12,protocol)!=null)addr=frames(test,protocol).find(x=>x.b[0]===65&&x.b[1]===12)?.id
      }
      if(!addr)throw Error('ELM327 conectado, mas sem resposta OBD-II válida. Confira a ignição e o protocolo.')
      if(current!==s)return
      s.protocolName=protocols[protocol]
      log('Protocolo',s.protocolName)
      status('Conectado · '+type,'Veículo conectado',s.protocolName+' · ECU '+addr)
    }else{
      status('Demonstração','Bancada virtual','Dados fictícios para explorar o painel e simular uma consulta de falhas.')
    }
    $('choices').hidden=true
    $('session').hidden=false
    $('status').classList.add('online')
    s.ready=true
    tick(s)
  }catch(e){
    const msg=e.name==='NotFoundError'?'Seleção cancelada. Se o ELM não apareceu, confira o pareamento ou use USB no computador.':e.name==='NetworkError'?'Porta indisponível. Feche outros aplicativos OBD e reconecte.':message(e)
    await end(s,msg)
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
          values.push(pid(await s.elm.ask(cmd),parseInt(cmd.slice(2),16),s.protocol))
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
  const mil=monitors(s.elm?await s.elm.ask('0101',7000):'18DAF11006410181000000',s.protocol)
  if(current!==s)return
  const line=(where,text)=>{
    const p=document.createElement('p')
    p.textContent=text
    where.append(p)
  }
  if(!mil.length)line(box,'Estado da luz de injeção indisponível.')
  for(const m of mil)line(box,(s.elm?'':'Exemplo · ')+m.id+' · Luz de injeção '+(m.mil?'solicitada':'não solicitada')+' · '+m.count+' código(s) informado(s)')
  const meanings={
    '03':'A central confirmou a falha. Ela pode já não estar ativa.',
    '07':'A central detectou uma condição que ainda pode precisar de confirmação.',
    '0A':'Pode persistir após o reparo até que o veículo confirme a correção.'
  }
  let anyStored=false
  for(const [mode,label] of modes){
    const raw=s.elm?await s.elm.ask(mode,7000):({'03':'18 DA F1 10 04 43 01 02 99','07':'18 DA F1 10 02 47 00','0A':'18 DA F1 10 02 4A 00'})[mode]
    if(current!==s)return
    if(!s.elm)log('Simulação '+mode,raw)
    const list=faults(raw,parseInt(mode,16),s.protocol)
    const article=document.createElement('article')
    const title=document.createElement('strong')
    title.textContent=(s.elm?'':'Exemplo · ')+label
    article.append(title)
    const codesById=new Map()
    for(const {id,codes} of list){
      if(!codesById.has(id))codesById.set(id,new Set())
      for(const code of codes)codesById.get(id).add(code)
    }
    let incomplete=!list.length
    if(!list.length)line(article,'Leitura indisponível ou resposta incompleta.')
    if(mode==='03'){
      for(const m of mil){
        if(m.count>(codesById.get(m.id)?.size||0)){
          incomplete=true
          line(article,'Leitura parcial da ECU '+m.id+'. O total informado é maior que o recebido.')
        }
      }
    }
    if(list.some(x=>x.codes.length))line(article,meanings[mode])
    for(const [id,codes] of codesById){
      if(!codes.size && !incomplete)line(article,id+' · Nenhum código retornado.')
      if(codes.size){
        if(mode==='03')anyStored=true
        line(article,'ECU '+id)
        for(const code of codes)article.append(card(code))
      }
    }
    if(!incomplete && list.every(x=>!x.codes.length))article.className='ok'
    box.append(article)
  }
  if(anyStored){
    const readFreeze=async cmd=>{
      const demo={'020200':'7E8 05 42 02 00 02 99','020C00':'7E8 05 42 0C 00 25 80','020D00':'7E8 04 42 0D 00 3C','020500':'7E8 04 42 05 00 7E'}
      const raw=s.elm?await s.elm.ask(cmd,6500):demo[cmd].replace('7E8','18DAF110')
      return frames(raw).filter(x=>x.b[0]===66 && x.b[1]===parseInt(cmd.slice(2,4),16) && x.b[2]===0)
    }
    const frozen=(await readFreeze('020200')).filter(x=>x.b.length>=5 && (x.b[3]||x.b[4]))
    if(current!==s)return
    if(!frozen.length)line(box,'Dados do instante da falha indisponíveis.')
    else{
      const samples=[]
      for(const cmd of ['020C00','020D00','020500']){
        samples.push(await readFreeze(cmd))
        if(current!==s)return
      }
      for(const {id,b} of frozen){
        const out=document.createElement('article')
        const heading=document.createElement('strong')
        heading.textContent=(s.elm?'':'Exemplo · ')+'Instante da falha '+dtc(b[3],b[4])+' · ECU '+id
        out.append(heading)
        const [rpm,speed,temp]=samples.map(arr=>arr.find(x=>x.id===id)?.b||[])
        const vals=[]
        if(rpm.length>=5)vals.push(Math.round((rpm[3]*256+rpm[4])/4)+' rpm')
        if(speed.length>=4)vals.push(speed[3]+' km/h')
        if(temp.length>=4)vals.push((temp[3]-40)+' °C de arrefecimento')
        line(out,vals.join(' · ')||'Sem sensores disponíveis para este registro.')
        box.append(out)
      }
    }
  }
  s.scanning=false
  $('scan').textContent='Verificar novamente'
  lastReport=Array.from(box.querySelectorAll('p,strong,summary,b')).map(n=>n.textContent).join('\n')
}
$('scan').onclick=()=>{
  if(!current?.ready||current.scanning)return
  current.scanning=true
  lastReport=''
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
  a.href=URL.createObjectURL(new Blob([logs.join('\n')+'\n\n'+lastReport],{type:'text/plain;charset=utf-8'}))
  a.download='compass-obd.txt'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden && current)tick(current)})
window.addEventListener('pagehide',()=>end(current))




$('total').textContent=total.toLocaleString('pt-BR')
$('lookup').onsubmit=e=>{
  e.preventDefault()
  const code=$('code').value.trim().toUpperCase()
  const output=$('answer')
  if(!/^[PCBU][0-3][0-9A-F]{3}$/.test(code)){
    output.textContent='Use cinco caracteres, como P0299, U0100 ou P0A80.'
    return
  }
  $('code').value=code
  output.replaceChildren(card(code,true))
}
