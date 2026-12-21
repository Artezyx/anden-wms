const areas = ['Recibo','Acondicionamiento','Devoluciones','Despacho']
const schedules = ['Matutino','Vespertino','Nocturno']
const attendance = ['Presente','Falta','Permiso']

function warehouseQueue(rows) {
  return [0,1,3,2].map(i=>rows.reduce((sum,r)=>sum+r.balance[i],0))
}
function newShift() {
  return {team:[],goals:[0,0,0,0],rates:[60,35,8,55],extras:0,notes:''}
}
function startingShift(rows) {
  const plan = newShift()
  plan.goals=warehouseQueue(rows)
  plan.goals[3]=Math.min(320,plan.goals[3])
  plan.extras=480
  plan.team=[
    ['OP-01','R. Mora',0,340,210,4],['OP-02','S. Vega',0,340,0,0,1],
    ['OP-03','L. Cano',1,112,90,3],['OP-04','A. Soto',1,112,78,3],
    ['OP-05','M. Luna',2,18,12,2],['OP-06','D. Ríos',3,320,182,4]
  ].map(([code,name,area,target,done,hours,status=0])=>({
    code,name,area,target,done,hours,status,planned:7,wage:85
  }))
  return plan
}
function validatePlan(plan) {
  const valid=(n,max=1e7)=>Number.isFinite(n)&&n>=0&&n<=max
  const units=n=>Number.isInteger(n)&&valid(n)
  if(plan.goals.length!==4 || !plan.goals.every(units) ||
     plan.rates.length!==4 || !plan.rates.every(n=>units(n)&&n>0) || !valid(plan.extras))
    throw Error('Revisa metas, ritmos y gastos.')
  const codes=new Set()
  for(const p of plan.team) {
    if(!/^[A-Z0-9-]{1,16}$/.test(p.code)||!p.name.trim()) throw Error('Ingresa una clave válida y un nombre.')
    if(codes.has(p.code)) throw Error('La clave ya está en el turno.')
    codes.add(p.code)
    if(!Number.isInteger(p.area)||!areas[p.area]||!Number.isInteger(p.status)||!attendance[p.status])
      throw Error('Revisa el área y la asistencia.')
    if(!valid(p.planned,24)||!p.planned||!valid(p.hours,p.planned)||!valid(p.wage,100000)||!units(p.target)||!units(p.done))
      throw Error('Revisa horas, tarifa y piezas. Las horas trabajadas deben caber en el turno.')
    if(p.status && (p.hours||p.done)) throw Error('Una falta o permiso requiere cero horas trabajadas y cero piezas procesadas.')
    if(p.done&&!p.hours) throw Error('Registra las horas trabajadas para capturar producción.')
  }
}
function ratio(n,d) {return d ? n/d : null}
function summarize(plan) {
  validatePlan(plan)
  const active=plan.team.filter(p=>!p.status)
  const sum=(list,fn)=>list.reduce((n,p)=>n+fn(p),0)
  const detail=areas.map((name,i)=>{
    const people=active.filter(p=>p.area===i)
    const goal=plan.goals[i],rate=plan.rates[i]
    const done=sum(people,p=>p.done),assigned=sum(people,p=>p.target)
    const remaining=sum(people,p=>p.planned-p.hours)
    const forecast=done+Math.floor(rate*remaining+1e-8)
    const short=Math.max(0,goal-forecast)
    return {name,goal,assigned,done,forecast,short,rate,staff:people.length,
      gap:goal-assigned,extraHours:short/rate,coverage:ratio(done,goal)}
  })
  const done=sum(detail,a=>a.done),goal=sum(detail,a=>a.goal)
  const earned=sum(detail,a=>Math.min(a.done,a.goal))
  const missing=plan.team.filter(p=>p.status===1).length
  const leave=plan.team.length-active.length-missing
  const labor=sum(active,p=>Math.round(p.wage*p.hours*100))/100
  const cost=labor+plan.extras
  return {detail,done,goal,progress:ratio(earned,goal),missing,leave,
    absence:ratio(missing,plan.team.length),present:active.length,
    labor,cost,unit:ratio(cost,done),short:sum(detail,a=>a.short)}
}
if(typeof module!=='undefined') module.exports={startingShift,newShift,validatePlan,warehouseQueue,summarize}
