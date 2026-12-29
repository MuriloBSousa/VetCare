import { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { apiListAuditoria, apiRelatorioAgendamentos, apiRelatorioFinanceiro } from '../services/relatoriosApi'
import { Badge, Empty } from '../components/ui'
import { date, money } from '../utils/format'

export function Reports() {
  const user = useAuth()
  const isAdmin = user?.perfil === 'admin'
  const [periodo, setPeriodo] = useState<'dia' | 'semana' | 'mes' | 'ano'>('mes')
  const [refDate, setRefDate] = useState(new Date().toISOString().slice(0, 10))
  const [fin, setFin] = useState<any>(null)
  const [ag, setAg] = useState<any>(null)
  const [aud, setAud] = useState<any[]>([])
  const [audMeta, setAudMeta] = useState<any>(null)
  const [audQ, setAudQ] = useState('')
  const [audEnt, setAudEnt] = useState('')
  const [audPage, setAudPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingAud, setLoadingAud] = useState(false)
  const [error, setError] = useState('')

  async function loadResumo() {
    try {
      setLoading(true); setError('')
      const [f, a] = await Promise.all([
        apiRelatorioFinanceiro(periodo, refDate).catch(() => null),
        apiRelatorioAgendamentos(periodo, refDate).catch(() => null),
      ])
      setFin(f); setAg(a)
    } catch (e: any) { setError(e?.message || 'Erro ao carregar relatórios.') }
    finally { setLoading(false) }
  }

  async function loadAuditoria(page = audPage) {
    if (!isAdmin) return
    try {
      setLoadingAud(true)
      const r: any = await apiListAuditoria({ q: audQ, entidade: audEnt, page, per_page: 10 })
      setAud(r.items || [])
      setAudMeta(r.meta || { total: r.total || 0, page, per_page: 10, pages: 1 })
    } catch (e: any) { setError(e?.message || 'Erro ao carregar auditoria.') }
    finally { setLoadingAud(false) }
  }

  useEffect(() => { void loadResumo() }, [periodo, refDate])
  useEffect(() => { setAudPage(1) }, [audQ, audEnt])
  useEffect(() => { void loadAuditoria(audPage) }, [isAdmin, audPage, audQ, audEnt])

  return <div>
    <div className="page-heading"><div><div className="eyebrow">GESTÃO</div><h1>Relatórios</h1><p>Relatórios por período e auditoria do sistema.</p></div></div>

    <section className="panel" style={{ marginBottom: 16 }}>
      <div className="table-toolbar">
        <label className="field" style={{ minWidth: 180 }}><span>Período</span>
          <select value={periodo} onChange={e => setPeriodo(e.target.value as any)}>
            <option value="dia">Dia</option><option value="semana">Semana</option><option value="mes">Mês</option><option value="ano">Ano</option>
          </select>
        </label>
        <label className="field" style={{ minWidth: 180 }}><span>Data de referência</span><input type="date" value={refDate} onChange={e => setRefDate(e.target.value)} /></label>
        <span className="count">{loading ? 'Carregando...' : 'Atualizado'}</span>
      </div>
      {error && <p className="inline-error">{error}</p>}
    </section>

    <div className="stats-grid">
      <div className="stat-card"><div><span className="stat-label">Recebido (período)</span><strong className="stat-value">{money(Number(fin?.resumo?.recebido || 0))}</strong></div></div>
      <div className="stat-card"><div><span className="stat-label">Pagamentos</span><strong className="stat-value">{fin?.resumo?.qtd_pagamentos ?? 0}</strong></div></div>
      <div className="stat-card"><div><span className="stat-label">Atendimentos</span><strong className="stat-value">{fin?.resumo?.total_atendimentos ?? 0}</strong></div></div>
      <div className="stat-card"><div><span className="stat-label">Agendamentos</span><strong className="stat-value">{ag?.total ?? 0}</strong></div></div>
    </div>

    <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-heading"><div><h2>Agendamentos por status</h2><p>Distribuição no período selecionado.</p></div></div>
      {ag?.por_status?.length ? <div className="table-scroll"><table><thead><tr><th>Status</th><th>Total</th></tr></thead><tbody>{ag.por_status.map((r: any) => <tr key={r.status}><td><Badge value={r.status} /></td><td className="strong">{r.total}</td></tr>)}</tbody></table></div> : <Empty title="Sem dados" text="Nenhum agendamento no período." />}
    </section>

    {isAdmin && <section className="panel" style={{ marginTop: 16 }}>
      <div className="panel-heading"><div><h2>Auditoria</h2><p>Registros de ações do sistema (API), com filtros e paginação.</p></div></div>
      <div className="table-toolbar">
        <input className="search-box" style={{ padding: '10px 12px' }} placeholder="Buscar ação, entidade, usuário..." value={audQ} onChange={e => setAudQ(e.target.value)} />
        <select value={audEnt} onChange={e => setAudEnt(e.target.value)}>
          <option value="">Todas as entidades</option>
          <option value="usuarios">Usuários</option>
          <option value="tutores">Tutores</option>
          <option value="animais">Animais</option>
          <option value="agendamentos">Agendamentos</option>
          <option value="atendimentos">Atendimentos</option>
          <option value="pagamentos">Pagamentos</option>
          <option value="servicos_produtos">Serviços/Produtos</option>
          <option value="configuracoes_clinica">Configurações</option>
        </select>
        <span className="count">{loadingAud ? 'Carregando...' : `${audMeta?.total ?? 0} registros`}</span>
      </div>
      {aud.length ? <div className="table-scroll"><table><thead><tr><th>Quando</th><th>Usuário</th><th>Ação</th><th>Entidade</th><th>Detalhes</th></tr></thead><tbody>{aud.map((a: any) => <tr key={a.id}><td>{date(a.created_at, 'dd/MM/yyyy HH:mm')}</td><td>{a.usuario_nome || '-'}</td><td className="strong">{a.acao}</td><td>{a.entidade} #{a.entidade_id ?? '-'}</td><td>{a.detalhes || '-'}</td></tr>)}</tbody></table></div> : (!loadingAud ? <Empty title="Sem auditoria" text="Nenhum registro encontrado para os filtros." /> : <div className="empty"><p>Carregando auditoria...</p></div>)}
      {audMeta && audMeta.pages > 1 && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
        <span className="cell-sub">Página {audMeta.page} de {audMeta.pages}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn secondary" disabled={audPage <= 1 || loadingAud} onClick={() => setAudPage(p => Math.max(1, p - 1))}>Anterior</button>
          <button className="btn secondary" disabled={audPage >= audMeta.pages || loadingAud} onClick={() => setAudPage(p => p + 1)}>Próxima</button>
        </div>
      </div>}
    </section>}
  </div>
}
