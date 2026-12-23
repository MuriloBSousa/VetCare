import { useMemo, useState } from 'react'
import { Download, CalendarRange, Wallet, ClipboardList } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, isWithinInterval, parseISO, subMonths, isSameMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useDatabase } from '../hooks/useDatabase'
import { date, money } from '../utils/format'
import { paidVisit, totalVisit } from '../services/domain'

type Periodo = 'dia' | 'semana' | 'mes' | 'ano'

function rangeFor(periodo: Periodo, ref: string) {
  const d = ref ? parseISO(ref + 'T12:00:00') : new Date()
  switch (periodo) {
    case 'dia': { const s = new Date(d); s.setHours(0,0,0,0); const e = new Date(d); e.setHours(23,59,59,999); return {start:s,end:e} }
    case 'semana': return { start: startOfWeek(d, {locale:ptBR}), end: endOfWeek(d, {locale:ptBR}) }
    case 'mes': return { start: startOfMonth(d), end: endOfMonth(d) }
    case 'ano': return { start: startOfYear(d), end: endOfYear(d) }
  }
}
function inRange(iso: string, start: Date, end: Date) {
  const d = parseISO(iso); return isWithinInterval(d, {start, end})
}
const periodoLabel: Record<Periodo,string> = { dia:'Diário', semana:'Semanal', mes:'Mensal', ano:'Anual' }

