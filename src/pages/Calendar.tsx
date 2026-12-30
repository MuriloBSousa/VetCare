import { useEffect, useState } from 'react'
import { apiListAgendamentos } from '../services/agendamentosApi'
import { Badge, Empty, type NoticeFn } from '../components/ui'
import { date, normalize } from '../utils/format'

export function Calendar({notify}:{notify:NoticeFn; openVisit?: (id:string)=>void}) {
 const [items,setItems] = useState<any[]>([])
 const [loading,setLoading] = useState(true)
 const [q,setQ] = useState('')
 const [day,setDay] = useState('')

 async function load(){
  try{ setLoading(true); const r:any = await apiListAgendamentos(); setItems(Array.isArray(r) ? r : (r?.items || [])) }
  catch(e:any){ notify(e?.message || 'Erro ao carregar agenda.', true) }
  finally{ setLoading(false) }
 }
 useEffect(()=>{ void load() },[])

 const rows = items
  .filter(a=> (!day || String(a.inicio_em).slice(0,10)===day) && normalize([a.animal_nome,a.tutor_nome,a.veterinario_nome,a.servico_nome].join(' ')).includes(normalize(q)))
  .sort((a,b)=>String(a.inicio_em).localeCompare(String(b.inicio_em)))

 const groups = rows.reduce((acc:any, a:any)=>{ const k = String(a.inicio_em).slice(0,10); (acc[k]=acc[k]||[]).push(a); return acc }, {} as Record<string,any[]>)
 const keys = Object.keys(groups).sort()

 return <div>
  <div className="page-heading"><div><div className="eyebrow">ROTINA CLINICA</div><h1>Agenda</h1><p>Visualizacao de agendamentos carregados da API.</p></div></div>
  <section className="panel">
    <div className="table-toolbar">
      <input className="search-input" placeholder="Buscar na agenda..." value={q} onChange={e=>setQ(e.target.value)} />
      <input type="date" value={day} onChange={e=>setDay(e.target.value)} />
      <span className="count">{loading?'Carregando...':`${rows.length} agendamentos`}</span>
    </div>
    {!loading && keys.length ? <div className="stack-list">
      {keys.map(k=> <div key={k} className="panel" style={{padding:16}}>
        <h3 style={{marginBottom:10}}>{date(k,'dd/MM/yyyy')}</h3>
        <div className="table-scroll"><table><thead><tr><th>Horário</th><th>Animal</th><th>Tutor</th><th>Veterinário</th><th>Serviço</th><th>Status</th></tr></thead>
        <tbody>{groups[k].map((a:any)=><tr key={a.id}><td className="strong">{date(a.inicio_em,'HH:mm')}</td><td>{a.animal_nome}</td><td>{a.tutor_nome}</td><td>{a.veterinario_nome}</td><td>{a.servico_nome}</td><td><Badge value={a.status}/></td></tr>)}</tbody></table></div>
      </div>)}
    </div> : (!loading ? <Empty title="Nenhum agendamento" text="Nao ha agendamentos para os filtros selecionados." /> : <div className="empty"><p>Carregando agenda...</p></div>)}
  </section>
 </div>
}
