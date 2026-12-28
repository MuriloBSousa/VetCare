import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { apiListAuditoria, apiRelatórioAgendamentos, apiRelatórioFinanceiro } from '../services/relatoriosApi'
import { Badge, Empty } from '../components/ui'
import { date, money } from '../utils/format'

export function Reports() {
 const user = useAuth()
 const isAdmin = user?.perfil === 'admin'
 const [periodo,setPeríodo] = useState<'dia'|'semana'|'mes'|'ano'>('mes')
 const [refDate,setRefDate] = useState(new Date().toISOString().slice(0,10))
 const [fin,setFin] = useState<any>(null)
 const [ag,setAg] = useState<any>(null)
 const [aud,setAud] = useState<any[]>([])
 const [loading,setLoading] = useState(true)
 const [error,setError] = useState('')

 async function load(){
  try{ setLoading(true); setError('')
    const [f,a,au] = await Promise.all([
      apiRelatórioFinanceiro(periodo, refDate).catch(()=>null),
      apiRelatórioAgendamentos(periodo, refDate).catch(()=>null),
      isAdmin ? apiListAuditoria().catch(()=>[]) : Promise.resolve([])
    ])
    setFin(f); setAg(a); setAud(au as any[])
  }catch(e:any){ setError(e?.message || 'Erro ao carregar relatorios.') }
  finally{ setLoading(false) }
 }
 useEffect(()=>{ void load() },[periodo, refDate, isAdmin])

 return <div>
  <div className="page-heading"><div><div className="eyebrow">GESTAO</div><h1>Relatórios</h1><p>Relatórios por periodo e auditoria (API).</p></div></div>

  <section className="panel" style={{marginBottom:16}}>
    <div className="table-toolbar">
      <label className="field" style={{minWidth:180}}><span>Período</span>
        <select value={periodo} onChange={e=>setPeríodo(e.target.value as any)}>
          <option value="dia">Dia</option><option value="semana">Semana</option><option value="mes">Mês</option><option value="ano">Ano</option>
        </select>
      </label>
      <label className="field" style={{minWidth:180}}><span>Data referencia</span><input type="date" value={refDate} onChange={e=>setRefDate(e.target.value)} /></label>
      <span className="count">{loading ? 'Carregando...' : 'Atualizado'}</span>
    </div>
    {error && <p className="inline-error">{error}</p>}
  </section>

  <div className="stats-grid">
    <div className="stat-card"><div><span className="stat-label">Recebido (periodo)</span><strong className="stat-value">{money(Number(fin?.resumo?.recebido||0))}</strong></div></div>
    <div className="stat-card"><div><span className="stat-label">Pagamentos</span><strong className="stat-value">{fin?.resumo?.qtd_pagamentos ?? 0}</strong></div></div>
    <div className="stat-card"><div><span className="stat-label">Aténdimentos</span><strong className="stat-value">{fin?.resumo?.total_atendimentos ?? 0}</strong></div></div>
    <div className="stat-card"><div><span className="stat-label">Agendamentos</span><strong className="stat-value">{ag?.total ?? 0}</strong></div></div>
  </div>

  <section className="panel" style={{marginTop:16}}>
    <div className="panel-heading"><div><h2>Agendamentos por status</h2><p>Período selecionado.</p></div></div>
    {ag?.por_status?.length ? <div className="table-scroll"><table><thead><tr><th>Status</th><th>Total</th></tr></thead><tbody>{ag.por_status.map((r:any)=><tr key={r.status}><td><Badge value={r.status}/></td><td className="strong">{r.total}</td></tr>)}</tbody></table></div> : <Empty title="Sem dados" text="Nenhum agendamento no periodo." />}
  </section>

  {isAdmin && <section className="panel" style={{marginTop:16}}>
    <div className="panel-heading"><div><h2>Auditoria (recentes)</h2><p>Últimos registros da API.</p></div></div>
    {aud.length ? <div className="table-scroll"><table><thead><tr><th>Quando</th><th>Usuário</th><th>Ação</th><th>Entidade</th><th>Descrição</th></tr></thead><tbody>{aud.slice(0,50).map((a:any)=><tr key={a.id}><td>{date(a.created_at,'dd/MM/yyyy HH:mm')}</td><td>{a.usuario_nome||'-'}</td><td>{a.acao}</td><td>{a.entidade} #{a.entidade_id ?? '-'}</td><td>{a.descricao || '-'}</td></tr>)}</tbody></table></div> : <Empty title="Sem auditoria" text="Nenhum registro encontrado." />}
  </section>}
 </div>
}
