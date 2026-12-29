// A página não expõe um terminal. Apenas estas consultas somente-leitura podem sair pela serial.
export const allowed = new Set([
  'ATI','ATD','ATE0','ATL0','ATH1','ATM0','ATTP7','ATTP6','ATCAF1','ATCFC1','ATDP','ATRV',
  'ATCP18','ATAR','ATSTFF','ATST7D','ATAT0',
  'ATCRA18DAF110','ATCRA18DAF118','ATCRA18DAF160','ATCRA18DAF1C7',
  'ATSHDA10F1','ATSHDA18F1','ATSHDA60F1','ATSHDA40F1','ATSHDAC7F1','ATSHDB33F1',
  '0100','0101','010C','010D','0105','0142',
  '020200','020C00','020D00','020500',
  '03','07','0A',
  '1902FF','1902AF','19020D',
  '2218E4','223813','223807','2218A4','2218A5','2218A6','22380A','223808','222001'
])
export const protocols={6:'CAN 11 bits · 500 kbit/s',7:'CAN 29 bits · 500 kbit/s'}
export const udsModules=[
  {addr:'10',name:'ECM (Motor)',filter:true,optional:false},
  {addr:'18',name:'TCM (Câmbio)',filter:true,optional:false},
  {addr:'60',name:'IPC (Painel)',filter:true,optional:false},
  {addr:'40',name:'BCM (Carroceria)',filter:false,optional:false},
  {addr:'C7',name:'RFH (Chave / TPMS)',filter:true,optional:true}
]
export function frames(raw,protocol=0) {
  const out=[], pending=new Map()
  for (let line of raw.toUpperCase().split(/[\r\n]+/)) {
    line=line.replace(/\s/g,'').replace(/^SEARCHING\.+/,'')
    const match=line.match(/^(18DAF1[0-9A-F]{2}|7E[89A-F])((?:[0-9A-F]{2}){2,8})$/)
    if (!match || (protocol===7 && match[1].length!==8) || (protocol===6 && match[1].length!==3)) continue
    const [,id,data]=match, [pci,...b]=data.match(/../g).map(x=>parseInt(x,16))
    if(pci>0 && pci<=b.length) {
      pending.delete(id)
      out.push({id,b:b.slice(0,pci)})
    } else if (pci>>4===1) {
      const size=(pci&15)*256+b.shift()
      if(size>7 && size<=4095) pending.set(id,{size,b,next:1})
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
export function hasTruncatedUdsDtc(raw,addr){
  const target='18DAF1'+addr.toUpperCase()
  let expected=0, got=0, is5902=false
  for(let line of raw.toUpperCase().split(/[\r\n]+/)){
    line=line.replace(/\s/g,'').replace(/^SEARCHING\.+/,'')
    const m=line.match(/^(18DAF1[0-9A-F]{2})((?:[0-9A-F]{2}){2,8})$/)
    if(!m||m[1]!==target)continue
    const [pci,...b]=m[2].match(/../g).map(x=>parseInt(x,16))
    if(pci>>4===1){
      expected=(pci&15)*256+b[0]
      is5902=b[1]===0x59 && b[2]===0x02
      got=b.length-1
    } else if(pci>>4===2 && expected>0){
      got+=b.length
      if(got>=expected)expected=0
    } else if(pci>>4===0){
      expected=0
    }
  }
  return is5902 && expected>0 && got<expected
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
export function did(raw,addr,hexDid){
  const h=parseInt(hexDid.slice(0,2),16), l=parseInt(hexDid.slice(2,4),16)
  const target='18DAF1'+addr.toUpperCase()
  const msg=frames(raw,7).find(x=>x.id===target && x.b.length>3 && x.b[0]===0x62 && x.b[1]===h && x.b[2]===l)
  return msg?msg.b.slice(3):null
}
export function decodeDiesel(map){
  const u16=b=>b&&b.length===2&&!b.every(x=>x===255)?(b[0]<<8)|b[1]:null
  const u24=b=>b&&b.length===3&&!b.every(x=>x===255)?((b[0]<<16)|(b[1]<<8)|b[2]):null
  const sootRaw=u16(map['18E4'])
  const oilBytes=map['3813']
  const oil=oilBytes?.length===1&&oilBytes[0]!==255?oilBytes[0]:oilBytes?.length>=2&&!oilBytes.every(x=>x===255)?((oilBytes[0]<<8)|oilBytes[1])*100/65535:null
  const lastRaw=u24(map['3807'])
  const odoRaw=u24(map['2001'])
  const tempRaw=u16(map['3808'])
  const interrupted=map['18A5']?.length===1&&map['18A5'][0]!==255?map['18A5'][0]:null
  return {
    sootPct:sootRaw==null?null:Number((sootRaw*1000/65535).toFixed(1)),
    oilPct:oil==null?null:Number(oil.toFixed(1)),
    lastRegenKm:lastRaw==null?null:Number((lastRaw/10).toFixed(1)),
    odometerKm:odoRaw==null?null:Number((odoRaw/10).toFixed(1)),
    totalRegens:u16(map['18A4']),
    interruptedRegens:interrupted,
    avgDurationSec:u16(map['380A']),
    avgTempC:tempRaw==null?null:Number((tempRaw/50-40).toFixed(1)),
    warningKm:u16(map['18A6'])
  }
}
export function dtc(a,b){
  return 'PCBU'[a>>6]+((a&63)*256+b).toString(16).padStart(4,'0').toUpperCase()
}
export function udsFaults(raw,addr){
  const target='18DAF1'+addr.toUpperCase()
  const list=frames(raw,7).filter(x=>x.id===target)
  let valid=false, pending=false, rejected=false
  const codes=[]
  for(const {b} of list){
    if(b.length===3 && b[0]===0x7F && b[1]===0x19){
      if(b[2]===0x78)pending=true
      if(b[2]===0x31)rejected=true
      continue
    }
    if(b.length<3 || b[0]!==0x59 || b[1]!==2 || (b.length-3)%4!==0)continue
    valid=true
    for(let i=3;i+3<b.length;i+=4){
      if(!b[i]&&!b[i+1])continue
      const status=b[i+3]
      // Ignora testes incompletos (apenas bits 0x40/0x10 sem falha real)
      if((status&0xAF)===0)continue
      const ftb=b[i+2].toString(16).padStart(2,'0').toUpperCase()
      const flags=[]
      if(status&0x01)flags.push('ATIVO')
      if(status&0x04)flags.push('PENDENTE')
      if(status&0x08)flags.push('CONFIRMADO')
      if(status&0x80)flags.push('MIL')
      if(!flags.length)flags.push('MEMORIZADO')
      codes.push({code:dtc(b[i],b[i+1])+'-'+ftb,status,flags,critical:!!(status&0x81)})
    }
  }
  return {valid,pending,rejected,truncated:hasTruncatedUdsDtc(raw,addr),codes}
}
export function monitors(raw,protocol=0){
  return frames(raw,protocol).filter(({b})=>b.length===6 && b[0]===65 && b[1]===1).map(({id,b})=>({id,mil:!!(b[2]&128),count:b[2]&127}))
}
export function faults(raw,service,protocol=0){
  const result=[]
  for(const {id,b} of frames(raw,protocol)){
    if(b[0]!==service+64)continue
    if(b.length<2 || b.length!==2+2*b[1])continue
    const codes=[]
    for(let i=2;i<b.length;i+=2){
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
