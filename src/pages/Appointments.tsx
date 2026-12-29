import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Check, X, RefreshCw } from 'lucide-react'
import { Editor, type Field } from '../components/Editor'
import { Badge, Empty, Modal, SearchBox, errorMessage, type NoticeFn } from '../components/ui'
import { apiListAgendamentos, apiCreateAgendamento, apiUpdateAgendamentoStatus } from '../services/agendamentosApi'
import { apiListTutores } from '../services/tutoresApi'
import { apiListAnimais } from '../services/animaisApi'
import { apiListServicos, apiListVeterinarios } from '../services/catalogoApi'
import { date, normalize } from '../utils/format'

export function Appointments({ notify, tutorScopeId }: { notify: NoticeFn; openVisit?: (id: string) => void; tutorScopeId?: string }) {
  const [params, setParams] = useSearchParams()
  const [items, setItems] = useState<any[]>([])
  const [meta, setMeta] = useState<any>(null)
  const [tutores, setTutores] = useState<any[]>([])
  const [animais, setAnimais] = useState<any[]>([])
  const [vets, setVets] = useState<any[]>([])
  const [servicos, setServicos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(params.get('novo') === '1')
  const [search, setSearch] = useState(''); const [status, setStatus] = useState(''); const [day, setDay] = useState('')
  const [page, setPage] = useState(1)
  const [action, setAction] = useState<{ id: number; status: 'confirmado' | 'recusado' | 'cancelado' } | null>(null)

  async function load(p = page) {
    try {
      setLoading(true)
      const [ags, ts, ans, vs, ss] = await Promise.all([
        apiListAgendamentos({ q: search, status, data: day, page: p, per_page: 10 }),
        tutorScopeId ? Promise.resolve({ items: [] }) : apiListTutores(),
        apiListAnimais(),
        apiListVeterinarios(),
        apiListServicos()
      ])
      const agData: any = ags
      setItems(agData.items || [])
      setMeta(agData.meta || { total: agData.total || 0, page: p, per_page: 10, pages: 1 })
      const tData: any = ts; setTutores(tData.items || tData || [])
      const aData: any = ans; setAnimais(aData.items || aData || [])
      setVets((vs as any[]) || [])
      setServicos((ss as any[]) || [])
    } catch (e) { notify(errorMessage(e), true) }
    finally { setLoading(false) }
  }

  useEffect(() => { setPage(1) }, [search, status, day])
  useEffect(() => { void load(page) }, [page, search, status, day])

  const close = () => { setCreating(false); if (params.has('novo')) setParams({}) }
  const myAnimals = animais
  const fields: Field[] = [
    { key: 'tutor_id', label: 'Tutor', type: 'select', required: true, options: (tutorScopeId ? [] : tutores).map((t: any) => ({ value: String(t.id), label: t.nome })) },
    { key: 'animal_id', label: 'Animal', type: 'select', required: true, dependsOn: 'tutor_id', options: myAnimals.map((a: any) => ({ value: String(a.id), label: a.nome, group: String(a.tutor_id) })) },
    { key: 'veterinario_id', label: 'Veterinário', type: 'select', required: true, options: vets.map((v: any) => ({ value: String(v.id), label: v.nome })) },
    { key: 'servico_id', label: 'Serviço', type: 'select', required: true, options: servicos.map((s: any) => ({ value: String(s.id), label: `${s.nome} - ${s.duracao_minutos || 30} min` })) },
    { key: 'inicio_em', label: 'Data e horário', type: 'datetime-local', required: true, full: true },
    { key: 'motivo', label: 'Motivo da consulta', type: 'textarea', required: true, full: true },
    { key: 'observacoes', label: 'Observações', type: 'textarea', full: true }
  ]

  // fallback local filter only for safety (server already filters)
  const rows = items.filter(a => (!search || normalize([a.animal_nome, a.tutor_nome, a.motivo].join(' ')).includes(normalize(search))))
  const canManage = !tutorScopeId

  return <>
    <div className="page-heading"><div><div className="eyebrow">ROTINA CLÍNICA</div><h1>{tutorScopeId ? 'Meus agendamentos' : 'Agendamentos'}</h1><p>{tutorScopeId ? 'Solicite agendamentos e acompanhe o status das consultas do seu animal.' : 'Gerencie solicitações e acompanhe o status das consultas (API).'}</p></div><button className="btn primary" onClick={() => setCreating(true)}><Plus size={18} /> {tutorScopeId ? 'Solicitar agendamento' : 'Novo agendamento'}</button></div>
    <section className="panel">
      <div className="table-toolbar">
        <SearchBox value={search} onChange={setSearch} placeholder="Buscar animal, tutor ou motivo..." />
        <select value={status} onChange={e => setStatus(e.target.value)}><option value="">Todos os status</option>{['pendente', 'confirmado', 'recusado', 'cancelado', 'concluido'].map(s => <option key={s} value={s}>{s}</option>)}</select>
        <input type="date" value={day} onChange={e => setDay(e.target.value)} aria-label="Filtrar por dia" />
        <span className="count">{loading ? 'Carregando...' : `${meta?.total ?? rows.length} registro(s)`}</span>
      </div>
      {!loading && rows.length ? <div className="table-scroll"><table><thead><tr><th>Data/Hora</th><th>Animal</th><th>Tutor</th><th>Veterinário</th><th>Serviço</th><th>Status</th><th>Ações</th></tr></thead><tbody>{rows.map(a => <tr key={a.id}><td className="strong">{date(a.inicio_em, 'dd/MM/yyyy HH:mm')}</td><td>{a.animal_nome}</td><td>{a.tutor_nome}</td><td>{a.veterinario_nome}</td><td>{a.servico_nome}</td><td><Badge value={a.status} /></td><td><div className="row-actions">{canManage && a.status === 'pendente' && <><button className="icon-btn" title="Confirmar" onClick={() => setAction({ id: a.id, status: 'confirmado' })}><Check size={17} /></button><button className="icon-btn" title="Marcar outro horário" onClick={() => setAction({ id: a.id, status: 'recusado' })} style={{ color: '#d97706', borderColor: '#fcd34d', background: '#fffbeb' }}><RefreshCw size={17} /></button></>}{(a.status === 'pendente' || a.status === 'confirmado') && <button className="icon-btn danger" title="Cancelar" onClick={() => setAction({ id: a.id, status: 'cancelado' })}><X size={17} /></button>}</div></td></tr>)}</tbody></table></div> : (!loading ? <Empty title="Nenhum agendamento" text="Ajuste os filtros ou crie um novo agendamento." /> : <div className="empty"><p>Carregando agendamentos...</p></div>)}
      {meta && meta.pages > 1 && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
        <span className="cell-sub">Página {meta.page} de {meta.pages}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn secondary" disabled={page <= 1 || loading} onClick={() => setPage(p => Math.max(1, p - 1))}>Anterior</button>
          <button className="btn secondary" disabled={page >= meta.pages || loading} onClick={() => setPage(p => p + 1)}>Próxima</button>
        </div>
      </div>}
    </section>

    {creating && <Editor title={tutorScopeId ? 'Solicitar agendamento' : 'Novo agendamento'} fields={tutorScopeId ? fields.filter(f => f.key !== 'tutor_id') : fields} initial={tutorScopeId ? { animal_id: '', veterinario_id: '', servico_id: '', inicio_em: '', motivo: '', observacoes: '' } : { tutor_id: '', animal_id: '', veterinario_id: '', servico_id: '', inicio_em: '', motivo: '', observacoes: '' }} onSave={async (v: any) => {
      try {
        const payload: any = { ...v }
        if (tutorScopeId) { const an = animais.find((x: any) => String(x.id) === String(v.animal_id)); payload.tutor_id = an?.tutor_id }
        payload.tutor_id = Number(payload.tutor_id); payload.animal_id = Number(payload.animal_id); payload.veterinario_id = Number(payload.veterinario_id); payload.servico_id = Number(payload.servico_id)
        payload.inicio_em = String(payload.inicio_em).replace('T', ' ') + ':00'
        await apiCreateAgendamento(payload); notify('Agendamento criado com sucesso.'); close(); await load(page)
      } catch (e) { notify(errorMessage(e), true) }
    }} onClose={close} />}

    {action && <Modal title="Atualizar agendamento" description={action.status === 'recusado' ? 'Deseja marcar este agendamento para outro horário? (o status será registrado como recusado)' : `Deseja marcar este agendamento como ${action.status}?`} onClose={() => setAction(null)}>
      <div className="modal-actions"><button className="btn secondary" onClick={() => setAction(null)}>Voltar</button><button className="btn primary" onClick={async () => { try { await apiUpdateAgendamentoStatus(action.id, action.status); notify('Agendamento atualizado.'); setAction(null); await load(page) } catch (e) { notify(errorMessage(e), true) } }}>Confirmar</button></div>
    </Modal>}
  </>
}
