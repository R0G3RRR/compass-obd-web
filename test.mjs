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

import {detectProtocol,monitors} from './obd.mjs'
import {lookup,total} from './guide.mjs'
test('ISO 9141 e KWP, dados e código sem contador CAN',()=>{
 const legacy=str=>str+' '+(str.split(' ').reduce((n,c)=>n+parseInt(c,16),0)&255).toString(16).padStart(2,'0')
 assert.equal(pid(legacy('48 6B 10 41 0C 0C 80'),12,3),800)
 assert.equal(pid(legacy('84 F1 10 41 0C 0C 80'),12,5),800)
 assert.equal(pid('48 6B 10 41 0C 0C 80 FF',12,3),null)
 for(const [proto,header] of [[1,'41 6B'],[2,'48 6B'],[3,'48 6B'],[4,'87 F1'],[5,'87 F1']])
   assert.deepEqual(faults(legacy(header+' 10 43 02 99 03 01 00 00'),3,proto)[0].codes,['P0299','P0301'])
})
test('Detecção e estado da luz de injeção',()=>{
 assert.equal(detectProtocol('A7',''),7)
 assert.equal(detectProtocol('6',''),6)
 assert.throws(()=>detectProtocol('?','NO DATA'))
 assert.deepEqual(monitors('7E8 06 41 01 82 00 00 00'),[{id:'7E8',mil:true,count:2}])
})
test('Base local e limites das definições de fabricante',()=>{
 assert.ok(total>9000)
 assert.match(lookup('P0299').title,/turbo/)
 assert.match(lookup('P0304').title,/cilindro 4/)
 assert.match(lookup('P1001').title,/montadora/)
 assert.equal(lookup('P1001').description,null)
 assert.match(lookup('P0A80').description,/Hybrid/)
})
