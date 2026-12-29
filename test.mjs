import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Elm,frames,allowed,faults,udsFaults,udsModules,pid,did,decodeDiesel,monitors} from './obd.mjs'
import {lookup,total} from './guide.mjs'

test('CAN 29 bits, eco, padding, zero e ausência',()=>{
 assert.equal(pid('010C\r18 DA F1 10 04 41 0C 0C 80 00 00 00',12),800)
 assert.equal(pid('18DAF11003410D00',13),0)
 assert.equal(pid('18DAF11003410572',5),74)
 assert.equal(pid('NO DATA',12),null)
 assert.equal(pid('18DAF11003410D00',5),null)
})
test('CAN 11 bits, várias centrais',()=>{
 assert.equal(pid('7E9 03 41 05 62\r7E8 03 41 05 60',5),56)
 assert.equal(pid('7E8 04 41 42 2E E0',66),12)
})
test('DTC confirmado, pendente, permanente, negativo e incompleto',()=>{
 assert.deepEqual(faults('18 DA F1 10 04 43 01 02 99',3)[0].codes,['P0299'])
 assert.deepEqual(faults('7E8 02 47 00',7)[0].codes,[])
 assert.deepEqual(faults('7E8 04 4A 01 C0 02',10)[0].codes,['U0002'])
 for(const text of ['NO DATA','7E8 03 7F 03 11','7E8 04 43 02 01 01','7E8 10 08 43 03 02 99 03 00'])assert.deepEqual(faults(text,3),[])
})
test('remontagem ISO-TP e sequência inválida',()=>{
 const a='7E8 10 08 43 03 02 99 03 00\r'
 assert.deepEqual(faults(a+'7E8 21 01 01',3)[0].codes,['P0299','P0300','P0101'])
 assert.deepEqual(frames(a+'7E8 22 01 01'),[])
})
test('UDS v1.0.12: 5 módulos ELM327, filtro de testes incompletos, truncamento BCM e RFH',()=>{
 assert.deepEqual(udsModules.map(m=>m.addr),['10','18','60','40','C7'])
 const bcmTrunc='18 DA F1 40 11 5F 59 02 7F 04 60 11\r18 DA F1 40 21 50 04 60 15 50 91 C0'
 assert.equal(udsFaults(bcmTrunc,'40').truncated,true)
 const bcmOk=udsFaults('18 DA F1 40 07 59 02 7F D1 0D 00 6D','40')
 assert.equal(bcmOk.valid,true)
 assert.equal(bcmOk.codes[0].code,'U110D-00')
 assert.equal(bcmOk.codes[0].critical,true)
 const rfhOk=udsFaults('18 DA F1 C7 07 59 02 CF A5 9A 49 0F','C7')
 assert.equal(rfhOk.codes[0].code,'B259A-49')
 // Status 0x50/0x40 (teste incompleto) não aparece como defeito
 assert.deepEqual(udsFaults('18 DA F1 40 07 59 02 7F 04 60 15 50','40').codes,[])
})
test('DPF e Óleo (DIDs ECM 22xxxx) decodificados corretamente',()=>{
 const map={
  '18E4':did('18 DA F1 10 05 62 18 E4 0F B9','10','18E4'),
  '3813':did('18 DA F1 10 05 62 38 13 FD 70','10','3813'),
  '3807':did('18 DA F1 10 06 62 38 07 00 0E 4C','10','3807'),
  '18A4':did('18 DA F1 10 05 62 18 A4 03 91','10','18A4'),
  '18A5':did('18 DA F1 10 04 62 18 A5 01','10','18A5'),
  '380A':did('18 DA F1 10 05 62 38 0A 04 AB','10','380A'),
  '3808':did('18 DA F1 10 05 62 38 08 86 04','10','3808'),
  '2001':did('18 DA F1 10 06 62 20 01 0F BE 8B','10','2001')
 }
 const d=decodeDiesel(map)
 assert.equal(d.lastRegenKm,366.0)
 assert.equal(d.totalRegens,913)
 assert.equal(d.interruptedRegens,1)
 assert.equal(d.avgDurationSec,1195)
 assert.equal(d.avgTempC,646.2)
 assert.equal(d.odometerKm,103181.9)
 assert.equal(d.oilPct,99)
})
test('sem gravação, limpeza, sessão estendida ou terminal',()=>{
 for(const c of allowed)assert.match(c,/^(AT[A-Z0-9]+|01[0-9A-F]{2}|02[0-9A-F]{4}|03|07|0A|1902[0-9A-F]{2}|22[0-9A-F]{4})$/)
 const elm=new Elm()
 for(const cmd of ['04','14FFFFFF','1003','ATZ','ATI\r04','2F556901','3101020B01'])assert.throws(()=>elm.ask(cmd))
})
test('Perfil do Compass limita os protocolos e separa endereços CAN',()=>{
 assert.deepEqual([...allowed].filter(x=>x.startsWith('ATTP')).sort(),['ATTP6','ATTP7'])
 assert.equal(pid('7E8 04 41 0C 0C 80',12,7),null)
 assert.equal(pid('18DAF11004410C0C80',12,7),800)
 assert.equal(pid('18DAF11004410C0C80',12,6),null)
 assert.deepEqual(monitors('7E8 06 41 01 82 00 00 00',6),[{id:'7E8',mil:true,count:2}])
})
test('Guia do Compass em português com U110D, B259A e subtipo FTB',()=>{
 assert.ok(total>=100)
 assert.match(lookup('P0299').title,/turbo/)
 assert.match(lookup('U110D-00').title,/sirene/)
 assert.match(lookup('B259A-49').title,/RFH/)
 assert.match(lookup('B259A-49').ftbNote,/Falha eletrônica interna/)
 assert.match(lookup('P9999').check,/Jeep/)
})
