import { useState } from 'react'
import { Plus, Pencil, Shield, UserX, UserCheck, Eye, Search } from 'lucide-react'
import { useDatabase } from '../hooks/useDatabase'
import { useAuth } from '../hooks/useAuth'
import { Modal, Badge, Empty, SearchBox, errorMessage, type NoticeFn } from '../components/ui'
import { commit } from '../services/storage'
import { base, type Usuario, type Perfil } from '../types'
import { logAudit, requireAdmin } from '../services/auth'
import { date, normalize } from '../utils/format'

const perfilLabel: Record<Perfil,string> = { admin:'Administrador', veterinario:'Veterinário', tutor:'Tutor' }

function emptyUser(perfil: Perfil): Omit<Usuario,'id'|'createdAt'> {
  return { nome:'', email:'', senha:'', telefone:'', cpf:'', perfil, ativo:true, crmv:'', especialidade:'', endereco:'', cidade:'', tutorId:'', cargo:'' }
}

export function Users({notify}:{notify:NoticeFn}) {
  const db = useDatabase()
  const me = useAuth()
  const [tab, setTab] = useState<'usuarios'|'auditoria'>('usuarios')
  const [search, setSearch] = useState('')
  const [perfil, setPerfil] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState<Usuario | null | undefined>(undefined)
  const [detail, setDetail] = useState<Usuario | null>(null)
  const [confirm, setConfirm] = useState<Usuario | null>(null)

  const isAdmin = me?.perfil === 'admin'
  const users = db.usuarios.filter(u => {
    const txt = normalize([u.nome,u.email,u.cpf,u.telefone,u.perfil,u.cargo,u.especialidade,u.crmv].join(' '))
    return (!search || txt.includes(normalize(search))) && (!perfil || u.perfil===perfil) && (!status || (status==='ativo'?u.ativo:!u.ativo))
  })

  const openNew = () => { if(!isAdmin) return notify('Apenas o administrador pode cadastrar usuários.', true); setEditing(null) }
  const openEdit = (u: Usuario) => { if(!isAdmin) return notify('Apenas o administrador pode editar perfis.', true); setEditing(u) }
  const toggleActive = (u: Usuario) => { if(!isAdmin) return notify('Apenas o administrador pode inativar ou ativar perfis.', true); setConfirm(u) }

  const doToggle = (u: Usuario) => {
    try {
      requireAdmin(me)
      commit(d => {
        const target = d.usuarios.find(x=>x.id===u.id)
        if(!target) throw new Error('Usuário não encontrado.')
        if(target.id === me?.id && target.ativo) throw new Error('Você não pode inativar o próprio perfil.')
        target.ativo = !target.ativo
      })
      logAudit(me, u.ativo ? 'Inativação' : 'Ativação', 'usuarios', u.id, `${u.ativo ? 'Inativou':'Ativou'} o perfil de ${u.nome}.`)
      notify(u.ativo ? 'Perfil inativado.' : 'Perfil ativado.')
    } catch(e) { notify(errorMessage(e), true) }
    setConfirm(null)
  }

  const save = (values: Omit<Usuario,'id'|'createdAt'>, id?: string) => {
    requireAdmin(me)
    const email = values.email.trim().toLowerCase()
    if(!values.nome.trim()) throw new Error('Informe o nome.')
    if(!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Informe um e-mail válido.')
    if(!id && !values.senha.trim()) throw new Error('Informe uma senha para o novo usuário.')
    if(values.senha && values.senha.trim().length < 6) throw new Error('A senha deve ter pelo menos 6 caracteres.')
    if(values.perfil === 'veterinario' && !values.crmv.trim()) throw new Error('Informe o CRMV do veterinário.')
    if(values.perfil === 'admin' && !values.cargo.trim()) throw new Error('Informe o cargo do administrador.')
    commit(d => {
      if (d.usuarios.some(u => u.email.trim().toLowerCase() === email && u.id !== id)) throw new Error('Já existe um usuário com este e-mail.')
      if (values.cpf && d.usuarios.some(u => u.cpf.replace(/\D/g,'') === values.cpf.replace(/\D/g,'') && values.cpf.replace(/\D/g,'') && u.id !== id)) throw new Error('Já existe um usuário com este CPF.')
      let tutorId = values.tutorId
      if (values.perfil === 'tutor') {
        if (tutorId) {
          const t = d.tutores.find(x=>x.id===tutorId)
          if (t) { t.nome = values.nome; t.email = email; t.telefone = values.telefone; t.cpf = values.cpf; t.endereco = values.endereco; t.cidade = values.cidade }
        } else {
          // try match by cpf/email or create
          const found = d.tutores.find(t => (values.cpf && t.cpf.replace(/\D/g,'')===values.cpf.replace(/\D/g,'')) || (t.email && t.email.toLowerCase()===email))
          if (found) { tutorId = found.id; found.nome=values.nome; found.email=email; found.telefone=values.telefone; found.cpf=values.cpf; found.endereco=values.endereco; found.cidade=values.cidade }
          else { const nt = { ...base(), nome: values.nome, cpf: values.cpf, telefone: values.telefone, email, endereco: values.endereco, cidade: values.cidade, observacoes: 'Cadastro criado via usuário do sistema.' }; d.tutores.push(nt); tutorId = nt.id }
        }
      }
      const payload: Usuario = { ...(id ? (d.usuarios.find(u=>u.id===id) ?? { ...emptyUser(values.perfil), ...base(), id }) : { ...emptyUser(values.perfil), ...base() }), ...values, email, tutorId: values.perfil==='tutor' ? tutorId : '', senha: values.senha ? values.senha : (d.usuarios.find(u=>u.id===id)?.senha ?? '') }
      // normalize unused fields
      if (payload.perfil !== 'veterinario') { payload.crmv=''; payload.especialidade='' }
      if (payload.perfil !== 'tutor') { payload.endereco=''; payload.cidade=''; payload.tutorId='' }
      if (payload.perfil !== 'admin') { payload.cargo='' }

      if (id) {
        const i = d.usuarios.findIndex(u=>u.id===id)
        if (i<0) throw new Error('Usuário não encontrado.')
        // if inactivating self blocked above; also block demoting own admin? allow but risky; keep simple
        d.usuarios[i] = { ...d.usuarios[i], ...payload }
      } else {
        d.usuarios.push(payload)
      }
    })
    logAudit(me, id ? 'Edição' : 'Cadastro', 'usuarios', id ?? '', `${id?'Atualizou':'Cadastrou'} o usuário ${values.nome} (${perfilLabel[values.perfil]}).`)
    notify(id ? 'Usuário atualizado.' : 'Usuário cadastrado com sucesso.')
  }

  return <>
    <div className="page-heading">
      <div><div className="eyebrow">ADMINISTRAÇÃO</div><h1>Usuários</h1><p>Cadastre e gerencie os perfis de acesso ao sistema.</p></div>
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
        <span className="count">{users.length} registros</span>
      </div>
      {users.length ? <div className="table-scroll"><table>
        <thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Telefone</th><th>Status</th><th>Ações</th></tr></thead>
        <tbody>{users.map(u => <tr key={u.id}>
          <td className="strong">{u.nome}<small className="cell-sub">{u.perfil==='veterinario' ? u.crmv || '—' : u.perfil==='admin' ? u.cargo || '—' : (db.tutores.find(t=>t.id===u.tutorId)?.nome ? 'Tutor vinculado' : 'Tutor')}</small></td>
          <td>{u.email}</td>
          <td><span className={'badge badge-' + (u.perfil==='admin'?'confirmado':u.perfil==='veterinario'?'pendente':'concluido')}><i/>{perfilLabel[u.perfil]}</span></td>
          <td>{u.telefone || '—'}</td>
          <td><Badge value={u.ativo ? 'ativo' : 'inativo'} /></td>
          <td><div className="row-actions">
            <button className="icon-btn" title="Visualizar" onClick={()=>setDetail(u)}><Eye size={17}/></button>
            {isAdmin && <button className="icon-btn" title="Editar" onClick={()=>openEdit(u)}><Pencil size={17}/></button>}
            {isAdmin && <button className="icon-btn" title={u.ativo?'Inativar':'Ativar'} onClick={()=>toggleActive(u)}>{u.ativo ? <UserX size={17}/> : <UserCheck size={17}/>}</button>}
          </div></td>
        </tr>)}</tbody>
      </table></div> : <Empty title="Nenhum usuário encontrado" text="Cadastre usuários para liberar o acesso ao sistema."/>}
      {!isAdmin && <p className="inline-note" style={{marginTop:12}}>Somente o administrador pode cadastrar, editar ou inativar perfis.</p>}
    </section>}

    {tab==='auditoria' && isAdmin && <section className="panel">
      <div className="panel-heading"><div><h2>Registro de auditoria</h2><p>Acompanhe as ações realizadas no sistema.</p></div></div>
      {db.auditoria.length ? <div className="table-scroll"><table>
        <thead><tr><th>Data</th><th>Usuário</th><th>Ação</th><th>Entidade</th><th>Detalhes</th></tr></thead>
        <tbody>{db.auditoria.slice().sort((a,b)=>b.data.localeCompare(a.data)).slice(0,200).map(a => <tr key={a.id}>
          <td>{date(a.data,'dd/MM/yyyy HH:mm')}</td>
          <td className="strong">{a.usuarioNome}</td>
          <td><Badge value={a.acao==='Inativação'?'cancelado':a.acao==='Login'?'confirmado':a.acao==='Edição'?'pendente':'concluido'}/><span style={{marginLeft:8}}>{a.acao}</span></td>
          <td>{a.entidade || '—'}</td>
          <td>{a.detalhes || '—'}</td>
        </tr>)}</tbody>
      </table></div> : <Empty title="Sem registros de auditoria" text="As ações dos usuários aparecerão aqui."/>}
    </section>}

    {editing !== undefined && <UserEditor user={editing} dbTutors={db.tutores} onClose={()=>setEditing(undefined)} onSave={(v)=>{ save(v, editing?.id); setEditing(undefined) }} />}
    {detail && <UserDetail user={detail} db={db} onClose={()=>setDetail(null)} />}
    {confirm && <Modal title={confirm.ativo ? 'Inativar perfil' : 'Ativar perfil'} description={`${confirm.ativo ? 'Inativar' : 'Ativar'} o perfil de ${confirm.nome}?`} onClose={()=>setConfirm(null)}>
      <p style={{color:'var(--ink-600)',fontSize:14,lineHeight:1.6}}>{confirm.ativo ? 'O usuário não poderá mais acessar o sistema enquanto estiver inativo.' : 'O usuário voltará a ter acesso ao sistema.'}</p>
      <div className="modal-actions"><button className="btn secondary" onClick={()=>setConfirm(null)}>Cancelar</button><button className={"btn "+(confirm.ativo?'destructive':'primary')} onClick={()=>doToggle(confirm)}>{confirm.ativo?'Inativar':'Ativar'}</button></div>
    </Modal>}
  </>
}

