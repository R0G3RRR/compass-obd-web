import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Elm,frames,allowed,faults,pid} from './obd.mjs'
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
test('sem gravação, limpeza, sessão estendida ou terminal',()=>{
 for(const c of allowed)assert.match(c,/^(AT[A-Z0-9]+|01[0-9A-F]{2}|02[0-9A-F]{4}|03|07|0A)$/)
 const elm=new Elm()
 for(const cmd of ['04','14FFFFFF','1003','ATZ','ATI\r04','2F556901'])assert.throws(()=>elm.ask(cmd))
})

import {monitors} from './obd.mjs'
import {lookup,total} from './guide.mjs'
test('Perfil do Compass limita os protocolos e separa endereços CAN',()=>{
 assert.deepEqual([...allowed].filter(x=>x.startsWith('ATTP')).sort(),['ATTP6','ATTP7'])
 assert.equal(pid('7E8 04 41 0C 0C 80',12,7),null)
 assert.equal(pid('18DAF11004410C0C80',12,7),800)
 assert.equal(pid('18DAF11004410C0C80',12,6),null)
 assert.deepEqual(monitors('7E8 06 41 01 82 00 00 00',6),[{id:'7E8',mil:true,count:2}])
})
test('Guia do Compass em português e tratamento de código desconhecido',()=>{
 assert.ok(total>=100)
 assert.match(lookup('P0299').title,/turbo/)
 assert.match(lookup('P0304').title,/cilindro 4/)
 assert.match(lookup('P1001').title,/montadora/)
 assert.equal(lookup('P1001').description,null)
 assert.match(lookup('P0A80').title,/Bateria/)
 assert.match(lookup('B161A').title,/Iluminação/)
 assert.match(lookup('P0087').description,/abaixo/)
 assert.match(lookup('P0088').description,/acima/)
 assert.match(lookup('P9999').check,/Jeep/)
})