export function Reports() {
 const db=useDatabase()
 const [periodo,setPeriodo]=useState<Periodo>('mes')
 const [ref,setRef]=useState(()=>format(new Date(),'yyyy-MM-dd'))
 const [tab,setTab]=useState<'financeiro'|'agendamentos'>('financeiro')
 const {start,end} = useMemo(()=>rangeFor(periodo, ref),[periodo,ref])

 const visits = db.atendimentos.filter(v=>inRange(v.inicio,start,end))
 const concluded = visits.filter(v=>v.status==='concluido')
 const payments = db.pagamentos.filter(p=>p.status==='pago' && inRange(p.data,start,end))
 const appts = db.agendamentos.filter(a=>inRange(a.inicio,start,end))
 const balance = visits.reduce((s,v)=>s+Math.max(0,totalVisit(db,v.id)-paidVisit(db,v.id)),0)
 const received = payments.reduce((s,p)=>s+p.valor,0)

 const services=db.catalogo.map(c=>({name:c.nome,value:db.itens.filter(i=>i.catalogoId===c.id&&concluded.some(v=>v.id===i.atendimentoId)).reduce((s,i)=>s+i.quantidade,0)})).filter(c=>c.value>0).sort((a,b)=>b.value-a.value)
 const months=Array.from({length:6},(_,i)=>subMonths(new Date(),5-i)).map(d=>({name:format(d,'MMM',{locale:ptBR}),value:db.pagamentos.filter(p=>p.status==='pago'&&isSameMonth(new Date(p.data),d)).reduce((s,p)=>s+p.valor,0)}))
 const statusCount = ['pendente','confirmado','concluido','cancelado','recusado'].map(s=>({name:s, value: appts.filter(a=>a.status===s).length})).filter(x=>x.value>0)

 const exportCsv=()=>{
  const rows:any[]=[['Relatório',periodoLabel[periodo]],['Período',`${format(start,'dd/MM/yyyy')} a ${format(end,'dd/MM/yyyy')}`],[]]
  if(tab==='financeiro'){
    rows.push(['Indicador','Valor'],['Atendimentos no período',visits.length],['Atendimentos concluídos',concluded.length],['Recebido',received],['Saldo pendente',balance])
    rows.push([],['Pagamento','Atendimento','Valor','Forma','Data'])
    payments.forEach(p=>{ const v=db.atendimentos.find(x=>x.id===p.atendimentoId); const animal=db.animais.find(a=>a.id===v?.animalId); rows.push([p.id, animal?.nome ?? '—', p.valor, p.forma, date(p.data,'dd/MM/yyyy HH:mm')]) })
  } else {
    rows.push(['Indicador','Valor'],['Agendamentos no período',appts.length],['Pendentes',appts.filter(a=>a.status==='pendente').length],['Confirmados',appts.filter(a=>a.status==='confirmado').length],['Concluídos',appts.filter(a=>a.status==='concluido').length],['Cancelados/Recusados',appts.filter(a=>a.status==='cancelado'||a.status==='recusado').length])
    rows.push([],['Data','Animal','Tutor','Serviço','Veterinário','Status'])
    appts.forEach(a=>{ const animal=db.animais.find(x=>x.id===a.animalId); const tutor=db.tutores.find(x=>x.id===a.tutorId); const serv=db.catalogo.find(x=>x.id===a.servicoId); const vet=db.veterinarios.find(x=>x.id===a.veterinarioId); rows.push([date(a.inicio,'dd/MM/yyyy HH:mm'), animal?.nome??'—', tutor?.nome??'—', serv?.nome??'—', vet?.nome??'—', a.status]) })
  }
  const blob=new Blob(['\ufeff'+rows.map((r:any[])=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`vetcare-relatorio-${tab}-${periodo}.csv`;a.click();URL.revokeObjectURL(url)
 }

 return <><div className="page-heading"><div><div className="eyebrow">GESTÃO</div><h1>Relatórios</h1><p>Indicadores financeiros e de agendamentos por período.</p></div><button className="btn primary" onClick={exportCsv}><Download size={17}/> Exportar CSV</button></div>

 <section className="panel">
   <div className="report-filters">
     <label className="field"><span>Tipo de relatório</span>
       <select value={tab} onChange={e=>setTab(e.target.value as any)}>
         <option value="financeiro">Financeiro</option>
         <option value="agendamentos">Agendamentos</option>
       </select>
     </label>
     <label className="field"><span>Período</span>
       <select value={periodo} onChange={e=>setPeriodo(e.target.value as Periodo)}>
         <option value="dia">Diário</option>
         <option value="semana">Semanal</option>
         <option value="mes">Mensal</option>
         <option value="ano">Anual</option>
       </select>
     </label>
     <label className="field"><span>Data de referência</span>
       <input type="date" value={ref} onChange={e=>setRef(e.target.value)} />
     </label>
     <div className="report-period-badge">
       <CalendarRange size={16}/>
       <span>{format(start,'dd/MM/yyyy')} a {format(end,'dd/MM/yyyy')}</span>
     </div>
   </div>
 </section>

 <div className="metrics spaced">
   {tab==='financeiro' ? (
     [['Atendimentos', visits.length], ['Concluídos', concluded.length], ['Recebido', money(received)], ['Saldo pendente', money(balance)]] as const
   ) : (
     [['Agendamentos', appts.length], ['Pendentes', appts.filter(a=>a.status==='pendente').length], ['Confirmados', appts.filter(a=>a.status==='confirmado').length], ['Concluídos', appts.filter(a=>a.status==='concluido').length]] as const
   ).map(([k,v])=><div className="metric-card" key={String(k)}><div className="metric-label">{k}</div><div className="metric-value">{v as any}</div></div>)}
 </div>

 {tab==='financeiro' ? <>
   <div className="report-grid">
     <section className="panel chart-panel"><div className="panel-heading"><h2>Faturamento mensal (geral)</h2></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={months}><CartesianGrid strokeDasharray="3 5" vertical={false}/><XAxis dataKey="name" tick={{fontSize:12}}/><YAxis/><Tooltip/><Bar dataKey="value" name="Valor" fill="#35A68A" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></section>
     <section className="panel chart-panel"><div className="panel-heading"><h2>Serviços/produtos no período</h2></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={services}><CartesianGrid strokeDasharray="3 5" vertical={false}/><XAxis dataKey="name" tick={{fontSize:12}}/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="value" name="Qtd." fill="#5B8DEF" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></section>
   </div>
   <section className="panel" style={{marginTop:16}}>
     <div className="panel-heading"><div><h2><Wallet size={18} style={{verticalAlign:'-3px'}}/> Pagamentos no período</h2><p>Registros financeiros filtrados pelo período selecionado.</p></div></div>
     {payments.length ? <div className="table-scroll"><table><thead><tr><th>Data</th><th>Animal</th><th>Forma</th><th>Valor</th><th>Status</th></tr></thead><tbody>{payments.map(p=>{ const v=db.atendimentos.find(x=>x.id===p.atendimentoId); const animal=db.animais.find(a=>a.id===v?.animalId); return <tr key={p.id}><td>{date(p.data,'dd/MM/yyyy HH:mm')}</td><td className="strong">{animal?.nome ?? '—'}</td><td>{p.forma}</td><td>{money(p.valor)}</td><td><span className="badge badge-pago"><i/>Pago</span></td></tr> })}</tbody></table></div> : <div className="empty"><p>Nenhum pagamento no período.</p></div>}
   </section>
 </> : <>
   <div className="report-grid">
     <section className="panel chart-panel"><div className="panel-heading"><h2>Agendamentos por status</h2></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={statusCount}><CartesianGrid strokeDasharray="3 5" vertical={false}/><XAxis dataKey="name" tick={{fontSize:12}}/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="value" name="Qtd." fill="#35A68A" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div></section>
     <section className="panel"><div className="panel-heading"><div><h2>Resumo</h2><p>Visão geral do período selecionado.</p></div></div>
       <div className="detail-grid">
         <div><small>Período</small><strong>{periodoLabel[periodo]}</strong></div>
         <div><small>Intervalo</small><strong>{format(start,'dd/MM/yyyy')} a {format(end,'dd/MM/yyyy')}</strong></div>
         <div><small>Total</small><strong>{appts.length}</strong></div>
         <div><small>Concluídos</small><strong>{appts.filter(a=>a.status==='concluido').length}</strong></div>
         <div><small>Cancelados/Recusados</small><strong>{appts.filter(a=>a.status==='cancelado'||a.status==='recusado').length}</strong></div>
       </div>
     </section>
   </div>
   <section className="panel" style={{marginTop:16}}>
     <div className="panel-heading"><div><h2><ClipboardList size={18} style={{verticalAlign:'-3px'}}/> Agendamentos no período</h2><p>Lista de agendamentos filtrados pelo período selecionado.</p></div></div>
     {appts.length ? <div className="table-scroll"><table><thead><tr><th>Data/Hora</th><th>Animal</th><th>Tutor</th><th>Serviço</th><th>Veterinário</th><th>Status</th></tr></thead><tbody>{appts.slice().sort((a,b)=>b.inicio.localeCompare(a.inicio)).map(a=>{ const animal=db.animais.find(x=>x.id===a.animalId); const tutor=db.tutores.find(x=>x.id===a.tutorId); const serv=db.catalogo.find(x=>x.id===a.servicoId); const vet=db.veterinarios.find(x=>x.id===a.veterinarioId); return <tr key={a.id}><td>{date(a.inicio,'dd/MM/yyyy HH:mm')}</td><td className="strong">{animal?.nome??'—'}</td><td>{tutor?.nome??'—'}</td><td>{serv?.nome??'—'}</td><td>{vet?.nome??'—'}</td><td><span className={'badge badge-'+a.status}><i/>{a.status}</span></td></tr> })}</tbody></table></div> : <div className="empty"><p>Nenhum agendamento no período.</p></div>}
   </section>
 </>}
 </>
}
