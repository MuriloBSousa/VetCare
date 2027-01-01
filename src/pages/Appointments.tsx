import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Plus, Check, X, RefreshCw, CalendarClock, Trash2, Clock } from 'lucide-react'
import { Editor, type Field } from '../components/Editor'
import { Badge, Empty, Modal, SearchBox, errorMessage, type NoticeFn } from '../components/ui'
import { apiListAgendamentos, apiCreateAgendamento, apiUpdateAgendamentoStatus, apiRemarcarAgendamento, apiListDisponibilidades, apiCreateDisponibilidade, apiDeleteDisponibilidade } from '../services/agendamentosApi'
import { apiListTutores } from '../services/tutoresApi'
import { apiListAnimais } from '../services/animaisApi'
import { apiListServicos, apiListVeterinarios } from '../services/catalogoApi'
import { date, normalize } from '../utils/format'

export function Appointments({ notify, tutorScopeId }: { notify: NoticeFn; openVisit?: (id: string) => void; tutorScopeId?: string }) {
  const authUser = useAuth() as any
  const effectiveTutorScopeId = tutorScopeId || (authUser?.perfil === 'tutor' ? String(authUser.id || 'self') : undefined)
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
  const [action, setAction] = useState<{ id: number; status: 'confirmado' | 'a_remarcar' | 'cancelado' } | null>(null)
  const [reschedule, setReschedule] = useState<any | null>(null)
  const [rescheduleAt, setRescheduleAt] = useState('')
  const [disps, setDisps] = useState<any[]>([])
  const [dispLoading, setDispLoading] = useState(false)
  const [dispForm, setDispForm] = useState({ veterinario_id:'', data:'', hora_inicio:'09:00', hora_fim:'17:00' })
  const [dispVetFilter, setDispVetFilter] = useState('')

  async function load(p = page) {
    try {
      setLoading(true)
      const [ags, ts, ans, vs, ss] = await Promise.all([
        apiListAgendamentos({ q: search, status, data: day, page: p, per_page: 10 }),
        effectiveTutorScopeId ? Promise.resolve({ items: [] }) : apiListTutores(),
        apiListAnimais(),
        apiListVeterinarios(),
        apiListServicos()
      ])
      const agData: any = ags
      setItems(agData.items || [])
      setMeta(agData.meta || { total: agData.total || 0, page: p, per_page: 10, pages: 1 })
      const tData: any = ts; setTutores(tData.items || tData || [])
      const aData: any = ans; setAnimais(aData.items || aData || [])
      const vetList = (vs as any[]) || []
      setVets(vetList)
      setServicos((ss as any[]) || [])
      if (!dispForm.veterinario_id && vetList.length) setDispForm(f => ({ ...f, veterinario_id: String(vetList[0].id) }))
      if (!dispVetFilter && vetList.length) setDispVetFilter(String(vetList[0].id))
    } catch (e) { notify(errorMessage(e), true) }
    finally { setLoading(false) }
  }

  async function loadDisps(vetId?: string) {
    const vid = vetId ?? dispVetFilter
    if (!vid) { setDisps([]); return }
    try {
      setDispLoading(true)
      const d:any = await apiListDisponibilidades({ veterinario_id: vid })
      setDisps(d.items || [])
    } catch (e) { notify(errorMessage(e), true) }
    finally { setDispLoading(false) }
  }

  useEffect(() => { setPage(1) }, [search, status, day])
  useEffect(() => { void load(page) }, [page, search, status, day])
  useEffect(() => { void loadDisps(dispVetFilter) }, [dispVetFilter])

  const close = () => { setCreating(false); if (params.has('novo')) setParams({}) }
  const myAnimals = animais
  const fields: Field[] = [
    { key: 'tutor_id', label: 'Tutor', type: 'select', required: true, options: tutores.map((t: any) => ({ value: String(t.id), label: t.nome })) },
    { key: 'animal_id', label: 'Animal', type: 'select', required: true, dependsOn: effectiveTutorScopeId ? undefined : 'tutor_id', options: myAnimals.map((a: any) => ({ value: String(a.id), label: a.nome, group: String(a.tutor_id) })) },
    { key: 'veterinario_id', label: 'Veterinário', type: 'select', required: true, options: vets.map((v: any) => ({ value: String(v.id), label: v.nome })) },
    { key: 'servico_id', label: 'Serviço', type: 'select', required: true, options: servicos.map((s: any) => ({ value: String(s.id), label: `${s.nome} - ${s.duracao_minutos || 30} min` })) },
    { key: 'inicio_em', label: 'Data e horário', type: 'datetime-local', required: true, full: true },
    { key: 'motivo', label: 'Motivo da consulta', type: 'textarea', required: true, full: true },
    { key: 'observacoes', label: 'Observações', type: 'textarea', full: true }
  ]

  const rows = items.filter(a => (!search || normalize([a.animal_nome, a.tutor_nome, a.motivo].join(' ')).includes(normalize(search))))
  const canManage = !effectiveTutorScopeId

  const openReschedule = async (ag: any) => {
    setReschedule(ag)
    const d = new Date(ag.inicio_em)
    const pad = (n:number)=>String(n).padStart(2,'0')
    const local = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
    setRescheduleAt(local)
    try { const r:any = await apiListDisponibilidades({ veterinario_id: ag.veterinario_id }); setDisps(r.items || []) } catch { /* ignora */ }
  }

  const submitDisponibilidade = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await apiCreateDisponibilidade(dispForm)
      notify('Disponibilidade cadastrada.')
      setDispForm(f => ({ ...f, data:'', hora_inicio:'09:00', hora_fim:'17:00' }))
      await loadDisps(dispForm.veterinario_id)
    } catch (err) { notify(errorMessage(err), true) }
  }

  const vetDispsForReschedule = useMemo(() => disps.filter((d:any)=>String(d.veterinario_id)===String(reschedule?.veterinario_id)), [disps, reschedule])

  return <>
    <div className="page-heading">
      <div>
        <div className="eyebrow">ROTINA CLÍNICA</div>
        <h1>{effectiveTutorScopeId ? 'Meus agendamentos' : 'Agendamentos'}</h1>
        <p>{effectiveTutorScopeId ? 'Solicite agendamentos e acompanhe o status das consultas do seu animal.' : 'Gerencie solicitações, confirme ou peça remarcação ao tutor.'}</p>
      </div>
      <button className="btn primary" onClick={() => setCreating(true)}><Plus size={18} /> {effectiveTutorScopeId ? 'Solicitar agendamento' : 'Novo agendamento'}</button>
    </div>

    <section className="panel" style={{marginBottom:16}}>
      <div className="panel-head" style={{marginBottom:12}}>
        <div>
          <h2 style={{fontSize:18, margin:0}}><Clock size={18} style={{verticalAlign:'-3px'}}/> Disponibilidade dos veterinários</h2>
          <p style={{margin:'4px 0 0', color:'var(--muted, #64748b)', fontSize:13}}>
            {canManage ? 'Defina os dias e horários em que cada veterinário pode atender. O tutor só agenda dentro dessas janelas.' : 'Consulte os horários disponíveis antes de solicitar o agendamento.'}
          </p>
        </div>
      </div>

      {canManage && <form onSubmit={submitDisponibilidade} className="form-grid" style={{marginBottom:14}}>
        <label className="field"><span>Veterinário</span>
          <select value={dispForm.veterinario_id} onChange={e=>{setDispForm(f=>({...f,veterinario_id:e.target.value})); setDispVetFilter(e.target.value)}}>
            <option value="">Selecione</option>
            {vets.map((v:any)=><option key={v.id} value={String(v.id)}>{v.nome}</option>)}
          </select>
        </label>
        <label className="field"><span>Data</span><input type="date" value={dispForm.data} onChange={e=>setDispForm(f=>({...f,data:e.target.value}))} required /></label>
        <label className="field"><span>Hora início</span><input type="time" value={dispForm.hora_inicio} onChange={e=>setDispForm(f=>({...f,hora_inicio:e.target.value}))} required /></label>
        <label className="field"><span>Hora fim</span><input type="time" value={dispForm.hora_fim} onChange={e=>setDispForm(f=>({...f,hora_fim:e.target.value}))} required /></label>
        <div className="field" style={{alignSelf:'end'}}><span>&nbsp;</span><button className="btn primary" type="submit"><Plus size={16}/> Adicionar</button></div>
      </form>}

      <div className="table-toolbar" style={{marginBottom:8}}>
        <label style={{display:'flex',alignItems:'center',gap:8,fontSize:13,color:'var(--muted,#64748b)'}}>
          Veterinário:
          <select value={dispVetFilter} onChange={e=>setDispVetFilter(e.target.value)}>
            <option value="">Selecione</option>
            {vets.map((v:any)=><option key={v.id} value={String(v.id)}>{v.nome}</option>)}
          </select>
        </label>
        <span className="count">{dispLoading ? 'Carregando...' : `${disps.length} horário(s)`}</span>
      </div>

      {!dispLoading && disps.length > 0 ? <div className="table-scroll"><table><thead><tr><th>Data</th><th>Início</th><th>Fim</th><th>Veterinário</th>{canManage && <th>Ações</th>}</tr></thead><tbody>
        {disps.map((d:any)=><tr key={d.id}>
          <td className="strong">{String(d.data).split('-').reverse().join('/')}</td>
          <td>{String(d.hora_inicio).slice(0,5)}</td>
          <td>{String(d.hora_fim).slice(0,5)}</td>
          <td>{d.veterinario_nome}</td>
          {canManage && <td><button className="icon-btn danger" title="Remover" onClick={async()=>{ try{ await apiDeleteDisponibilidade(d.id); notify('Disponibilidade removida.'); await loadDisps(dispVetFilter) } catch(err){ notify(errorMessage(err), true) } }}><Trash2 size={16}/></button></td>}
        </tr>)}
      </tbody></table></div> : (!dispLoading && <p style={{color:'var(--muted,#64748b)', margin:0}}>Nenhuma disponibilidade cadastrada para este veterinário.</p>)}
    </section>

    <section className="panel">
      <div className="table-toolbar">
        <SearchBox value={search} onChange={setSearch} placeholder="Buscar animal, tutor ou motivo..." />
        <select value={status} onChange={e => setStatus(e.target.value)}><option value="">Todos os status</option>{['pendente', 'confirmado', 'a_remarcar', 'recusado', 'cancelado', 'concluido'].map(s => <option key={s} value={s}>{s === 'a_remarcar' ? 'A remarcar' : s.charAt(0).toUpperCase()+s.slice(1)}</option>)}</select>
        <input type="date" value={day} onChange={e => setDay(e.target.value)} aria-label="Filtrar por dia" />
        <span className="count">{loading ? 'Carregando...' : `${meta?.total ?? rows.length} registro(s)`}</span>
      </div>
      {!loading && rows.length ? <div className="table-scroll"><table><thead><tr><th>Data/Hora</th><th>Animal</th><th>Tutor</th><th>Veterinário</th><th>Serviço</th><th>Status</th><th>Ações</th></tr></thead><tbody>{rows.map(a => <tr key={a.id}>
        <td className="strong">{date(a.inicio_em, 'dd/MM/yyyy HH:mm')}</td>
        <td>{a.animal_nome}</td>
        <td>{a.tutor_nome}</td>
        <td>{a.veterinario_nome}</td>
        <td>{a.servico_nome}</td>
        <td><Badge value={a.status} /></td>
        <td><div className="row-actions">
          {canManage && a.status === 'pendente' && <>
            <button className="icon-btn" title="Confirmar" onClick={() => setAction({ id: a.id, status: 'confirmado' })}><Check size={17} /></button>
            <button className="icon-btn" title="Pedir para remarcar" onClick={() => setAction({ id: a.id, status: 'a_remarcar' })} style={{ color: '#d97706', borderColor: '#fcd34d', background: '#fffbeb' }}><RefreshCw size={17} /></button>
          </>}
          {!canManage && a.status === 'a_remarcar' && <button className="btn secondary" style={{padding:'6px 10px', fontSize:12}} onClick={() => void openReschedule(a)}><CalendarClock size={15}/> Escolher novo horário</button>}
          {(a.status === 'pendente' || a.status === 'confirmado' || (!canManage && a.status === 'a_remarcar')) && <button className="icon-btn danger" title="Cancelar" onClick={() => setAction({ id: a.id, status: 'cancelado' })}><X size={17} /></button>}
        </div></td>
      </tr>)}</tbody></table></div> : (!loading ? <Empty title="Nenhum agendamento" text="Ajuste os filtros ou crie um novo agendamento." /> : <div className="empty"><p>Carregando agendamentos...</p></div>)}
      {meta && meta.pages > 1 && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
        <span className="cell-sub">Página {meta.page} de {meta.pages}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn secondary" disabled={page <= 1 || loading} onClick={() => setPage(p => Math.max(1, p - 1))}>Anterior</button>
          <button className="btn secondary" disabled={page >= meta.pages || loading} onClick={() => setPage(p => p + 1)}>Próxima</button>
        </div>
      </div>}
    </section>

    {creating && <Editor title={effectiveTutorScopeId ? 'Solicitar agendamento' : 'Novo agendamento'} fields={effectiveTutorScopeId ? fields.filter(f => f.key !== 'tutor_id') : fields} initial={effectiveTutorScopeId ? { animal_id: '', veterinario_id: '', servico_id: '', inicio_em: '', motivo: '', observacoes: '' } : { tutor_id: '', animal_id: '', veterinario_id: '', servico_id: '', inicio_em: '', motivo: '', observacoes: '' }} onSave={async (v: any) => {
      try {
        const payload: any = { ...v }
        if (effectiveTutorScopeId) { const an = animais.find((x: any) => String(x.id) === String(v.animal_id)); payload.tutor_id = an?.tutor_id }
        payload.tutor_id = Number(payload.tutor_id); payload.animal_id = Number(payload.animal_id); payload.veterinario_id = Number(payload.veterinario_id); payload.servico_id = Number(payload.servico_id)
        payload.inicio_em = String(payload.inicio_em).replace('T', ' ') + ':00'
        await apiCreateAgendamento(payload); notify('Agendamento criado com sucesso.'); close(); await load(page)
      } catch (e) { notify(errorMessage(e), true) }
    }} onClose={close} />}

    {action && <Modal title="Atualizar agendamento" description={action.status === 'a_remarcar' ? 'Deseja pedir para o tutor remarcar este agendamento? O status ficará como "A remarcar" até o tutor escolher um novo horário.' : action.status === 'confirmado' ? 'Deseja confirmar este agendamento?' : 'Deseja cancelar este agendamento?'} onClose={() => setAction(null)}>
      <div className="modal-actions"><button className="btn secondary" onClick={() => setAction(null)}>Voltar</button><button className="btn primary" onClick={async () => { try { await apiUpdateAgendamentoStatus(action.id, action.status); notify('Agendamento atualizado.'); setAction(null); await load(page) } catch (e) { notify(errorMessage(e), true) } }}>Confirmar</button></div>
    </Modal>}

    {reschedule && <Modal title="Escolher novo horário" description={`Selecione um novo horário para ${reschedule.animal_nome} com ${reschedule.veterinario_nome}.`} onClose={() => setReschedule(null)}>
      <div style={{display:'grid', gap:12}}>
        <div>
          <strong style={{fontSize:14}}>Horários disponíveis do veterinário</strong>
          {vetDispsForReschedule.length ? <ul style={{margin:'8px 0 0', paddingLeft:18, color:'#334155'}}>
            {vetDispsForReschedule.map((d:any)=><li key={d.id}>{String(d.data).split('-').reverse().join('/')} — {String(d.hora_inicio).slice(0,5)} às {String(d.hora_fim).slice(0,5)}</li>)}
          </ul> : <p style={{margin:'8px 0 0', color:'#64748b'}}>Nenhuma disponibilidade cadastrada. Entre em contato com a clínica.</p>}
        </div>
        <label className="field"><span>Novo dia e horário</span><input type="datetime-local" value={rescheduleAt} onChange={e=>setRescheduleAt(e.target.value)} /></label>
        <div className="modal-actions">
          <button className="btn secondary" onClick={()=>setReschedule(null)}>Voltar</button>
          <button className="btn primary" onClick={async()=>{
            try {
              if(!rescheduleAt) return notify('Informe o novo horário.', true)
              const iso = rescheduleAt.replace('T',' ') + ':00'
              await apiRemarcarAgendamento(reschedule.id, iso)
              notify('Agendamento remarcado. Aguardando confirmação do veterinário.')
              setReschedule(null); await load(page)
            } catch(e){ notify(errorMessage(e), true) }
          }}>Salvar novo horário</button>
        </div>
      </div>
    </Modal>}
  </>
}
