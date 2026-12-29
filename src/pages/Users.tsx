import { useEffect, useState } from 'react'
import { Plus, Pencil, Shield, UserX, UserCheck } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { Modal, Empty, SearchBox, errorMessage, type NoticeFn } from '../components/ui'
import { apiListUsers, apiCreateUser, apiUpdateUser, apiSetUserStatus } from '../services/usersApi'
import { date, normalize } from '../utils/format'

type Perfil = 'admin' | 'veterinario' | 'tutor'
type UsuarioApi = {
  id: number | string
  nome: string
  email: string
  telefone?: string
  cpf?: string
  ativo: boolean
  created_at?: string
  papeis?: { id: number; nome: string; slug: Perfil }[]
}

const perfilLabel: Record<Perfil, string> = { admin: 'Administrador', veterinario: 'Veterinário', tutor: 'Tutor' }
function toPerfil(u: UsuarioApi): Perfil { return (u.papeis?.[0]?.slug ?? 'tutor') as Perfil }

export function Users({ notify }: { notify: NoticeFn }) {
  const me = useAuth()
  const [items, setItems] = useState<UsuarioApi[]>([])
  const [meta, setMeta] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [perfil, setPerfil] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<UsuarioApi | null | undefined>(undefined)
  const [detail, setDetail] = useState<UsuarioApi | null>(null)
  const [confirm, setConfirm] = useState<UsuarioApi | null>(null)

  const isAdmin = me?.perfil === 'admin'

  async function load(p = page) {
    try {
      setLoading(true)
      const res = await apiListUsers({ q: search, perfil, ativo: status === '' ? '' : (status === 'ativo' ? 1 : 0), page: p, per_page: 10 })
      setItems(res.items || [])
      setMeta(res.meta || { total: res.total || 0, page: p, per_page: 10, pages: 1 })
    } catch (e) { notify(errorMessage(e), true) }
    finally { setLoading(false) }
  }

  useEffect(() => { setPage(1) }, [search, perfil, status])
  useEffect(() => { void load(page) }, [page, search, perfil, status])

  const openNew = () => { if (!isAdmin) return notify('Apenas o administrador pode cadastrar usuários.', true); setEditing(null) }
  const openEdit = (u: UsuarioApi) => { if (!isAdmin) return notify('Apenas o administrador pode editar perfis.', true); setEditing(u) }
  const toggleActive = (u: UsuarioApi) => { if (!isAdmin) return notify('Apenas o administrador pode inativar ou ativar perfis.', true); setConfirm(u) }

  const doToggle = async (u: UsuarioApi) => {
    try {
      await apiSetUserStatus(u.id, !u.ativo)
      notify(u.ativo ? 'Perfil inativado.' : 'Perfil ativado.')
      await load(page)
    } catch (e) { notify(errorMessage(e), true) }
    setConfirm(null)
  }

  const save = async (values: any, id?: string | number) => {
    if (id) await apiUpdateUser(id, values)
    else await apiCreateUser(values)
    await load(page)
  }

  return <>
    <div className="page-heading">
      <div><div className="eyebrow">ADMINISTRAÇÃO</div><h1>Usuários</h1><p>Cadastre e gerencie os perfis de acesso ao sistema.</p></div>
      {isAdmin && <button className="btn primary" onClick={openNew}><Plus size={18} /> Novo usuário</button>}
    </div>

    <div className="tabs">
      <button className="active"><Shield size={16} /> Usuários</button>
    </div>

    <section className="panel">
      <div className="table-toolbar">
        <SearchBox value={search} onChange={setSearch} placeholder="Buscar por nome, e-mail ou CPF..." />
        <select value={perfil} onChange={e => setPerfil(e.target.value)} aria-label="Filtrar por perfil">
          <option value="">Todos os perfis</option>
          <option value="admin">Administrador</option>
          <option value="veterinario">Veterinário</option>
          <option value="tutor">Tutor</option>
        </select>
        <select value={status} onChange={e => setStatus(e.target.value)} aria-label="Filtrar por status">
          <option value="">Todos os status</option>
          <option value="ativo">Ativo</option>
          <option value="inativo">Inativo</option>
        </select>
        <span className="count">{loading ? 'Carregando...' : `${meta?.total ?? items.length} registro(s)`}</span>
      </div>

      {!loading && items.length ? <div className="table-scroll"><table>
        <thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Telefone</th><th>Status</th><th>Ações</th></tr></thead>
        <tbody>{items.map(u => { const p = toPerfil(u); return <tr key={String(u.id)}>
          <td className="strong">{u.nome}<small className="cell-sub">{perfilLabel[p]}</small></td>
          <td>{u.email}</td>
          <td><span className={'badge badge-' + (p === 'admin' ? 'confirmado' : p === 'veterinario' ? 'pendente' : 'concluido')}><i />{perfilLabel[p]}</span></td>
          <td>{u.telefone || '-'}</td>
          <td><span className={`status-pill ${u.ativo ? 'active' : 'inactive'}`}>{u.ativo ? 'Ativo' : 'Inativo'}</span></td>
          <td><div className="row-actions">
            <button className="icon-btn" title="Ver detalhes" onClick={() => setDetail(u)}><Shield size={16} /></button>
            {isAdmin && <button className="icon-btn" title="Editar" onClick={() => openEdit(u)}><Pencil size={16} /></button>}
            {isAdmin && <button className="icon-btn" title={u.ativo ? 'Inativar' : 'Ativar'} onClick={() => toggleActive(u)}>{u.ativo ? <UserX size={16} /> : <UserCheck size={16} />}</button>}
          </div></td>
        </tr> })}</tbody>
      </table></div> : (!loading ? <Empty title="Nenhum usuário encontrado" text="Ajuste os filtros ou cadastre um novo usuário." /> : <div className="empty"><p>Carregando usuários...</p></div>)}

      {meta && meta.pages > 1 && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
        <span className="cell-sub">Página {meta.page} de {meta.pages}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn secondary" disabled={page <= 1 || loading} onClick={() => setPage(p => Math.max(1, p - 1))}>Anterior</button>
          <button className="btn secondary" disabled={page >= meta.pages || loading} onClick={() => setPage(p => p + 1)}>Próxima</button>
        </div>
      </div>}
    </section>

    {detail && <Modal title="Detalhes do usuário" onClose={() => setDetail(null)} wide>
      <div className="details-grid">
        <div><span>Nome</span><strong>{detail.nome}</strong></div>
        <div><span>E-mail</span><strong>{detail.email}</strong></div>
        <div><span>Perfil</span><strong>{perfilLabel[toPerfil(detail)]}</strong></div>
        <div><span>Telefone</span><strong>{detail.telefone || '-'}</strong></div>
        <div><span>CPF</span><strong>{detail.cpf || '-'}</strong></div>
        <div><span>Status</span><strong>{detail.ativo ? 'Ativo' : 'Inativo'}</strong></div>
        <div><span>Criado em</span><strong>{date((detail.created_at as any) || '', 'dd/MM/yyyy HH:mm')}</strong></div>
      </div>
      <div className="modal-actions"><button className="btn secondary" onClick={() => setDetail(null)}>Fechar</button>{isAdmin && <button className="btn primary" onClick={() => { setEditing(detail); setDetail(null) }}><Pencil size={16} /> Editar</button>}</div>
    </Modal>}

    {editing !== undefined && <UserForm initial={editing} onClose={() => setEditing(undefined)} onSaved={async (values) => { await save(values, editing?.id); setEditing(undefined); notify(editing ? 'Usuário atualizado.' : 'Usuário cadastrado.') }} notify={notify} />}

    {confirm && <Modal title={confirm.ativo ? 'Inativar usuário' : 'Ativar usuário'} onClose={() => setConfirm(null)}>
      <p style={{ margin: 0, color: '#475569', lineHeight: 1.6 }}>
        Tem certeza que deseja {confirm.ativo ? 'inativar' : 'ativar'} <strong>{confirm.nome}</strong>?
      </p>
      <div className="modal-actions">
        <button className="btn secondary" onClick={() => setConfirm(null)}>Cancelar</button>
        <button className="btn primary" onClick={() => void doToggle(confirm)}>{confirm.ativo ? 'Inativar' : 'Ativar'}</button>
      </div>
    </Modal>}
  </>
}

