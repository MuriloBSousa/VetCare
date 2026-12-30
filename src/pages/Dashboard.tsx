import { useEffect, useMemo, useState } from 'react'
import { PawPrint, CalendarDays, Stethoscope, Wallet, Clock3, TrendingUp, CircleCheckBig, ArrowRight, Activity, Users, CalendarPlus2, BadgeDollarSign } from 'lucide-react'
import { Link } from 'react-router-dom'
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
 const [animais,setAnimais] = useState<any[]>([])
 const [ags,setAgs] = useState<any[]>([])
 const [atds,setAtds] = useState<any[]>([])
 const [pags,setPags] = useState<any[]>([])

 useEffect(()=>{ (async()=>{
  try{
    const results = await Promise.allSettled([apiListAnimais(), apiListAgendamentos(), apiListAtendimentos(), apiListPagamentos()])
    const asList = (v:any) => Array.isArray(v) ? v : (v?.items || [])
    setAnimais(results[0].status==='fulfilled' ? asList(results[0].value) : [])
    setAgs(results[1].status==='fulfilled' ? asList(results[1].value) : [])
    setAtds(results[2].status==='fulfilled' ? asList(results[2].value) : [])
    setPags(results[3].status==='fulfilled' ? asList(results[3].value) : [])
  } finally { setLoading(false) }
 })() },[])

 const stats = useMemo(()=>{
  const hoje = new Date().toISOString().slice(0,10)
  const agsHoje = ags.filter((a:any)=>String(a.inicio_em).slice(0,10)===hoje)
  const pendentes = ags.filter((a:any)=>a.status==='pendente').length
  const confirmados = ags.filter((a:any)=>a.status==='confirmado').length
  const concluidos = ags.filter((a:any)=>a.status==='concluido').length
  const recebido = pags.filter((p:any)=>p.status==='pago').reduce((s:number,p:any)=>s+Number(p.valor||0),0)
  const pendentePg = pags.filter((p:any)=>p.status==='pendente').reduce((s:number,p:any)=>s+Number(p.valor||0),0)
  const proximos = ags
    .filter((a:any)=>['pendente','confirmado'].includes(a.status) && String(a.inicio_em) >= new Date().toISOString().slice(0,16).replace('T',' '))
    .sort((a:any,b:any)=>String(a.inicio_em).localeCompare(String(b.inicio_em)))
    .slice(0,6)
  const recentes = [...atds].sort((a:any,b:any)=>String(b.inicio_em||'').localeCompare(String(a.inicio_em||''))).slice(0,5)
  return { agsHoje, pendentes, confirmados, concluidos, recebido, pendentePg, proximos, recentes }
 },[ags,atds,pags])

 const totalAgs = ags.length || 1
 const statusBars = [
  {label:'Pendentes', value: stats.pendentes, color:'#f59e0b'},
  {label:'Confirmados', value: stats.confirmados, color:'#3b82f6'},
  {label:'Concluídos', value: stats.concluidos, color:'#10b981'},
 ]

 const cards = [
  {label:'Animais cadastrados', value: animais.length, icon:PawPrint, bg:'linear-gradient(135deg,#0f766e,#14b8a6)', light:'#ecfeff'},
  {label:'Agendamentos hoje', value: stats.agsHoje.length, icon:CalendarDays, bg:'linear-gradient(135deg,#2563eb,#60a5fa)', light:'#eff6ff'},
  {label:'Pendentes', value: stats.pendentes, icon:Clock3, bg:'linear-gradient(135deg,#d97706,#fbbf24)', light:'#fffbeb'},
  {label:'Recebido', value: money(stats.recebido), icon:BadgeDollarSign, bg:'linear-gradient(135deg,#059669,#34d399)', light:'#ecfdf5'},
 ]

 const hour = new Date().getHours()
 const saudacao = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'

 return <div style={{display:'grid',gap:18}}>
  <section style={{
    background:'linear-gradient(135deg,#0f766e 0%, #115e59 45%, #134e4a 100%)',
    borderRadius:24, padding:'24px 24px', color:'#fff', position:'relative', overflow:'hidden',
    boxShadow:'0 10px 30px rgba(15,118,110,.18)'
  }}>
    <div style={{position:'absolute',right:-30,top:-30,width:180,height:180,borderRadius:'50%',background:'rgba(255,255,255,.08)'}} />
    <div style={{position:'absolute',right:120,bottom:-40,width:140,height:140,borderRadius:'50%',background:'rgba(255,255,255,.06)'}} />
    <div style={{display:'flex',justifyContent:'space-between',gap:16,alignItems:'flex-start',flexWrap:'wrap',position:'relative'}}>
      <div>
        <div style={{fontSize:13,opacity:.85,fontWeight:700,letterSpacing:'.08em',textTransform:'uppercase',marginBottom:8}}>Painel de controle</div>
        <h1 style={{margin:0,fontSize:'clamp(22px,2.4vw,28px)',lineHeight:1.3,fontWeight:700,color:'#fff'}}>
          {saudacao}{user?.nome ? `, ${user.nome.split(' ')[0]}` : ''} 👋
        </h1>
        <p style={{margin:'6px 0 0',fontSize:14,color:'rgba(255,255,255,.9)',maxWidth:560,lineHeight:1.5}}>
          Indicadores da clínica, próximos atendimentos e financeiro em um só lugar.
        </p>
      </div>
      <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
        <Link to="/agendamentos" className="btn primary" style={{background:'#fff',color:'#0f766e',border:'none'}}><CalendarPlus2 size={18}/> Novo agendamento</Link>
        <Link to="/atendimentos" className="btn secondary" style={{background:'rgba(255,255,255,.14)',color:'#fff',border:'1px solid rgba(255,255,255,.25)'}}><Stethoscope size={18}/> Atendimentos</Link>
      </div>
    </div>
  </section>

  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,200px),1fr))',gap:14}}>
  {cards.map(c => { const Icon = c.icon; return (
    <div key={c.label} style={{background:'#fff',border:'1px solid #e8eef2',borderRadius:16,padding:'16px 18px',display:'flex',justifyContent:'space-between',alignItems:'center',gap:12}}>
      <div style={{minWidth:0}}>
        <div style={{fontSize:13,color:'#64748b',fontWeight:600,marginBottom:4}}>{c.label}</div>
        <div style={{fontSize:'clamp(20px,2vw,26px)',fontWeight:800,color:'#0f172a',lineHeight:1.3}}>
          {loading ? '...' : c.value}
        </div>
      </div>
      <div style={{width:40,height:40,flexShrink:0,borderRadius:12,background:c.bg,display:'grid',placeItems:'center',color:'#fff'}}>
        <Icon size={20}/>
      </div>
    </div>
  )})}
