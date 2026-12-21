const test=require('node:test')
const assert=require('node:assert/strict')
const {initial,apply}=require('../src/operations')
const move={id:1,ref:'SAL-401',operator:'Control',qty:1,note:'Revisión de empaque'}
for(const [title,data] of [
  ['Bloquea sobreventa',{action:'Despachar',qty:241}],
  ['Bloquea saldos negativos',{action:'Despachar',qty:-1}],
  ['Rechaza fracciones',{action:'Despachar',qty:1.5}],
  ['Exige folio de salida',{action:'Devolución',ref:'SAL-999'}],
  ['Descuenta devoluciones previas',{action:'Devolución',qty:169}],
  ['Exige inspección',{action:'Liberar',id:2}],
  ['Exige dictamen de baja',{action:'Dar de baja',note:''}],
  ['Detecta lote duplicado',{action:'Recibir',sku:'HG-104',lot:'LT-821',location:'A',expected:1}],
  ['Exige aclaración por faltante',{action:'Recibir',sku:'HG-104',lot:'B',location:'A',expected:2,note:''}]
]){
  test(title,()=>{
    const db=initial(), before=structuredClone(db)
    assert.throws(()=>apply(db,{...move,...data}))
    assert.deepEqual(db,before)
  })
}
test('Ciclo completo con devolución parcial y baja',()=>{
  const db={rows:[],log:[]}
  for(const [action,qty] of [['Recibir',100],['Enviar a mesa',80],['Liberar',60],['Despachar',40],['Devolución',10],['Reacondicionar',6],['Dar de baja',4]]){
    apply(db,{...move,sku:'HG-104',lot:'B',location:'A',expected:100,action,qty,label:true,pack:true,review:true})
    assert.equal(db.rows[0].balance.reduce((a,b)=>a+b),100)
  }
  assert.deepEqual(db.rows[0].balance,[20,26,20,0,30,4])
  assert.equal(db.log.length,7)
})
