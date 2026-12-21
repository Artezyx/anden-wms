const $ = id => document.getElementById(id)
const esc = s => String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt = n => n.toLocaleString('es-MX')
const key = 'anden-v1'
let db, tab=0, exportRows
function save(next) {
  localStorage.setItem(key,JSON.stringify(next))
  db=next
}
if(localStorage.getItem(key)) db=JSON.parse(localStorage.getItem(key))
else save(initial())
window.addEventListener('storage',e=>{if(e.key===key) location.reload()})
const tabs=['Inventario','Recibos','Acondicionamiento','Devoluciones','Bitácora']
function show(i) {
  tab=i
  $('query').value=''
  render()
}
function render(){
  const sums=steps.map((_,i)=>db.rows.reduce((n,r)=>n+r.balance[i],0))
  const total=sums.slice(0,4).reduce((a,b)=>a+b,0)
  const cards=[['Existencia física',total,db.rows.length+' lotes registrados'],['Disponible',sums[2],'Listo para salida'],['En proceso',sums[0]+sums[1],'Recibo y mesa'],['Cuarentena',sums[3],'Pendiente de dictamen']]
  $('cards').innerHTML=cards.map(([name,n,detail])=>'<article>'+name+'<b>'+fmt(n)+'</b><span class="muted">'+detail+'</span></article>').join('')
  const colors=['#507bae','#eab452','#108675','#cd6044']
  $('bar').innerHTML=colors.map((c,i)=>'<div style="background:'+c+';width:'+100*sums[i]/(total||1)+'%"></div>').join('')
  $('legend').innerHTML=colors.map((c,i)=>'<span><i class="dot" style="background:'+c+'"></i>'+steps[i]+' · <strong>'+fmt(sums[i])+'</strong></span>').join('')
  const count=db.rows.filter(r=>r.expected!==r.received).length
  $('diff').innerHTML='<button class="warn" onclick="show(1)">'+count+(count===1?' recibo':' recibos')+' con diferencia ↗</button>'
  $('tabs').innerHTML=tabs.map((t,i)=>'<button class="'+(tab===i?'on':'')+'" onclick="show('+i+')">'+t+'</button>').join('')
  table()
}
function table(){
  const q=$('query').value.toLowerCase().trim()
  let head, rows
  const log=tab>=3
  if(log){
    head=['Fecha local','Operación','SKU','Lote','Piezas','Documento','Responsable','Observaciones','Inspección']
    rows=db.log.filter(e=>tab===4 || ['Devolución','Retener','Reacondicionar','Dar de baja'].includes(e.action))
      .map(e=>[new Date(e.time).toLocaleString('es-MX'),e.action,e.sku,e.lot,e.qty,e.ref,e.operator,e.note,e.inspection])
  } else {
    head=[['Producto','SKU','Lote','Ubicación','Recibo','En mesa','Disponible','Cuarentena'],
      ['Producto','SKU','Lote','Orden','Esperado','Recibido','Diferencia','Observaciones'],
      ['Producto','SKU','Lote','Ubicación','En mesa','En cuarentena']][tab]
    rows=db.rows.slice().reverse().filter(r=>tab!==2||r.balance[1]+r.balance[3]).map(r=>{
      const entry=db.log.find(e=>e.id===r.id && e.action==='Recibir')
      const rest=[[r.location,...r.balance.slice(0,4)],[entry.ref,r.expected,r.received,r.received-r.expected,entry.note],[r.location,r.balance[1],r.balance[3]]][tab]
      return [catalog[r.sku],r.sku,r.lot,...rest,r.id]
    })
  }
  rows=rows.filter(r=>r.join(' ').toLowerCase().includes(q))
  exportRows=[head,...rows.map(r=>r.slice(0,head.length))]
  $('title').textContent=(tab===3?'Devoluciones y dictámenes':tabs[tab])+' · '+rows.length
  $('grid').innerHTML='<thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+(log?'':'<th>Acciones</th>')+'</tr></thead><tbody>'+
    (rows.map(r=>{
      const id=r.at(-1)
      const cells=r.slice(0,head.length).map((v,i)=>'<td class="'+(i===6 && tab===0?'good':i===6 && tab===1 && v?'warn':'')+'">'+esc(v)+'</td>').join('')
      return '<tr>'+cells+(log?'':'<td><button onclick="printTag('+id+')">Etiqueta</button></td>')+'</tr>'
    }).join('')||'<tr><td colspan="9">Sin registros para esta vista.</td></tr>')+'</tbody>'
}
function printTag(id){
  const r=db.rows.find(r=>r.id===id)
  $('tag').innerHTML='<small>CEDIS ORIENTE · CONTROL INTERNO</small><h1>'+r.sku+'</h1>'+catalog[r.sku]+'<p>Lote <b>'+esc(r.lot)+'</b> · Ubicación <b>'+esc(r.location)+'</b></p>'
  window.print()
}
function openForm(action){
  $('entry').reset()
  $('action').value=action
  fields()
  $('modal').showModal()
}
function fields(){
  const action=$('action').value
  $('error').textContent=''
  const options=Object.entries(catalog).map(([sku,name])=>'<option value="'+sku+'">'+sku+' · '+name+'</option>').join('')
  const amount='type="number" min="1" max="1000000" required'
  let inputs=''
  if(action==='Recibir'){
    inputs='<label>Producto<select name="sku">'+options+'</select></label><div class="pair"><label>Lote<input name="lot" required maxlength="24"></label><label>Ubicación<input name="location" required maxlength="20"></label></div><label>Piezas esperadas<input name="expected" '+amount+'></label>'
  } else {
    const from=routes[action][0]
    const lots=db.rows.filter(r=>r.balance[from]>0).map(r=>'<option value="'+r.id+'">'+r.sku+' · '+esc(r.lot)+' · '+r.balance[from]+' pzas.</option>')
    inputs='<label>Lote en '+steps[from].toLowerCase()+'<select name="id" required>'+(lots.join('')||'<option value="">Sin saldo</option>')+'</select></label>'
    if(action==='Liberar') inputs+=['label|Etiqueta e idioma revisados','pack|Empaque íntegro','review|Ficha y requisitos NOM aplicables revisados'].map(s=>{
      const [name,title]=s.split('|')
      return '<label class="check"><input type="checkbox" name="'+name+'" required> '+title+'</label>'
    }).join('')
  }
  $('fields').innerHTML=inputs+'<label>Piezas'+(action==='Recibir'?' recibidas':'')+'<input name="qty" '+amount+'></label>'
  $('refLabel').innerHTML=(action==='Devolución'?'Folio de salida original':action==='Recibir'?'Orden de compra':'Documento')+'<input name="ref" required maxlength="40">'
}
$('action').innerHTML=['Recibir',...Object.keys(routes)].map(a=>'<option>'+a+'</option>').join('')
$('action').onchange=fields
$('query').oninput=table
$('entry').onsubmit=e=>{
  e.preventDefault()
  const data=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]))
  data.id=Number(data.id)
  for(const k of ['lot','location','ref']) if(data[k]) data[k]=data[k].toUpperCase()
  try {
    const next=structuredClone(db)
    apply(next,data)
    save(next)
    $('modal').close()
    show(data.action==='Recibir'?1:4)
  } catch(err){$('error').textContent=err.message}
}
function downloadCSV(rows=exportRows,filename=tabs[tab]){
  const cell=v=>{
    let s=String(v??'')
    if(typeof v==='string' && /^[=+@-]/.test(s.trim())) s="'"+s
    return '"'+s.replaceAll('"','""')+'"'
  }
  const csv=rows.map(row=>row.map(cell).join(',')).join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}))
  a.download=filename+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function resetData(){
  if(confirm('Se sustituirán los movimientos locales por los datos iniciales. ¿Continuar?')){save(initial());show(0)}
}
render()