</div>

  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%, 480px),1fr))',gap:16,alignItems:'stretch'}}>
    <section className="panel" style={{borderRadius:22}}>
      <div className="panel-heading" style={{marginBottom:10}}>
        <div>
          <h2 style={{display:'flex',alignItems:'center',gap:8}}><CalendarDays size={20} color="#0f766e"/> Próximos agendamentos</h2>
          <p>Os próximos compromissos da clínica (pendentes e confirmados).</p>
        </div>
        <Link to="/agendamentos" style={{fontSize:14,fontWeight:700,color:'#0f766e',textDecoration:'none',display:'inline-flex',alignItems:'center',gap:6}}>Ver todos <ArrowRight size={16}/></Link>
      </div>
      {!loading && stats.proximos.length ? (
        <div className="table-scroll">
          <table>
            <thead><tr><th>Data/Hora</th><th>Paciente</th><th>Tutor</th><th>Veterinário</th><th>Status</th></tr></thead>
            <tbody>
              {stats.proximos.map((a:any)=>(
                <tr key={a.id}>
                  <td className="strong">{date(a.inicio_em,'dd/MM/yyyy HH:mm')}</td>
                  <td><div style={{fontWeight:600}}>{a.animal_nome}</div><div style={{fontSize:12,color:'#64748b'}}>{a.servico_nome || 'Consulta'}</div></td>
                  <td>{a.tutor_nome}</td>
                  <td>{a.veterinario_nome}</td>
                  <td><Badge value={a.status}/></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (!loading ? <Empty title="Nenhum agendamento próximo" text="Quando houver agendamentos, eles aparecerão aqui." /> : <div className="empty"><p>Carregando agendamentos...</p></div>)}
    </section>

    <section className="panel" style={{borderRadius:22,minWidth:0,overflow:'visible'}}>
      <div className="panel-heading">
        <div style={{minWidth:0}}>
          <h2 style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',lineHeight:1.3}}><Activity size={20} color="#0f766e"/> Resumo rápido</h2>
          <p>Visão geral do desempenho.</p>
        </div>
      </div>
      <div style={{padding:'16px 24px 24px', display:'grid', gap:18}}>
      <div style={{display:'grid',gap:16}}>
        <div style={{background:'#f8fafc',border:'1px solid #edf2f7',borderRadius:16,padding:18}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,marginBottom:8,flexWrap:'wrap'}}>
            <span style={{fontSize:13,color:'#64748b',fontWeight:600}}>Receita recebida</span>
            <Wallet size={18} color="#059669"/>
          </div>
          <div style={{fontSize:26,fontWeight:800,color:'#0f172a',lineHeight:1.2,wordBreak:'break-word'}}>{loading ? '...' : money(stats.recebido)}</div>
          <div style={{fontSize:12,color:'#64748b',marginTop:6}}>Pendente: {loading ? '...' : money(stats.pendentePg)}</div>
        </div>

        <div style={{display:'grid',gap:10}}>
          {statusBars.map(s => {
            const pct = Math.round((s.value / totalAgs) * 100)
            return <div key={s.label}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,fontSize:13,marginBottom:6}}>
                <span style={{color:'#475569',fontWeight:600,minWidth:0}}>{s.label}</span>
                <span style={{color:'#0f172a',fontWeight:700,flexShrink:0,marginLeft:8}}>{loading ? '...' : s.value}</span>
              </div>
              <div style={{height:9,background:'#eef2f7',borderRadius:999,overflow:'hidden'}}>
                <div style={{width:`${loading ? 0 : pct}%`,height:'100%',background:s.color,borderRadius:999,transition:'width .3s ease'}} />
              </div>
            </div>
          })}
        </div>

        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12,marginTop:4}}>
          <div style={{padding:16,borderRadius:14,background:'#f0fdfa',border:'1px solid #ccfbf1',minWidth:0}}>
            <div style={{fontSize:12,color:'#0f766e',fontWeight:700,marginBottom:6,lineHeight:1.4}}>Atendimentos</div>
            <div style={{fontSize:26,fontWeight:800,color:'#134e4a',lineHeight:1.1}}>{loading?'...':atds.length}</div>
          </div>
          <div style={{padding:16,borderRadius:14,background:'#eff6ff',border:'1px solid #dbeafe',minWidth:0}}>
            <div style={{fontSize:12,color:'#1d4ed8',fontWeight:700,marginBottom:6,lineHeight:1.4}}>Confirmados</div>
            <div style={{fontSize:26,fontWeight:800,color:'#1e3a8a',lineHeight:1.1}}>{loading?'...':stats.confirmados}</div>
          </div>
        </div>
      </div>
      </div>
    </section>
  </div>

  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))',gap:16}}>
    <section className="panel" style={{borderRadius:22}}>
      <div className="panel-heading">
        <div>
          <h2 style={{display:'flex',alignItems:'center',gap:8}}><Stethoscope size={20} color="#0f766e"/> Últimos atendimentos</h2>
          <p>Registros mais recentes da clínica.</p>
        </div>
      </div>
      {!loading && stats.recentes.length ? (
        <div style={{display:'grid',gap:10,padding:'0 24px 12px'}}>
          {stats.recentes.map((a:any)=>(
            <div key={a.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,padding:'12px 2px',borderBottom:'1px solid #eef2f7'}}>
              <div>
                <div style={{fontWeight:700,color:'#0f172a'}}>{a.animal_nome || 'Atendimento'}</div>
                <div style={{fontSize:12,color:'#64748b',marginTop:3}}>{a.tutor_nome || 'Tutor'} • {date(a.inicio_em,'dd/MM/yyyy HH:mm')}</div>
              </div>
              <Badge value={a.status || 'em_andamento'} />
            </div>
          ))}
        </div>
      ) : (!loading ? <Empty title="Sem atendimentos" text="Os atendimentos recentes aparecerão aqui." /> : <div className="empty"><p>Carregando...</p></div>)}
    </section>

    <section className="panel" style={{borderRadius:22}}>
      <div className="panel-heading">
        <div>
          <h2 style={{display:'flex',alignItems:'center',gap:8}}><Users size={20} color="#0f766e"/> Acesso rápido</h2>
          <p>Atalhos para as ações mais usadas.</p>
        </div>
      </div>
      <div style={{display:'grid',gap:10,padding:'16px 20px 20px'}}>
        {[
          {to:'/agendamentos', label:'Gerenciar agendamentos', desc:'Confirmar, remarcar e acompanhar consultas', icon:CalendarDays},
          {to:'/atendimentos', label:'Abrir atendimentos', desc:'Iniciar e concluir atendimentos clínicos', icon:Stethoscope},
          {to:'/animais', label:'Cadastrar e consultar animais', desc:'Gerencie pacientes e seus tutores', icon:PawPrint},
          {to:'/financeiro', label:'Controle financeiro', desc:'Registre pagamentos e acompanhe recebimentos', icon:Wallet},
        ].map(item=>{ const Icon=item.icon; return (
          <Link key={item.to} to={item.to} style={{textDecoration:'none',color:'inherit',display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,padding:'14px 14px',border:'1px solid #e8eef2',borderRadius:14,background:'#fff'}}>
            <div style={{display:'flex',alignItems:'center',gap:12}}>
              <div style={{width:40,height:40,borderRadius:12,background:'#f0fdfa',color:'#0f766e',display:'grid',placeItems:'center'}}><Icon size={18}/></div>
              <div>
                <div style={{fontWeight:700,color:'#0f172a',fontSize:14}}>{item.label}</div>
                <div style={{fontSize:12,color:'#64748b',marginTop:2}}>{item.desc}</div>
              </div>
            </div>
            <ArrowRight size={16} color="#94a3b8"/>
          </Link>
        )})}
      </div>
    </section>
  </div>
 </div>
}
