import {card,total} from './guide.mjs?v=4'
import {Elm,frames,pid,did,decodeDiesel,faults,udsFaults,udsModules,protocols,monitors,dtc} from './obd.mjs?v=4'
const $=id=>document.getElementById(id)
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const sensors=[
 ['Rotação','rpm','010C','M3 18a10 10 0 1 1 18 0M12 14l5-6M6 12h1m5-7v2m5 5h1'],
 ['Velocidade','km/h','010D','M3 20l5-16h8l5 16M12 6v3m0 5v4'],
 ['Arrefecimento','°C','0105','M10 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0M13 17v-7M4 6h2m-2 5h2'],
 ['Tensão','V','0142','M3 7h18v12H3zM6 4h3m6 0h3M6 13h4m5 0h3m-1.5-2v4']
]
const modes=[['03','Registrados'],['07','Pendentes'],['0A','Permanentes']]
const dpfDids=['18E4','3813','3807','18A4','18A5','380A','3808','18A6','2001']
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
  if(logs.length>150)logs.shift()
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
function sensorLevel(idx,val){
  if(val==null)return null
  if(idx===2)return val>=102?['danger','✕ Perigo']:val>=98?['warn','▲ Atenção']:['ok','✓ Normal']
  if(idx===3)return val<11.5?['danger','✕ Perigo']:val<11.8?['warn','▲ Atenção']:['ok','✓ Normal']
  return ['ok','✓ Normal']
}
function paint(values=[]){
  $('meters').innerHTML=sensors.map(([name,unit,,path],i)=>{
    const lvl=sensorLevel(i,values[i])
    const cls=lvl?lvl[0]:''
    const pill=lvl?'<span class="state '+cls+'">'+lvl[1]+'</span>':''
    return '<article class="'+cls+'"><div class="metric"><svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+name+'</div><output>'+(values[i]==null?'—':values[i].toLocaleString('pt-BR',{maximumFractionDigits:1}))+' <small>'+unit+'</small></output>'+pill+'</article>'
  }).join('')
}
function fmtDur(sec){
  if(sec==null)return '—'
  if(sec<60)return sec+' s'
  return Math.floor(sec/60)+' min '+String(sec%60).padStart(2,'0')+' s'
}
function paintDpf(d){
  const box=$('dpfResult')
  box.replaceChildren()
  if(!d)return
  const estOdo=d.odometerKm!=null&&d.lastRegenKm!=null&&d.odometerKm>=d.lastRegenKm?(d.odometerKm-d.lastRegenKm).toFixed(1).replace('.',',')+' km':'—'
  const sootCls=d.sootPct==null?'':d.sootPct>=85?'danger':d.sootPct>=65?'warn':'ok'
  const sootTag=d.sootPct==null?'':d.sootPct>=85?'✕ Perigo':d.sootPct>=65?'▲ Atenção':'✓ Normal'
  const oilCls=d.oilPct==null?'':d.oilPct<15?'danger':d.oilPct<40?'warn':'ok'
  const oilTag=d.oilPct==null?'':d.oilPct<15?'✕ Perigo':d.oilPct<40?'▲ Atenção':'✓ Normal'
  const items=[
    ['Obstrução DPF',d.sootPct==null?'—':d.sootPct.toLocaleString('pt-BR')+' %',sootCls,sootTag],
    ['Vida útil do óleo',d.oilPct==null?'—':d.oilPct.toLocaleString('pt-BR')+' %',oilCls,oilTag],
    ['Distância última regen.',d.lastRegenKm==null?'—':d.lastRegenKm.toLocaleString('pt-BR')+' km','',''],
    ['Hodômetro estim. última',estOdo,'',''],
    ['Regenerações concluídas',d.totalRegens==null?'—':String(d.totalRegens),'',''],
    ['Interrompidas ao desligar',d.interruptedRegens==null?'—':String(d.interruptedRegens),d.interruptedRegens>5?'warn':'',''],
    ['Duração média (ECM)',fmtDur(d.avgDurationSec),'',''],
    ['Temperatura média (ECM)',d.avgTempC==null?'—':d.avgTempC.toLocaleString('pt-BR')+' °C','',''],
    ['Distância com alerta DPF',d.warningKm==null?'—':d.warningKm+' km','',''],
    ['Odômetro real (ECM)',d.odometerKm==null?'—':d.odometerKm.toLocaleString('pt-BR')+' km','','']
  ]
  const grid=document.createElement('div')
  grid.className='dpfGrid'
  for(const [label,val,cls,tag] of items){
    const tile=document.createElement('div')
    tile.className='dpfTile'+(cls?' '+cls:'')
    const sm=document.createElement('small'); sm.textContent=label
    const st=document.createElement('strong'); st.textContent=val
    tile.append(sm,st)
    if(tag){
      const sp=document.createElement('span'); sp.className='state '+cls; sp.textContent=tag
      tile.append(sp)
    }
    grid.append(tile)
  }
  box.append(grid)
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
  $('readDpf').disabled=true
  $('readDpf').textContent='Ler dados do motor (DPF / Óleo)'
  $('dpfHint').textContent='Consulte obstrução do DPF, vida útil do óleo e totais acumulados da central do motor (ECM). Leitura automática ao conectar.'
  $('session').hidden=true
  $('liveWrap').hidden=true
  $('choices').hidden=false
  $('status').classList.remove('online')
  $('result').replaceChildren()
  $('dpfResult').replaceChildren()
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
  const s=current={type,protocol:7,paused:false,scanning:false,readingDpf:true,dpfLoaded:false,ready:false}
  lock(true)
  $('settings').open=false
  $('liveToggle').checked=true
  $('result').replaceChildren()
  $('dpfResult').replaceChildren()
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
      for(const cmd of ['ATD','ATE0','ATL0','ATH1','ATM0','ATTP'+protocol,'ATCAF1','ATCFC1','ATST7D','ATAT0']){
        const response=await elm.ask(cmd)
        if(!/\bOK\b/i.test(response) && !['ATM0','ATCAF1','ATCFC1','ATST7D','ATAT0'].includes(cmd))throw Error('O adaptador recusou '+cmd+'. Veja o registro de comunicação.')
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
      status('Demonstração','Bancada virtual','Dados simulados do Compass 2.0 Diesel com UDS nos 5 módulos e histórico DPF.')
    }
    $('choices').hidden=true
    $('session').hidden=false
    $('liveWrap').hidden=false
    $('status').classList.add('online')
    s.ready=true
    tick(s)
  }catch(e){
    const msg=e.name==='NotFoundError'?'Seleção cancelada. Se o ELM não apareceu, confira o pareamento ou use USB no computador.':e.name==='NetworkError'?'Porta indisponível. Feche outros aplicativos OBD e reconecte.':message(e)
    await end(s,msg)
  }
}
async function readDpfNow(s){
  $('readDpf').disabled=true
  $('readDpf').textContent='Consultando ECM…'
  try{
    let rawMap={}
    if(!s.elm){
      rawMap={
        '18E4':[0x0F,0xB9],
        '3813':[0xFD,0x70],
        '3807':[0x00,0x0E,0x4C],
        '18A4':[0x03,0x91],
        '18A5':[0x01],
        '380A':[0x04,0xAB],
        '3808':[0x86,0x04],
        '18A6':[0x00,0x01],
        '2001':[0x0F,0xBE,0x8B]
      }
      log('Simulação ECM DPF','3807=366,0 km · 18A4=913 regens · 3813=99,0% óleo')
    }else if(s.protocol===7){
      await s.elm.ask('ATCP18')
      await s.elm.ask('ATCRA18DAF110')
      await s.elm.ask('ATSHDA10F1')
      let usedAr=false
      for(const code of dpfDids){
        if(current!==s)return
        let res=did(await s.elm.ask('22'+code,3000),'10',code)
        if(!res && !usedAr){
          usedAr=true
          await s.elm.ask('ATAR')
          await s.elm.ask('ATSTFF')
          await s.elm.ask('ATSHDA10F1')
          await wait(250)
          res=did(await s.elm.ask('22'+code,3500),'10',code)
        }
        if(res)rawMap[code]=res
      }
      // Retry dos DIDs iniciais que possam ter falhado na janela pós-troca de cabeçalho
      for(const code of ['18E4','3813','3807']){
        if(!rawMap[code] && current===s){
          const res=did(await s.elm.ask('22'+code,3000),'10',code)
          if(res)rawMap[code]=res
        }
      }
      await s.elm.ask('ATAR')
      await s.elm.ask('ATSHDB33F1')
    }
    if(current!==s)return
    const data=decodeDiesel(rawMap)
    paintDpf(data)
    const complete=data.sootPct!=null && data.oilPct!=null
    s.dpfLoaded=complete
    $('dpfHint').textContent=complete
      ?'Dados atualizados automaticamente nesta conexão ('+new Date().toLocaleTimeString('pt-BR')+').'
      :'Leitura parcial da ECM. Toque abaixo para tentar novamente.'
    $('readDpf').textContent=complete?'Dados da ECM atualizados':'Ler dados do motor (DPF / Óleo)'
    $('readDpf').disabled=complete
  }finally{
    s.readingDpf=false
  }
}
async function tick(s){
  if(current!==s || !s.ready || s.busy || document.hidden)return
  clearTimeout(s.timer)
  s.busy=true
  try{
    if(s.scanning)await scan(s)
    else if(s.readingDpf)await readDpfNow(s)
    else if(!s.paused){
      const values=[]
      if(!s.elm){
        number++
        values.push(Math.round(822+Math.sin(number)*17),0,88+Math.round(Math.sin(number/4)),14.1+Math.sin(number)*.1)
      }else{
        for(const [,,cmd] of sensors){
          if(current!==s||s.scanning||s.readingDpf||s.paused||document.hidden)return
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
      $('readDpf').disabled=s.readingDpf||s.dpfLoaded
      if(!document.hidden && (s.scanning||s.readingDpf||!s.paused))s.timer=setTimeout(()=>tick(s),s.scanning||s.readingDpf?0:1100)
    }
  }
}
async function scan(s){
  const box=$('result')
  box.replaceChildren()
  const mil=monitors(s.elm?await s.elm.ask('0101',7000):'18DAF11006410100000000',s.protocol)
  if(current!==s)return
  const line=(where,text)=>{
    const p=document.createElement('p')
    p.textContent=text
    where.append(p)
  }
  if(!mil.length)line(box,'Estado da luz de injeção indisponível.')
  for(const m of mil)line(box,(s.elm?'':'Exemplo · ')+m.id+' · Luz de injeção '+(m.mil?'solicitada':'não solicitada')+' · '+m.count+' código(s) OBD-II')
  let anyStored=false, obdOk=false
  for(const [mode,label] of modes){
    const raw=s.elm?await s.elm.ask(mode,7000):({'03':'18 DA F1 10 02 43 00\r18 DA F1 18 02 43 00','07':'18 DA F1 10 02 47 00\r18 DA F1 18 02 47 00','0A':'18 DA F1 10 02 4A 00'})[mode]
    if(current!==s)return
    if(!s.elm)log('Simulação '+mode,raw)
    const list=faults(raw,parseInt(mode,16),s.protocol)
    if(list.length)obdOk=true
    const codesById=new Map()
    for(const {id,codes} of list){
      if(!codesById.has(id))codesById.set(id,new Set())
      for(const code of codes)codesById.get(id).add(code)
    }
    if(list.some(x=>x.codes.length)){
      const article=document.createElement('article')
      const title=document.createElement('strong')
      title.textContent=(s.elm?'':'Exemplo · ')+'OBD-II · '+label
      article.append(title)
      for(const [id,codes] of codesById){
        if(codes.size){
          if(mode==='03')anyStored=true
          line(article,'ECU '+id)
          for(const code of codes)article.append(card(code))
        }
      }
      box.append(article)
    }
  }
  // Varredura UDS nos 5 módulos compatíveis com ELM327 Bluetooth comum (protocolo CAN 29 bits)
  if(s.protocol===7){
    const scanned=[], udsErrors=[]
    if(!s.elm){
      scanned.push('10','18','60','40','C7')
      for(const [addr,name,raw] of [
        ['40','BCM (Carroceria)','18 DA F1 40 07 59 02 7F D1 0D 00 6D'],
        ['C7','RFH (Chave / TPMS)','18 DA F1 C7 07 59 02 CF A5 9A 49 0F']
      ]){
        log('Simulação UDS '+addr,raw)
        for(const item of udsFaults(raw,addr).codes)udsErrors.push({...item,module:name})
      }
    }else{
      for(const mod of udsModules){
        if(current!==s)return
        await s.elm.ask('ATCP18')
        if(mod.filter)await s.elm.ask('ATCRA18DAF1'+mod.addr)
        else await s.elm.ask('ATAR')
        await s.elm.ask('ATSHDA'+mod.addr+'F1')
        let query='1902FF', sawTrunc=false, retriedNoData=false, pendingWaits=0
        for(let step=0;step<4;step++){
          if(current!==s)return
          const raw=await s.elm.ask(query,mod.optional?2500:4500)
          const r=udsFaults(raw,mod.addr)
          if(r.valid){
            scanned.push(mod.addr)
            for(const item of r.codes)udsErrors.push({...item,module:mod.name})
            break
          }
          if(r.pending && pendingWaits<2){
            pendingWaits++
            await wait(600)
            await s.elm.ask('ATSTFF')
            if(pendingWaits===2 && query==='1902FF')query='19020D'
          }else if(r.truncated||r.rejected){
            if(r.truncated){sawTrunc=true;await wait(400)}
            if(query==='1902FF')query='1902AF'
            else if(query==='1902AF')query='19020D'
            else break
          }else if(sawTrunc && query==='1902AF'){
            await wait(400)
            query='19020D'
          }else if(!mod.optional && mod.filter && !retriedNoData){
            retriedNoData=true
            await s.elm.ask('ATAR')
            await s.elm.ask('ATSTFF')
            await s.elm.ask('ATSHDA'+mod.addr+'F1')
            await wait(400)
            query='19020D'
          }else break
        }
      }
      await s.elm.ask('ATAR')
      await s.elm.ask('ATSHDB33F1')
    }
    const missing=udsModules.filter(m=>!scanned.includes(m.addr)).map(m=>m.name.split(' (')[0])
    const summary=document.createElement('article')
    const complete=obdOk && !missing.length
    if(complete && !udsErrors.length && !anyStored)summary.className='ok'
    const st=document.createElement('strong')
    st.textContent=(s.elm?'':'Exemplo · ')+(complete?'Varredura completa (5 de 5 módulos UDS)':'Varredura parcial ('+scanned.length+' de '+udsModules.length+' módulos UDS)')
    summary.append(st)
    line(summary,'OBD-II (Motor/Câmbio): '+(obdOk?'OK':'sem resposta')+(missing.length?' · Sem leitura UDS completa: '+missing.join(', '):''))
    if(!udsErrors.length && !anyStored){
      line(summary,complete?'Nenhuma falha ativa, pendente ou confirmada encontrada.':'Nenhuma falha encontrada nos módulos lidos.')
    }
    for(const item of udsErrors)summary.append(card(item.code,false,item))
    box.append(summary)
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
$('readDpf').onclick=()=>{
  if(!current?.ready||current.readingDpf||current.dpfLoaded)return
  current.readingDpf=true
  tick(current)
}
$('liveToggle').onchange=()=>{
  if(!current)return
  current.paused=!$('liveToggle').checked
  if(!current.paused)tick(current)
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
  if(!/^[PCBU][0-3][0-9A-F]{3}(?:-[0-9A-F]{2})?$/.test(code)){
    output.textContent='Use 5 caracteres ou código com subtipo, como P0299, U110D-00 ou B259A-49.'
    return
  }
  $('code').value=code
  output.replaceChildren(card(code,true))
}
