// A página não expõe um terminal. Apenas estas consultas podem sair pela serial.
export const allowed = new Set(['ATI','ATD','ATE0','ATL0','ATH1','ATM0','ATDPN','0101','020200','020C00','020D00','020500',...Array.from({length:10},(_,i)=>'ATTP'+i),'ATCAF1','ATCFC1','ATDP','ATRV','0100','010C','010D','0105','0142','03','07','0A'])
export const protocols=['Automático','J1850 PWM','J1850 VPW','ISO 9141-2','ISO 14230-4 KWP (lento)','ISO 14230-4 KWP (rápido)','CAN 11 bits · 500 kbit/s','CAN 29 bits · 500 kbit/s','CAN 11 bits · 250 kbit/s','CAN 29 bits · 250 kbit/s']
export function detectProtocol(dpn,raw){
  const match=dpn.trim().toUpperCase().match(/^A?([1-9])$/)
  if(match)return Number(match[1])
  // Só inferimos a família. A taxa não consta na resposta.
  if(frames(raw).length)return 0
  throw Error('Protocolo não identificado. Selecione o protocolo manualmente em Configurar conexão.')
}
export function frames(raw,protocol=0) {
  const out=[], pending=new Map()
  for (let line of raw.toUpperCase().split(/[\r\n]+/)) {
    line=line.replace(/\s/g,'').replace(/^SEARCHING\.+/,'')
    if(protocol>0 && protocol<=5){
      // ATH1 apresenta três bytes de cabeçalho e um byte final de verificação.
      if(!/^(?:[0-9A-F]{2}){6,12}$/.test(line))continue
      const bytes=line.match(/../g).map(h=>parseInt(h,16))
      if(protocol>=3 && (bytes.slice(0,-1).reduce((a,b)=>a+b,0)&255)!==bytes.at(-1))continue
      if(protocol<=3 && bytes[1]!==0x6B)continue
      if(protocol>=4 && bytes[1]!==0xF1)continue
      let start=3
      if(protocol>=4){
        const size=(bytes[0]&63)||bytes[start++]
        if(size!==bytes.length-start-1)continue
      }
      out.push({id:line.slice(4,6),b:bytes.slice(start,-1)})
      continue
    }
    const match=line.match(/^(18DAF1[0-9A-F]{2}|7E[89A-F])((?:[0-9A-F]{2}){2,8})$/)
    if (!match) continue
    const [,id,data]=match, [pci,...b]=data.match(/../g).map(x=>parseInt(x,16))
    if(pci>0 && pci<=b.length) {
      pending.delete(id)
      out.push({id,b:b.slice(0,pci)})
    } else if (pci>>4===1) {
      const size=(pci&15)*256+b.shift()
      if(size>7 && size<=512) pending.set(id,{size,b,next:1})
    } else if(pci>>4===2 && pending.has(id)) {
      const p=pending.get(id)
      if((pci&15)!==p.next) {pending.delete(id);continue}
      p.next=(p.next+1)%16
      p.b.push(...b)
      if(p.b.length>=p.size) {
        out.push({id,b:p.b.slice(0,p.size)})
        pending.delete(id)
      }
    }
  }
  return out
}
export function pid(raw,code,protocol=0){
  const replies=frames(raw,protocol).filter(({b})=>b[0]===65 && b[1]===code)
  const msg=replies.find(x=>['18DAF110','7E8'].includes(x.id))??replies[0]
  if(!msg)return null
  const [,,a,b]=msg.b
  if(a==null)return null
  switch(code){
    case 0: return msg.b.length===6 ? msg.id : null
    case 12:return b==null?null:Math.round((256*a+b)/4)
    case 13:return a
    case 5:return a-40
    case 66:return b==null?null:(256*a+b)/1000
    default:return null
  }
}
export function dtc(a,b){
  return 'PCBU'[a>>6]+((a&63)*256+b).toString(16).padStart(4,'0').toUpperCase()
}
export function monitors(raw,protocol=0){
  return frames(raw,protocol).filter(({b})=>b.length===6 && b[0]===65 && b[1]===1).map(({id,b})=>({id,mil:!!(b[2]&128),count:b[2]&127}))
}
export function faults(raw,service,protocol=0){
  const result=[]
  for(const {id,b} of frames(raw,protocol)){
    if(b[0]!==service+64)continue
    const legacy=protocol>0 && protocol<=5
    if(legacy ? b.length!==7 : b.length<2 || b.length!==2+2*b[1])continue
    const codes=[]
    for(let i=legacy?1:2;i<b.length;i+=2){
      if(!b[i]&&!b[i+1])continue
      codes.push(dtc(b[i],b[i+1]))
    }
    result.push({id,codes})
  }
  return result
}
export class Elm {
  constructor(port,log,drop){
    this.port=port; this.log=log; this.drop=drop
  }
  async open(rate){
    await this.port.open({baudRate:rate})
    this.reader=this.port.readable.getReader()
    this.writer=this.port.writable.getWriter()
    this.loop=this.listen()
  }
  async listen(){
    const decoder=new TextDecoder()
    try{
      for(;;){
        const {value,done}=await this.reader.read()
        if(done)break
        const task=this.task
        if(!task)continue
        task.raw+=decoder.decode(value,{stream:true})
        if(task.raw.length>8192)break
        if(task.raw.includes('>'))task.finish(null,task.raw.split('>')[0].trim())
      }
    }catch{}
    if(!this.closing){
      const err=new Error('A conexão serial foi interrompida.')
      this.task?.finish(err)
      this.drop(err)
    }
  }
  ask(cmd,timeout=3500){
    if(!allowed.has(cmd)||this.task||this.closing)throw Error('Consulta indisponível.')
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>finish(Error('Sem resposta para '+cmd+'. Confira a porta, o pareamento e a velocidade USB.')),timeout)
      const finish=(err,raw)=>{
        if(this.task?.finish!==finish)return
        this.task=null
        clearTimeout(timer)
        this.log(cmd,err?'Tempo esgotado ou conexão encerrada':raw)
        if(err)reject(err);else resolve(raw)
      }
      this.task={finish,raw:''}
      this.writer.write(new TextEncoder().encode(cmd+'\r')).catch(finish)
    })
  }
  async close(){
    this.closing=true
    this.task?.finish(Error('Desconectado.'))
    try{await this.reader?.cancel()}catch{}
    await this.loop
    try{this.reader?.releaseLock()}catch{}
    try{this.writer?.releaseLock()}catch{}
    try{await this.port.close()}catch{}
  }
}

