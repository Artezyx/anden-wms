const shiftStore='anden-shifts-v1'
const today=new Date()
$('date').value=new Date(today-today.getTimezoneOffset()*60000).toISOString().slice(0,10)
$('schedule').innerHTML=schedules.map(s=>`<option>${s}</option>`).join('')
const periodKey=()=>$('date').value+' · '+$('schedule').value
const plans=JSON.parse(localStorage.getItem(shiftStore)||'null') || {[periodKey()]:startingShift(db.rows)}
if(!localStorage.getItem(shiftStore)) localStorage.setItem(shiftStore,JSON.stringify(plans))
const currentPlan=()=>plans[periodKey()]||newShift()
const number=n=>n===null?'—':n.toLocaleString('es-MX',{maximumFractionDigits:2})
const pct=n=>n===null?'—':number(n*100)+' %'
const pesos=n=>n===null?'—':n.toLocaleString('es-MX',{style:'currency',currency:'MXN'})
const gridHTML=(headers,rows)=>`<div class="scroll"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead>
<tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
const meter=n=>`${pct(n)}<div class="bar"><i style="width:${Math.min(100,100*n)}%"></i></div>`
const staffHeaders=['Clave','Nombre','Área','Asistencia','Meta','Procesadas','Horas plan','Horas reales','Pzas./h','Avance','MXN/h','Costo MXN']
function staffValues(p) {
  return [p.code,p.name,areas[p.area],attendance[p.status],p.target,p.done,p.planned,p.hours,
    ratio(p.done,p.hours),p.status?null:ratio(p.done,p.target),p.wage,Math.round(p.hours*p.wage*100)/100]
}
function drawShift() {
  const plan=currentPlan(),m=summarize(plan)
  $('period').textContent=periodKey()
  const cards=[
    ['Personal presente',m.present+' / '+plan.team.length,m.missing+(m.missing===1?' falta · ':' faltas · ')+m.leave+(m.leave===1?' permiso':' permisos')],
    ['Cumplimiento',pct(m.progress),number(m.done)+' procesadas · meta '+number(m.goal)],
    ['Déficit al cierre',number(m.short), 'Piezas según ritmo previsto'],
    ['Costo acumulado',pesos(m.cost),m.unit===null?'Sin producción':pesos(m.unit)+' por operación']
  ]
  const risks=m.detail.filter(a=>a.short).map(a=>`<b>${a.name}</b> · Faltarían ${number(a.short)} piezas. Se requieren ${number(Math.ceil(a.extraHours*100)/100)} horas-persona adicionales al ritmo previsto.`)
  const tableRows=m.detail.map(a=>[`<b>${a.name}</b>`,a.staff,number(a.goal),number(a.assigned),
    a.gap===0?'—':`<span class="warn">${number(Math.abs(a.gap))} ${a.gap>0?'sin asignar':'de más'}</span>`,
    number(a.done),meter(a.coverage),number(a.rate),number(a.forecast),`<b class="${a.short?'warn':'good'}">${number(a.short)}</b>`])
  const workers=plan.team.map((p,i)=>{
    const row=staffValues(p)
    return [`<b>${esc(p.name)}</b><br><span class="muted">${p.code}</span>`,row[2],
      `<span class="${p.status?'warn':'good'}">${row[3]}</span>`,p.target,p.done,
      number(p.hours)+' / '+number(p.planned),number(row[8]),pct(row[9]),pesos(row[11]),
      `<button onclick="editPerson(${i})">Editar</button>`]
  })
  $('summary').innerHTML=`<div class="cards">${cards.map(([label,value,note])=>`<article>${label}<b>${value}</b><span class="muted">${note}</span></article>`).join('')}</div>
    ${risks.length?' <div class="notice">'+risks.join('<br>')+'</div>':''}
    <section><div class="line"><h2>Carga y capacidad por área</h2><span class="muted">Ritmo en piezas por hora-persona</span></div>
    ${gridHTML(['Área','Personal','Meta','Asignadas','Diferencia','Procesadas','Avance','Ritmo','Proyección','Déficit'],tableRows)}
    <p class="muted">La proyección suma lo procesado y la capacidad de las horas restantes. Cada área aporta como máximo su meta al cumplimiento global.</p></section>
    <section><div class="line"><h2>Equipo y productividad</h2><span>Ausentismo <b>${pct(m.absence)}</b></span><button onclick="editPerson(-1)">＋ Agregar persona</button></div>
    ${workers.length?gridHTML(['Colaborador','Área','Asistencia','Meta','Procesadas','Horas / plan','Pzas./h','Avance','Costo MXN',''],workers):'<p>Agrega personal y configura las metas del turno.</p>'}</section>
    <section><div class="line"><h2>Resumen gerencial</h2><b>Costos en MXN</b></div>
    <p>Mano de obra registrada <b>${pesos(m.labor)}</b> &nbsp; · &nbsp; Otros gastos <b>${pesos(plan.extras)}</b> &nbsp; · &nbsp; Total <b>${pesos(m.cost)}</b></p>
    <div id="memo">${esc(plan.notes)||'Sin observaciones del turno.'}</div>
    <p class="muted">Cada pieza trabajada en dos áreas cuenta como dos operaciones. La producción se captura por persona. Las faltas y permisos se excluyen de la capacidad y la carga activa.</p></section>`
}
function switchMode(active) {
  $('warehouse').hidden=active
  $('management').hidden=!active
  $('storage').setAttribute('aria-pressed',String(!active))
  $('supervisor').setAttribute('aria-pressed',String(active))
  if(active) drawShift()
}
$('storage').onclick=()=>switchMode(false)
$('supervisor').onclick=()=>switchMode(true)
$('date').onchange=()=>{
  if(!$('date').value) $('date').value=$('period').textContent.split(' · ')[0]
  drawShift()
}
$('schedule').onchange=drawShift
window.addEventListener('storage',e=>{if(e.key===shiftStore) location.reload()})
function persist(next) {
  validatePlan(next)
  const updated={...plans,[periodKey()]:next}
  localStorage.setItem(shiftStore,JSON.stringify(updated))
  plans[periodKey()]=next
  drawShift()
}
function input(name,title,value,step=1,min=0) {
  return `<label>${title}<input type="number" name="${name}" required step="${step}" min="${min}" value="${value}"></label>`
}
function choice(key,title,options,value) {
  return `<label>${title}<select name="${key}">${options.map((s,i)=>`<option value="${i}" ${i===value?'selected':''}>${s}</option>`).join('')}</select></label>`
}
function edit(title,html,commit) {
  $('caption').textContent=title
  $('issue').textContent=''
  $('details').innerHTML=html
  $('managementForm').onsubmit=e=>{
    e.preventDefault()
    try{
      const next=structuredClone(currentPlan())
      commit(next,Object.fromEntries(new FormData(e.target)))
      persist(next)
      $('editor').close()
    }catch(err){$('issue').textContent=err.message}
  }
  $('editor').showModal()
}
function editPerson(index) {
  const p=currentPlan().team[index]||{code:'',name:'',area:0,status:0,target:0,done:0,planned:7,hours:0,wage:85}
  edit(index<0?'Alta en el turno':'Asignación y avance',`
    <div class="pair"><label>Clave<input name="code" required maxlength="16" value="${esc(p.code)}"></label>
    <label>Nombre o alias<input name="name" required maxlength="45" value="${esc(p.name)}"></label></div>
    <div class="pair">${choice('area','Área',areas,p.area)}${choice('status','Asistencia',attendance,p.status)}</div>
    <div class="pair">${input('target','Meta individual',p.target)}${input('done','Piezas acumuladas',p.done)}</div>
    <div class="pair">${input('planned','Horas previstas',p.planned,0.01,0.01)}${input('hours','Horas trabajadas',p.hours,0.01)}</div>
    ${input('wage','Costo por hora (MXN)',p.wage,0.01)}
    <div class="muted">Una asignación por clave y turno. Al corregir el área, todo el avance pasa al área seleccionada.</div>
    ${index>=0?'<button type="button" id="removePerson">Quitar del turno</button>':''}`,
    (next,f)=>{
      const row={name:f.name.trim(),code:f.code.trim().toUpperCase()}
      for(const k of ['area','status','target','done','planned','hours','wage']) row[k]=Number(f[k])
      next.team[index<0?next.team.length:index]=row
    })
  if(index>=0) $('removePerson').onclick=()=>{
    if(!confirm('¿Quitar esta asignación y su avance del turno seleccionado?')) return
    const next=structuredClone(currentPlan())
    next.team.splice(index,1)
    persist(next)
    $('editor').close()
  }
}
$('plan').onclick=()=>{
  const p=currentPlan()
  edit('Plan del turno',`<div class="muted">Define metas en piezas y ritmos por hora-persona.</div>
    ${areas.map((name,i)=>`<div class="pair">${input('g'+i,name,p.goals[i])}${input('r'+i,'Ritmo',p.rates[i],1,1)}</div>`).join('')}
    <button type="button" id="queue">Tomar pendientes actuales del almacén</button>
    <span class="muted">Copia recibo, mesa y cuarentena en las tres primeras metas. Despacho se planea por separado. Úsalo al inicio del turno.</span>
    ${input('extras','Otros gastos acumulados (MXN)',p.extras,0.01)}
    <label>Incidencias y acuerdos<textarea name="notes" rows="3" maxlength="1000">${esc(p.notes)}</textarea></label>`,
    (next,f)=>{
      next.goals=areas.map((_,i)=>Number(f['g'+i]))
      next.rates=areas.map((_,i)=>Number(f['r'+i]))
      next.extras=Number(f.extras)
      next.notes=f.notes.trim()
    })
  $('queue').onclick=()=>warehouseQueue(db.rows).slice(0,3).forEach((qty,i)=>{
    $('managementForm').elements['g'+i].value=qty
  })
}
$('printReport').onclick=()=>{
  document.body.classList.add('reporting')
  window.print()
}
window.addEventListener('afterprint',()=>document.body.classList.remove('reporting'))
$('spreadsheet').onclick=()=>{
  const plan=currentPlan(),m=summarize(plan)
  downloadCSV([
    ['Andén WMS',periodKey()],['Presentes','Faltas','Permisos','Ausentismo','Cumplimiento','Déficit'],
    [m.present,m.missing,m.leave,pct(m.absence),pct(m.progress),m.short],
    ['Mano de obra MXN','Otros gastos MXN','Total MXN','MXN por operación'],
    [m.labor,plan.extras,Number(m.cost.toFixed(2)),m.unit===null?'':Number(m.unit.toFixed(2))],
    ['Acuerdos',plan.notes],[],
    ['Área','Personal','Meta','Asignadas','Meta menos asignadas','Procesadas','Avance','Ritmo','Proyección','Déficit'],
    ...m.detail.map(a=>[a.name,a.staff,a.goal,a.assigned,a.gap,a.done,pct(a.coverage),a.rate,a.forecast,a.short]),
    [],staffHeaders,...plan.team.map(p=>staffValues(p))
  ],'Turno-'+$('date').value+'-'+$('schedule').value)
}