function UserForm({ initial, onClose, onSaved, notify }: { initial: UsuarioApi | null; onClose: () => void; onSaved: (v: any) => Promise<void>; notify: NoticeFn }) {
  const [form, setForm] = useState({
    nome: initial?.nome || '',
    email: initial?.email || '',
    senha: '',
    perfil: (initial ? toPerfil(initial) : 'tutor') as Perfil,
    telefone: initial?.telefone || '',
    cpf: initial?.cpf || '',
    ativo: initial?.ativo ?? true,
  })
  const [saving, setSaving] = useState(false)
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.nome.trim()) return notify('Nome é obrigatório.', true)
    if (!form.email.trim()) return notify('E-mail é obrigatório.', true)
    if (!initial && form.senha.length < 6) return notify('A senha deve ter no mínimo 6 caracteres.', true)
    try {
      setSaving(true)
      const payload: any = { ...form }
      if (initial && !payload.senha) delete payload.senha
      await onSaved(payload)
    } catch (e) { notify(errorMessage(e), true) } finally { setSaving(false) }
  }

  return <Modal title={initial ? 'Editar usuário' : 'Novo usuário'} onClose={onClose} wide>
    <form onSubmit={submit} className="form-grid">
      <label className="field"><span>Nome *</span><input value={form.nome} onChange={e => set('nome', e.target.value)} /></label>
      <label className="field"><span>E-mail *</span><input type="email" value={form.email} onChange={e => set('email', e.target.value)} /></label>
      <label className="field"><span>{initial ? 'Senha (deixe em branco para manter)' : 'Senha *'}</span><input type="password" value={form.senha} onChange={e => set('senha', e.target.value)} /></label>
      <label className="field"><span>Perfil *</span>
        <select value={form.perfil} onChange={e => set('perfil', e.target.value)}>
          <option value="admin">Administrador</option>
          <option value="veterinario">Veterinário</option>
          <option value="tutor">Tutor</option>
        </select>
      </label>
      <label className="field"><span>Telefone</span><input value={form.telefone} onChange={e => set('telefone', e.target.value)} /></label>
      <label className="field"><span>CPF</span><input value={form.cpf} onChange={e => set('cpf', e.target.value)} /></label>
      <label className="field" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><input type="checkbox" checked={form.ativo} onChange={e => set('ativo', e.target.checked)} /> <span>Usuário ativo</span></label>
      <div className="modal-actions" style={{ gridColumn: '1 / -1' }}>
        <button type="button" className="btn secondary" onClick={onClose}>Cancelar</button>
        <button className="btn primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
      </div>
    </form>
  </Modal>
}
