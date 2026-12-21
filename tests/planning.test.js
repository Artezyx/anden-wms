const test=require('node:test')
const assert=require('node:assert/strict')
const {initial}=require('../src/operations')
const {newShift,startingShift,summarize,warehouseQueue}=require('../src/planning')
const setup=()=>startingShift(initial().rows)
test('El turno nuevo no inventa porcentajes ni costo unitario',()=>{
  const m=summarize(newShift())
  assert.deepEqual([m.absence,m.progress,m.unit,m.cost],[null,null,null,0])
})
test('Separa lo disponible de lo retenido al leer el almacén',()=>{
  assert.deepEqual(warehouseQueue(initial().rows),[680,224,18,632])
})
test('Excluye la carga de una falta y calcula déficit por horas restantes',()=>{
  const m=summarize(setup())
  assert.equal(m.absence,1/6)
  assert.equal(m.detail[0].gap,340)
  assert.equal(m.detail[0].forecast,390)
  assert.equal(m.short,290)
  assert.equal(m.detail[0].extraHours,290/60)
})
test('Una cobertura de cinco horas a 60 piezas/h resuelve el déficit',()=>{
  const plan=setup()
  plan.team.push({...plan.team[1],code:'OP-07',status:0,planned:5})
  const m=summarize(plan)
  assert.equal(m.short,0)
  assert.equal(m.detail[0].gap,0)
})
test('Los permisos no cuentan como faltas ni aportan capacidad',()=>{
  const plan=setup()
  plan.team[1].status=2
  const m=summarize(plan)
  assert.deepEqual([m.present,m.absence,m.leave,m.short],[5,0,1,290])
})
test('Costo directo más otros gastos por operación',()=>{
  const m=summarize(setup())
  assert.deepEqual([m.labor,m.cost,m.unit],[1360,1840,1840/572])
})
test('Un excedente en otra área no compensa un faltante',()=>{
  const plan=setup()
  plan.team[5].done=2000
  assert.equal(summarize(plan).progress,(210+168+12+320)/1242)
  assert.equal(summarize(plan).short,290)
})
for(const [name,change] of [
  ['Clave duplicada',{code:'OP-02'}],['Horas excedidas',{hours:8}],
  ['Tarifa negativa',{wage:-1}],['Falta con producción',{status:1}],
  ['Piezas fraccionarias',{done:2.5}],['Producción sin horas',{hours:0}]
]){
  test(name,()=>{
    const plan=setup()
    Object.assign(plan.team[0],change)
    assert.throws(()=>summarize(plan))
  })
}
