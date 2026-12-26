import { useEffect, useState } from 'react'
import { PawPrint, CalendarDays, Stethoscope, Wallet } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { apiListAgendamentos } from '../services/agendamentosApi'
import { apiListAnimais } from '../services/animaisApi'
import { apiListPagamentos } from '../services/financeiroApi'
import { apiListAtendimentos } from '../services/atendimentosApi'
import { money } from '../utils/format'

export function Dashboard() {
 const user = useAuth()
 const [loading,setLoading] = useState(true)
 const [stats,setStats] = useState({animais:0, agendamentos:0, atendimentos:0, recebido:0})

 useEffect(()=>{ (async()=>{
  try{
    const results = await Promise.allSettled([apiListAnimais(), apiListAgendamentos(), apiListAtendimentos(), apiListPagamentos()])
    const animais = results[0].status==='fulfilled' ? (results[0].value as any[]).length : 0
    const ags = results[1].status==='fulfilled' ? (results[1].value as any[]) : []
    const atds = results[2].status==='fulfilled' ? (results[2].value as any[]).length : 0
    const pags = results[3].status==='fulfilled' ? (results[3].value as any[]) : []
    const recebido = pags.filter((p:any)=>p.status==='pago').reduce((s:number,p:any)=>s+Number(p.valor||0),0)
    const pendentes = ags.filter((a:any)=>a.status==='pendente' || a.status==='confirmado').length
    setStats({animais, agendamentos: pendentes, atendimentos: atds, recebido})
  } finally { setLoading(false) }
 })() },[])

 const cards = [
  {label:'Animais', value: stats.animais, icon:PawPrint, tone:'teal'},
  {label:'Agendamentos ativos', value: stats.agendamentos, icon:CalendarDays, tone:'amber'},
  {label:'Atendimentos', value: stats.atendimentos, icon:Stethoscope, tone:'blue'},
  {label:'Recebido (total)', value: money(stats.recebido), icon:Wallet, tone:'green'},
 ]

 return <div>
  <div className="page-heading"><div><div className="eyebrow">VISAO GERAL</div><h1>Dashboard</h1><p>Bem-vindo{user?.nome ? `, ${user.nome}` : ''}. Resumo carregado da API.</p></div></div>
  <div className="stats-grid">
    {cards.map(c=>{ const Icon=c.icon; return <div className="stat-card" key={c.label}><div className={`stat-icon ${c.tone}`}><Icon size={22}/></div><div><span className="stat-label">{c.label}</span><strong className="stat-value">{loading ? '...' : c.value}</strong></div></div> })}
  </div>
  <section className="panel" style={{marginTop:16}}>
    <div className="panel-heading"><div><h2>Integração com API</h2><p>Os indicadores acima são carregados do backend PHP/MySQL. As telas de Tutores, Animais, Usuários, Agendamentos, Atendimentos, Prontuários e Financeiro já usam a API.</p></div></div>
  </section>
 </div>
}
