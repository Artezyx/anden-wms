const catalog = {
  'HG-104': 'Organizador modular 12 L',
  'TX-218': 'Juego de toallas gris',
  'HG-321': 'Termo de acero 750 ml',
  'OF-412': 'Charola de escritorio',
  'TX-503': 'Funda de cojín lino',
  'HG-626': 'Contenedor hermético 2 L'
}
const steps = ['Recibo','Acondicionamiento','Disponible','Cuarentena','Despachado','Baja']
const routes = {
  'Enviar a mesa':[0,1], 'Liberar':[1,2], 'Retener':[0,3],
  'Despachar':[2,4], 'Devolución':[4,3], 'Reacondicionar':[3,1], 'Dar de baja':[3,5]
}
function check(ok, message) {
  if (!ok) throw Error(message)
}
function apply(db, form, time = new Date().toISOString()) {
  const {action, id, sku, lot, ref, operator, note, location} = form
  const qty = Number(form.qty)
  check(Number.isSafeInteger(qty) && qty > 0 && qty <= 1000000, 'Revisa la cantidad de piezas.')
  check(operator?.trim() && ref?.trim(), 'Indica responsable y documento.')
  let row = db.rows.find(r => r.id === id)
  if (action === 'Recibir') {
    check(Object.hasOwn(catalog, sku) && lot?.trim() && location?.trim(), 'Falta producto, lote o ubicación.')
    check(!db.rows.some(r => r.sku === sku && r.lot === lot), 'Ya existe ese lote para el producto.')
    const expected = Number(form.expected)
    check(Number.isSafeInteger(expected) && expected > 0 && expected <= 1000000, 'Revisa la cantidad esperada.')
    check(expected === qty || note?.trim(), 'Documenta la diferencia contra la orden.')
    row = {id:db.rows.length+1, sku, lot, location, expected, received:qty, balance:[qty,0,0,0,0,0]}
    db.rows.push(row)
  } else {
    check(row && Object.hasOwn(routes,action), 'Elige una operación y un lote.')
    const [from,to] = routes[action]
    check(row.balance[from] >= qty, 'La cantidad supera el saldo de origen.')
    if (action === 'Liberar') check(form.label && form.pack && form.review && note?.trim(), 'Completa la inspección y registra la referencia de la ficha revisada.')
    if (from === 3 || to === 3) check(note?.trim(), 'Registra el motivo o dictamen.')
    if (action === 'Devolución') {
      const sent = db.log.filter(e=>e.id === id && e.ref === ref)
        .reduce((n,e)=> n + (e.action === 'Despachar' ? e.qty : e.action === 'Devolución' ? -e.qty : 0),0)
      check(sent >= qty, 'Revisa el folio de salida y las piezas pendientes de devolución.')
    }
    row.balance[from] -= qty
    row.balance[to] += qty
  }
  db.log.unshift({time,id:row.id,sku:row.sku,lot:row.lot,action,qty,ref,operator,note,
    inspection:action === 'Liberar' ? 'Etiqueta, empaque y ficha revisados' : ''})
}
function initial() {
  const db = {rows:[],log:[]}
  const orders = [
    [420,420,420,420,180,12],[300,296,256,192,120,0],[240,240,200,160,80,6],
    [180,180,180,180,60,0],[360,360,240,120,0,0],[480,480,0,0,0,0]
  ]
  let stamp = Date.now()-36*3600000
  orders.forEach(([expected,received,table,ready,sent,returned],i)=>{
    const id=i+1, sku=Object.keys(catalog)[i]
    function move(action,qty,ref,note='') {
      if (!qty) return
      stamp += 40*60000
      apply(db,{id,sku,lot:'LT-82'+id,location:'A0'+id+'-02',expected,qty,action,ref,note,
        operator:['R. Mora','L. Cano','S. Vega'][i%3],label:true,pack:true,review:true},new Date(stamp).toISOString())
    }
    move('Recibir',received,'OC-510'+id,received!==expected?'Faltan cuatro piezas. Aviso al proveedor.':'')
    move('Enviar a mesa',table,'OT-71'+id,'Mesa 02')
    move('Liberar',ready,'QC-32'+id,'Ficha '+sku+' rev. 3')
    move('Despachar',sent,'SAL-40'+id)
    move('Devolución',returned,'SAL-40'+id,'Empaque dañado en tránsito')
  })
  return db
}
if (typeof module !== 'undefined') module.exports={initial,apply}