function UserDetail({user, db, onClose}:{user:Usuario; db:ReturnType<typeof useDatabase>; onClose:()=>void}) {
  const tutor = db.tutores.find(t=>t.id===user.tutorId)
  const rows: [string,string][] = [
    ['Nome', user.nome], ['E-mail', user.email], ['Perfil', perfilLabel[user.perfil]], ['Telefone', user.telefone||'—'], ['CPF', user.cpf||'—'], ['Status', user.ativo?'Ativo':'Inativo'],
  ]
  if (user.perfil==='veterinario') { rows.push(['CRMV', user.crmv||'—'], ['Especialidade', user.especialidade||'—']) }
  if (user.perfil==='tutor') { rows.push(['Endereço', user.endereco||'—'], ['Cidade', user.cidade||'—'], ['Tutor vinculado', tutor?.nome || '—']) }
  if (user.perfil==='admin') { rows.push(['Cargo', user.cargo||'—']) }
  rows.push(['Cadastro', date(user.createdAt)])
  return <Modal title="Detalhes do usuário" description={user.nome} onClose={onClose}>
    <div className="detail-grid">{rows.map(([k,v])=><div key={k}><small>{k}</small><strong>{v}</strong></div>)}</div>
  </Modal>
}

function UserEditor({user, dbTutors, onClose, onSave}:{user:Usuario|null; dbTutors:{id:string;nome:string}[]; onClose:()=>void; onSave:(v:Omit<Usuario,'id'|'createdAt'>)=>void}) {
  const [form, setForm] = useState<Omit<Usuario,'id'|'createdAt'>>(user ? { ...user, senha:'' } : emptyUser('tutor'))
  const [error, setError] = useState('')
  const set = (k: keyof typeof form, v: string|boolean) => setForm(f => ({ ...f, [k]: v }))
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    try { onSave(form) } catch(err) { setError(errorMessage(err)) }
  }
  return <Modal title={(user?'Editar':'Cadastrar')+' usuário'} description="Defina o perfil de acesso e os dados do usuário." onClose={onClose} wide>
    <form onSubmit={submit}>
      <div className="form-grid">
        <label className="field"><span>Perfil <b>*</b></span>
          <select value={form.perfil} onChange={e=>set('perfil', e.target.value as Perfil)} disabled={!!user}>
            <option value="tutor">Tutor</option>
            <option value="veterinario">Veterinário</option>
            <option value="admin">Administrador</option>
          </select>
          {user && <small className="field-hint">O perfil não pode ser alterado após o cadastro.</small>}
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
          <label className="field full"><span>Tutor vinculado (cadastro de animais)</span>
            <select value={form.tutorId} onChange={e=>set('tutorId',e.target.value)}>
              <option value="">Vincular automaticamente</option>
              {dbTutors.map(t=><option key={t.id} value={t.id}>{t.nome}</option>)}
            </select>
            <small className="field-hint">O tutor é o responsável pelo animal. O vínculo permite associar animais e agendamentos.</small>
          </label>
        </>}

        {form.perfil==='admin' && <>
          <label className="field full"><span>Cargo <b>*</b></span><input value={form.cargo} onChange={e=>set('cargo',e.target.value)} placeholder="Ex.: Administrador geral" /></label>
        </>}
      </div>
      {error && <p className="inline-error">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="btn secondary" onClick={onClose}>Cancelar</button>
        <button className="btn primary">Salvar</button>
      </div>
    </form>
  </Modal>
}
