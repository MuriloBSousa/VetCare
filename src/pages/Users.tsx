import { useEffect, useState } from 'react'
import { Plus, Pencil, Shield, UserX, UserCheck, Eye } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { Modal, Badge, Empty, SearchBox, errorMessage, type NoticeFn } from '../components/ui'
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
  papeis?: { id:number; nome:string; slug:Perfil }[]
}

const perfilLabel: Record<Perfil,string> = { admin:'Administrador', veterinario:'Veterinário', tutor:'Tutor' }

function toPerfil(u: UsuarioApi): Perfil { return (u.papeis?.[0]?.slug ?? 'tutor') as Perfil }

export function Users({notify}:{notify:NoticeFn}) {
  const me = useAuth()
  const [items, setItems] = useState<UsuarioApi[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'usuarios'|'auditoria'>('usuarios')
  const [search, setSearch] = useState('')
  const [perfil, setPerfil] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState<UsuarioApi | null | undefined>(undefined)
  const [detail, setDetail] = useState<UsuarioApi | null>(null)
  const [confirm, setConfirm] = useState<UsuarioApi | null>(null)

  const isAdmin = me?.perfil === 'admin'

  async function load() {
    try { setLoading(true); setItems(await apiListUsers()) }
    catch(e) { notify(errorMessage(e), true) }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])

  const users = items.filter(u => {
    const p = toPerfil(u)
    const txt = normalize([u.nome,u.email,u.cpf,u.telefone,p].join(' '))
    return (!search || txt.includes(normalize(search))) && (!perfil || p===perfil) && (!status || (status==='ativo'?u.ativo:!u.ativo))
  })

  const openNew = () => { if(!isAdmin) return notify('Apenas o administrador pode cadastrar usuários.', true); setEditing(null) }
  const openEdit = (u: UsuarioApi) => { if(!isAdmin) return notify('Apenas o administrador pode editar perfis.', true); setEditing(u) }
  const toggleActive = (u: UsuarioApi) => { if(!isAdmin) return notify('Apenas o administrador pode inativar ou ativar perfis.', true); setConfirm(u) }

  const doToggle = async (u: UsuarioApi) => {
    try {
      await apiSetUserStatus(u.id, !u.ativo)
      notify(u.ativo ? 'Perfil inativado.' : 'Perfil ativado.')
      await load()
    } catch(e) { notify(errorMessage(e), true) }
    setConfirm(null)
  }

  const save = async (values: any, id?: string | number) => {
    if (id) await apiUpdateUser(id, values)
    else await apiCreateUser(values)
    await load()
  }

  return <>
    <div className="page-heading">
      <div><div className="eyebrow">ADMINISTRAÇÃO</div><h1>Usuários</h1><p>Cadastre e gerencie os perfis de acesso ao sistema (API).</p></div>
      {isAdmin && <button className="btn primary" onClick={openNew}><Plus size={18}/> Novo usuário</button>}
    </div>

    <div className="tabs">
      <button className={tab==='usuarios'?'active':''} onClick={()=>setTab('usuarios')}><Shield size={16}/> Usuários</button>
      {isAdmin && <button className={tab==='auditoria'?'active':''} onClick={()=>setTab('auditoria')}><Eye size={16}/> Auditoria</button>}
    </div>

    {tab==='usuarios' && <section className="panel">
      <div className="table-toolbar">
        <SearchBox value={search} onChange={setSearch} placeholder="Buscar por nome, e-mail ou CPF..." />
        <select value={perfil} onChange={e=>setPerfil(e.target.value)} aria-label="Filtrar por perfil">
          <option value="">Todos os perfis</option>
          <option value="admin">Administrador</option>
          <option value="veterinario">Veterinário</option>
          <option value="tutor">Tutor</option>
        </select>
        <select value={status} onChange={e=>setStatus(e.target.value)} aria-label="Filtrar por status">
          <option value="">Todos os status</option>
          <option value="ativo">Ativo</option>
          <option value="inativo">Inativo</option>
        </select>
        <span className="count">{loading ? 'Carregando...' : `${users.length} registros`}</span>
      </div>
      {!loading && users.length ? <div className="table-scroll"><table>
        <thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Telefone</th><th>Status</th><th>Ações</th></tr></thead>
        <tbody>{users.map(u => { const p = toPerfil(u); return <tr key={String(u.id)}>
          <td className="strong">{u.nome}<small className="cell-sub">{p==='veterinario' ? 'Veterinário' : p==='admin' ? 'Administrador' : 'Tutor'}</small></td>
          <td>{u.email}</td>
          <td><span className={'badge badge-' + (p==='admin'?'confirmado':p==='veterinario'?'pendente':'concluido')}><i/>{perfilLabel[p]}</span></td>
          <td>{u.telefone || '—'}</td>
          <td><Badge value={u.ativo ? 'ativo' : 'inativo'} /></td>
          <td><div className="row-actions">
            <button className="icon-btn" title="Visualizar" onClick={()=>setDetail(u)}><Eye size={17}/></button>
            {isAdmin && <button className="icon-btn" title="Editar" onClick={()=>openEdit(u)}><Pencil size={17}/></button>}
            {isAdmin && <button className="icon-btn" title={u.ativo?'Inativar':'Ativar'} onClick={()=>toggleActive(u)}>{u.ativo ? <UserX size={17}/> : <UserCheck size={17}/>}</button>}
          </div></td>
        </tr> })}</tbody>
      </table></div> : (!loading ? <Empty title="Nenhum usuário encontrado" text="Cadastre usuários para liberar o acesso ao sistema."/> : <div className="empty"><p>Carregando usuários...</p></div>)}
      {!isAdmin && <p className="inline-note" style={{marginTop:12}}>Somente o administrador pode cadastrar, editar ou inativar perfis.</p>}
    </section>}

    {tab==='auditoria' && isAdmin && <section className="panel">
      <div className="panel-heading"><div><h2>Auditoria</h2><p>A auditoria foi migrada para a API (módulo de relatórios/auditoria). Consulte o endpoint <code>/api/auditoria</code> na próxima etapa de integração da tela.</p></div></div>
      <div className="empty"><p>Integração da tela de auditoria com a API será feita na etapa de Relatórios/Auditoria.</p></div>
    </section>}

    {editing !== undefined && <UserEditor user={editing} onClose={()=>setEditing(undefined)} onSave={async (v)=>{ try { await save(v, editing?.id); notify(editing ? 'Usuário atualizado.' : 'Usuário cadastrado com sucesso.'); setEditing(undefined) } catch(e){ notify(errorMessage(e), true) } }} />}
    {detail && <UserDetail user={detail} onClose={()=>setDetail(null)} />}
    {confirm && <Modal title={confirm.ativo ? 'Inativar perfil' : 'Ativar perfil'} description={`${confirm.ativo ? 'Inativar' : 'Ativar'} o perfil de ${confirm.nome}?`} onClose={()=>setConfirm(null)}>
      <p style={{color:'var(--ink-600)',fontSize:14,lineHeight:1.6}}>{confirm.ativo ? 'O usuário não poderá mais acessar o sistema enquanto estiver inativo.' : 'O usuário voltará a ter acesso ao sistema.'}</p>
      <div className="modal-actions"><button className="btn secondary" onClick={()=>setConfirm(null)}>Cancelar</button><button className={"btn "+(confirm.ativo?'destructive':'primary')} onClick={()=>doToggle(confirm)}>{confirm.ativo?'Inativar':'Ativar'}</button></div>
    </Modal>}
  </>
}

