import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowRight, CalendarDays, CheckCircle2, Clock3, HeartPulse, PawPrint, UsersRound, Wallet, Activity } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, PieChart, Pie, Cell } from 'recharts'
import { format, subDays, isSameDay, isSameMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useDatabase } from '../hooks/useDatabase'
import { useAuth } from '../hooks/useAuth'
import { PetIllustration } from '../components/PetIllustration'
import { Badge, Empty } from '../components/ui'
import { date, money } from '../utils/format'
import { paidVisit, totalVisit } from '../services/domain'
import { DashboardTrends } from '../components/DashboardTrends'

export function Dashboard() {
 const db=useDatabase(), now=new Date(), user=useAuth()
 const role = user?.perfil ?? 'admin'
 const tutorId = role==='tutor' ? user?.tutorId : undefined
 const myAnimals = tutorId ? db.animais.filter(a=>a.tutorId===tutorId) : db.animais
 const myAppts = tutorId ? db.agendamentos.filter(a=>a.tutorId===tutorId) : db.agendamentos
 const myVisits = tutorId ? db.atendimentos.filter(a=>a.tutorId===tutorId) : db.atendimentos

 const today=myAppts.filter(a=>isSameDay(new Date(a.inicio),now)&&['confirmado','pendente'].includes(a.status))
 const pending=myAppts.filter(a=>a.status==='pendente').length
 const completed=myVisits.filter(a=>a.status==='concluido').length
 const revenue=db.pagamentos.filter(p=>p.status==='pago'&&isSameMonth(new Date(p.data),now) && (!tutorId || myVisits.some(v=>v.id===p.atendimentoId))).reduce((s,p)=>s+p.valor,0)
 const balance=myVisits.reduce((s,v)=>s+Math.max(0,totalVisit(db,v.id)-paidVisit(db,v.id)),0)
 const metrics = role==='tutor' ? [
  {label:'Meus animais',value:myAnimals.length,icon:PawPrint,sub:'Animais vinculados a você',tone:'blue',to:'/animais'},
  {label:'Agendamentos',value:myAppts.length,icon:CalendarDays,sub:pending+' pendente(s)',tone:'amber',to:'/agendamentos'},
  {label:'Consultas de hoje',value:today.length,icon:Clock3,sub:'Para hoje',tone:'mint',to:'/agendamentos'},
  {label:'Atendimentos concluídos',value:completed,icon:CheckCircle2,sub:'Histórico do seu pet',tone:'violet',to:'/agendamentos'}
 ] : [
  {label:'Tutores cadastrados',value:db.tutores.length,icon:UsersRound,sub:'Total de tutores',tone:'mint',to:'/tutores'},
  {label:'Animais cadastrados',value:db.animais.length,icon:PawPrint,sub:'Pacientes da clínica',tone:'blue',to:'/animais'},
  {label:'Consultas de hoje',value:today.length,icon:CalendarDays,sub:pending+' solicitações pendentes',tone:'amber',to:'/agendamentos'},
  {label:'Faturamento do mês',value:money(revenue),icon:Wallet,sub:money(balance)+' em aberto',tone:'violet',to:'/financeiro'}
 ]
 const days=Array.from({length:7},(_,i)=>subDays(now,6-i))
 const chart=days.map(d=>({name:format(d,'EEE',{locale:ptBR}).replace('.',''),atendimentos:myVisits.filter(v=>isSameDay(new Date(v.inicio),d)&&v.status==='concluido').length}))
 const species=db.especies.map(s=>({name:s.nome,value:myAnimals.filter(a=>a.especieId===s.id).length})).filter(s=>s.value)
 const colors=['#35a68a','#76b8a6','#9abfc9','#e6bc72','#8295aa','#b4d6c7']
 const next=myAppts.filter(a=>new Date(a.inicio)>=subDays(now,1)&&['confirmado','pendente'].includes(a.status)).sort((a,b)=>a.inicio.localeCompare(b.inicio)).slice(0,5)
 const title = role==='tutor' ? 'Área do tutor' : role==='veterinario' ? 'Área do veterinário' : 'Painel administrativo'
 return <>
 <div className="page-heading dashboard-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> {title.toUpperCase()}</div><h1>Visão geral</h1><p>{role==='tutor' ? 'Acompanhe seus animais e agendamentos.' : 'Acompanhe a rotina da sua clínica em um só lugar.'}</p></div><Link className="btn primary" to="/agendamentos?novo=1"><CalendarDays size={18}/> {role==='tutor' ? 'Solicitar agendamento' : 'Novo agendamento'}</Link></div>
 <section className="welcome"><div className="welcome-copy"><div className="welcome-label"><HeartPulse size={15}/> {role==='tutor' ? 'BEM-VINDO(A)' : 'DEMONSTRAÇÃO LOCAL'}</div><h2>{role==='tutor' ? `Olá, ${user?.nome?.split(' ')[0] || 'tutor'}.` : 'Uma clínica bem cuidada.'}</h2><p>{role==='tutor' ? 'Aqui você pode ver seus animais e solicitar agendamentos de serviços.' : 'Veja os principais dados e organize os próximos atendimentos.'}</p></div><PetIllustration/></section>
 <div className="metrics">{metrics.map(m=><Link className="metric-card" key={m.label} to={m.to}><div className="metric-top"><span className={'metric-icon '+m.tone}><m.icon size={21}/></span><ArrowDownRight size={16} className="metric-arrow"/></div><div className="metric-value">{m.value}</div><div className="metric-label">{m.label}</div><div className="metric-sub">{m.sub}</div></Link>)}</div>
 <div className="dashboard-grid"><section className="panel chart-panel"><div className="panel-heading"><div><div className="section-kicker">DESEMPENHO</div><h2>Atendimentos recentes</h2><p>Atendimentos concluídos nos últimos 7 dias</p></div><span className="chart-tag"><Activity size={14}/> 7 dias</span></div>
 <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart} margin={{top:12,right:8,left:-25,bottom:0}}><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#e4ebe8"/><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill:'#687b76',fontSize:12}}/><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{fill:'#687b76',fontSize:12}}/><Tooltip cursor={{fill:'#edf7f2'}}/><Bar isAnimationActive={false} dataKey="atendimentos" name="Atendimentos" fill="#35A68A" radius={[5,5,0,0]} maxBarSize={36}/></BarChart></ResponsiveContainer></div>
 </section><section className="panel species-panel"><div className="panel-heading"><div><div className="section-kicker">PACIENTES</div><h2>Animais por espécie</h2><p>Distribuição dos cadastros</p></div></div>
 {species.length?<div className="species-content"><div className="donut"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie isAnimationActive={false} data={species} dataKey="value" innerRadius="68%" outerRadius="92%" paddingAngle={3} stroke="none">{species.map((s,i)=><Cell key={s.name} fill={colors[i%colors.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer><div className="donut-center"><strong>{myAnimals.length}</strong><small>animais</small></div></div><div className="legend">{species.map((s,i)=><div key={s.name}><span style={{background:colors[i%colors.length]}}/><label>{s.name}</label><strong>{s.value}</strong></div>)}</div></div>:<Empty title="Sem animais" text="Nenhum animal cadastrado."/>}
 </section></div>
 <section className="panel agenda-panel"><div className="panel-heading"><div><div className="section-kicker">AGENDA</div><h2>Próximos agendamentos</h2><p>{role==='tutor' ? 'Seus próximos agendamentos' : 'Os próximos atendimentos da clínica'}</p></div><Link className="text-link" to="/agendamentos">Ver agendamentos <ArrowRight size={16}/></Link></div>
 {next.length?<div className="table-scroll"><table><thead><tr><th>Animal</th><th>Tutor</th><th>Serviço</th><th>Data e horário</th><th>Status</th></tr></thead><tbody>{next.map(a=><tr key={a.id}><td className="strong">{db.animais.find(x=>x.id===a.animalId)?.nome}</td><td>{db.tutores.find(x=>x.id===a.tutorId)?.nome}</td><td>{db.catalogo.find(x=>x.id===a.servicoId)?.nome}</td><td>{date(a.inicio,'dd/MM — HH:mm')}</td><td><Badge value={a.status}/></td></tr>)}</tbody></table></div>:<Empty title="Nenhum agendamento futuro" text="Novas consultas aparecerão aqui."/>}</section>
 {role!=='tutor' && <DashboardTrends/>}
 <div className="dashboard-foot"><CheckCircle2 size={15}/> {completed} atendimentos concluídos <span>•</span> <Clock3 size={15}/> Dados locais atualizados</div>
 </>
}
