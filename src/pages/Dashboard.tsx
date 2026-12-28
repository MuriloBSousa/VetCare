import { useEffect, useState } from 'react'
import { PawPrint, CalendarDays, Stethoscope, Wallet, Clock3, TrendingUp, CircleCheckBig } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { apiListAgendamentos } from '../services/agendamentosApi'
import { apiListAnimais } from '../services/animaisApi'
import { apiListPagamentos } from '../services/financeiroApi'
import { apiListAtendimentos } from '../services/atendimentosApi'
import { Badge, Empty } from '../components/ui'
import { money, date } from '../utils/format'

export function Dashboard() {
 const user = useAuth()
 const [loading,setLoading] = useState(true)
 const [stats,setStats] = useState({animais:0, agendamentosHoje:0, pendentes:0, atendimentos:0, recebido:0})
 const [proximos,setProximos] = useState<any[]>([])

 useEffect(()=>{ (async()=>{
  try{
    const results = await Promise.allSettled([apiListAnimais(), apiListAgendamentos(), apiListAtendimentos(), apiListPagamentos()])
    const animais = results[0].status==='fulfilled' ? (results[0].value as any[]).length : 0
    const ags = results[1].status==='fulfilled' ? (results[1].value as any[]) : []
    const atds = results[2].status==='fulfilled' ? (results[2].value as any[]) : []
    const pags = results[3].status==='fulfilled' ? (results[3].value as any[]) : []
    const hoje = new Date().toISOString().slice(0,10)
    const agsHoje = ags.filter((a:any)=>String(a.inicio_em).slice(0,10)===hoje)
    const pendentes = ags.filter((a:any)=>a.status==='pendente').length
    const recebido = pags.filter((p:any)=>p.status==='pago').reduce((s:number,p:any)=>s+Number(p.valor||0),0)
    const proximosAgs = ags
      .filter((a:any)=>['pendente','confirmado'].includes(a.status) && String(a.inicio_em) >= new Date().toISOString().slice(0,16).replace('T',' '))
      .sort((a:any,b:any)=>String(a.inicio_em).localeCompare(String(b.inicio_em)))
      .slice(0,6)
    setStats({animais, agendamentosHoje: agsHoje.length, pendentes, atendimentos: atds.length, recebido})
    setProximos(proximosAgs)
  } finally { setLoading(false) }
 })() },[])

 const cards = [
  {label:'Animais cadastrados', value: stats.animais, icon:PawPrint, tone:'teal', hint:'Total no sistema'},
  {label:'Agendamentos de hoje', value: stats.agendamentosHoje, icon:CalendarDays, tone:'amber', hint:'Consultas do dia'},
  {label:'Pendentes de confirmação', value: stats.pendentes, icon:Clock3, tone:'blue', hint:'Aguardando ação'},
  {label:'Atendimentos', value: stats.atendimentos, icon:Stethoscope, tone:'green', hint:'Registros clínicos'},
 ]

 return <div>
  <div className="page-heading">
    <div>
      <div className="eyebrow">VISÃO GERAL</div>
      <h1>Dashboard</h1>
      <p>Bem-vindo{user?.nome ? `, ${user.nome}` : ''}. Aqui está um resumo da clínica.</p>
    </div>
  </div>

  <div className="stats-grid">
    {cards.map(c=>{ const Icon=c.icon; return <div className="stat-card" key={c.label}>
      <div className={`stat-icon ${c.tone}`}><Icon size={22}/></div>
      <div>
        <span className="stat-label">{c.label}</span>
        <strong className="stat-value">{loading ? '...' : c.value}</strong>
        <div style={{fontSize:12,color:'var(--ink-500)',marginTop:4}}>{c.hint}</div>
      </div>
    </div> })}
  </div>

  <div style={{display:'grid',gridTemplateColumns:'2fr 1fr',gap:16,marginTop:16}}>
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Próximos agendamentos</h2>
          <p>Compromissos pendentes ou confirmados mais próximos.</p>
        </div>
      </div>
      {!loading && proximos.length ? (
        <div className="table-scroll">
          <table>
            <thead><tr><th>Data/Hora</th><th>Animal</th><th>Tutor</th><th>Veterinário</th><th>Status</th></tr></thead>
            <tbody>
              {proximos.map((a:any)=>(
                <tr key={a.id}>
                  <td className="strong">{date(a.inicio_em,'dd/MM/yyyy HH:mm')}</td>
                  <td>{a.animal_nome}</td>
                  <td>{a.tutor_nome}</td>
                  <td>{a.veterinario_nome}</td>
                  <td><Badge value={a.status}/></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (!loading ? <Empty title="Nenhum agendamento próximo" text="Os próximos agendamentos aparecerão aqui." /> : <div className="empty"><p>Carregando...</p></div>)}
    </section>

    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Resumo financeiro</h2>
          <p>Total recebido (pagamentos pagos).</p>
        </div>
      </div>
      <div style={{padding:'8px 4px'}}>
        <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:16}}>
          <div className="stat-icon green"><Wallet size={22}/></div>
          <div>
            <div style={{fontSize:13,color:'var(--ink-500)'}}>Total recebido</div>
            <div style={{fontSize:28,fontWeight:800,color:'var(--ink-900)'}}>{loading ? '...' : money(stats.recebido)}</div>
          </div>
        </div>
        <div style={{display:'grid',gap:10}}>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:14}}><span style={{color:'var(--ink-600)'}}><TrendingUp size={14} style={{verticalAlign:'-2px'}}/> Atendimentos</span><strong>{loading?'...':stats.atendimentos}</strong></div>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:14}}><span style={{color:'var(--ink-600)'}}><CircleCheckBig size={14} style={{verticalAlign:'-2px'}}/> Agendamentos hoje</span><strong>{loading?'...':stats.agendamentosHoje}</strong></div>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:14}}><span style={{color:'var(--ink-600)'}}><Clock3 size={14} style={{verticalAlign:'-2px'}}/> Pendentes</span><strong>{loading?'...':stats.pendentes}</strong></div>
        </div>
      </div>
    </section>
  </div>
 </div>
}