function UserDetail({user, onClose}:{user:UsuarioApi; onClose:()=>void}) {
  const p = toPerfil(user)
  const rows: [string,string][] = [
    ['Nome', user.nome], ['E-mail', user.email], ['Perfil', perfilLabel[p]], ['Telefone', user.telefone||'—'], ['CPF', user.cpf||'—'], ['Status', user.ativo?'Ativo':'Inativo'],
    ['Cadastro', user.created_at ? date(user.created_at) : '—'],
  ]
  return <Modal title="Detalhes do usuário" description={user.nome} onClose={onClose}>
    <div className="detail-grid">{rows.map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
  </Modal>
}

function UserEditor({user, onClose, onSave}:{user:UsuarioApi|null; onClose:()=>void; onSave:(v:any)=>Promise<void>}) {
  const [form, setForm] = useState<any>(user ? {
    nome: user.nome, email: user.email, senha: '', telefone: user.telefone || '', cpf: user.cpf || '',
    perfil: toPerfil(user), ativo: !!user.ativo, crmv:'', especialidade:'', endereco:'', cidade:'', cargo:''
  } : { nome:'', email:'', senha:'', telefone:'', cpf:'', perfil:'tutor', ativo:true, crmv:'', especialidade:'', endereco:'', cidade:'', cargo:'' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (k: string, v: string|boolean) => setForm((f:any) => ({ ...f, [k]: v }))
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setSaving(true)
    try {
      const payload: any = { ...form, perfil: form.perfil }
      if (!payload.senha) delete payload.senha
      await onSave(payload)
    } catch(err) { setError(errorMessage(err)) }
    finally { setSaving(false) }
  }
  return <Modal title={(user?'Editar':'Cadastrar')+' usuário'} description="Defina o perfil de acesso e os dados do usuário." onClose={onClose} wide>
    <form onSubmit={submit}>
      <div className="form-grid">
        <label className="field"><span>Perfil <b>*</b></span>
          <select value={form.perfil} onChange={e=>set('perfil', e.target.value)}>
            <option value="tutor">Tutor</option>
            <option value="veterinario">Veterinário</option>
            <option value="admin">Administrador</option>
          </select>
        </label>
        <label className="field"><span>Status</span>
          <select value={form.ativo ? '1':'0'} onChange={e=>set('ativo', e.target.value==='1')}>
            <option value="1">Ativo</option>
            <option value="0">Inativo</option>
          </select>
        </label>
        <label className="field full"><span>Nome completo <b>*</b></span><input value={form.nome} onChange={e=>set('nome',e.target.value)} required /></label>
        <label className="field"><span>E-mail <b>*</b></span><input type="email" value={form.email} onChange={e=>set('email',e.target.value)} required /></label>
        <label className="field"><span>Senha {user ? '(deixe em branco para manter)' : <b>*</b>}</span><input type="password" value={form.senha} onChange={e=>set('senha',e.target.value)} placeholder={user?'Nova senha (opcional)':'Mínimo 6 caracteres'} /></label>
        <label className="field"><span>Telefone</span><input value={form.telefone} onChange={e=>set('telefone',e.target.value)} placeholder="(11) 90000-0000" /></label>
        <label className="field"><span>CPF</span><input value={form.cpf} onChange={e=>set('cpf',e.target.value)} placeholder="000.000.000-00" /></label>

        {form.perfil==='veterinario' && <>
          <label className="field"><span>CRMV <b>*</b></span><input value={form.crmv} onChange={e=>set('crmv',e.target.value)} placeholder="CRMV-SP 00000" /></label>
          <label className="field"><span>Especialidade</span><input value={form.especialidade} onChange={e=>set('especialidade',e.target.value)} placeholder="Ex.: Clínica geral" /></label>
        </>}

        {form.perfil==='tutor' && <>
          <label className="field"><span>Endereço</span><input value={form.endereco} onChange={e=>set('endereco',e.target.value)} /></label>
          <label className="field"><span>Cidade</span><input value={form.cidade} onChange={e=>set('cidade',e.target.value)} /></label>
        </>}

        {form.perfil==='admin' && <>
          <label className="field full"><span>Cargo</span><input value={form.cargo} onChange={e=>set('cargo',e.target.value)} placeholder="Ex.: Administrador geral" /></label>
        </>}
      </div>
      {error && <p className="inline-error">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="btn secondary" onClick={onClose}>Cancelar</button>
        <button className="btn primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
      </div>
    </form>
  </Modal>
}