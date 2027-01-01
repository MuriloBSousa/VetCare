import { useEffect, useState } from 'react'
import { PawPrint, Lock, Mail, Eye, EyeOff, ArrowLeft, KeyRound, User, Phone, Stethoscope, Shield } from 'lucide-react'
import { login, forgotPassword, resetPassword, register, getGoogleAuthUrl } from '../services/auth'
import { errorMessage } from '../components/ui'

type PerfilPublico = 'tutor' | 'veterinario'

function validatePassword(senha: string): string[] {
  const errs: string[] = []
  if (senha.length < 6) errs.push('mínimo 6 caracteres')
  if (!/[A-Z]/.test(senha)) errs.push('1 letra maiúscula')
  if (!/[0-9]/.test(senha)) errs.push('1 número')
  if (!/[^A-Za-z0-9]/.test(senha)) errs.push('1 caractere especial')
  return errs
}

export function Login({ initialMode='login', embedded=false }: { initialMode?: 'login'|'register'|'forgot'|'reset'; embedded?: boolean }) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>(initialMode)
  const [email, setEmail] = useState('')
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [perfil, setPerfil] = useState<PerfilPublico>('tutor')
  const [crmv, setCrmv] = useState('')
  const [especialidade, setEspecialidade] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [resetToken, setResetToken] = useState('')
  const [novaSenha, setNovaSenha] = useState('')

  useEffect(() => {
    try {
      const ge = sessionStorage.getItem('vetcare.google_error')
      if (ge) { setError(ge); sessionStorage.removeItem('vetcare.google_error') }
    } catch {}
  }, [])

  useEffect(() => { setMode(initialMode); setError(''); setInfo('') }, [initialMode])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setInfo(''); setLoading(true)
    try { await login(email, senha) }
    catch (err) { setError(errorMessage(err)) }
    finally { setLoading(false) }
  }

  const submitRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setInfo('')
    const pwErrs = validatePassword(senha)
    if (pwErrs.length) return setError('Senha inválida: precisa de ' + pwErrs.join(', ') + '.')
    if (senha !== confirmacao) return setError('A confirmação da senha não confere.')
    if (perfil === 'veterinario' && !crmv.trim()) return setError('Informe o CRMV para cadastro de veterinário.')
    setLoading(true)
    try {
      await register({ nome, email, senha, confirmacao, telefone, perfil, crmv: crmv.trim() || undefined, especialidade: especialidade.trim() || undefined })
      // sucesso: auth.ts já faz notify() e o App troca de tela; não limpamos antes para evitar perda em erro
    }
    catch (err) { setError(errorMessage(err) || 'Erro no servidor. Tente novamente.') }
    finally { setLoading(false) }
  }

  const submitForgot = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setInfo(''); setLoading(true)
    try {
      const res: any = await forgotPassword(email)
      setInfo(res?.message || 'Se o e-mail estiver cadastrado, as instruções foram geradas.')
      if (res?.data?.reset_token) { setResetToken(res.data.reset_token); setMode('reset') }
    } catch (err) { setError(errorMessage(err)) }
    finally { setLoading(false) }
  }

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setInfo('')
    const pwErrs = validatePassword(novaSenha)
    if (pwErrs.length) return setError('Senha inválida: precisa de ' + pwErrs.join(', ') + '.')
    if (novaSenha !== confirmacao) return setError('A confirmação da senha não confere.')
    setLoading(true)
    try {
      const res: any = await resetPassword({ token: resetToken, nova_senha: novaSenha, confirmacao })
      setInfo(res?.message || 'Senha redefinida com sucesso.')
      setMode('login'); setSenha(''); setNovaSenha(''); setConfirmacao('')
    } catch (err) { setError(errorMessage(err)) }
    finally { setLoading(false) }
  }

  const startGoogle = async () => {
    setError(''); setInfo(''); setLoading(true)
    try {
      const url = await getGoogleAuthUrl(perfil)
      window.location.href = url
    } catch (err) { setError(errorMessage(err)); setLoading(false) }
  }

  const fill = (em: string) => { setEmail(em); setSenha('123456'); setError(''); setInfo('') }

  const PerfilSelector = ({ showHint }: { showHint?: boolean }) => (
    <div className="field">
      <span>Tipo de conta</span>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
        <button type="button" onClick={()=>setPerfil('tutor')} className={`btn ${perfil==='tutor'?'primary':'secondary'}`} style={{justifyContent:'center'}}>
          <User size={16}/> Tutor
        </button>
        <button type="button" onClick={()=>setPerfil('veterinario')} className={`btn ${perfil==='veterinario'?'primary':'secondary'}`} style={{justifyContent:'center'}}>
          <Stethoscope size={16}/> Veterinário
        </button>
      </div>
      {showHint && <small style={{color:'#64748b'}}>Contas de administrador são criadas apenas por outro administrador dentro do sistema.</small>}
    </div>
  )

  const GoogleBtn = ({ label }: { label: string }) => (
    <div style={{display:'grid',gap:8}}>
      <button type="button" className="btn secondary" style={{width:'100%',justifyContent:'center',gap:10}} onClick={startGoogle} disabled={loading}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.1-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.1-.1-2.4-.4-3.5z"/></svg>
        {label}
      </button>
      <small style={{color:'#64748b'}}>Ao usar Google, o perfil selecionado acima será usado no primeiro acesso.</small>
    </div>
  )

  const passwordHint = <small style={{color:'#64748b'}}>A senha deve ter no mínimo 6 caracteres, com 1 letra maiúscula, 1 número e 1 caractere especial.</small>

  return <div className={embedded ? "login-page embedded" : "login-page"}>
    <div className="login-card">
      <div className="login-brand">
        <div className="brand-mark"><PawPrint size={28} strokeWidth={2.2} /></div>
        <div><strong>VetCare</strong><span>GESTÃO VETERINÁRIA</span></div>
      </div>

      <div className="login-head">
        <h1>{mode === 'login' ? 'Entrar no sistema' : mode === 'register' ? 'Criar conta' : mode === 'forgot' ? 'Recuperar senha' : 'Redefinir senha'}</h1>
        <p>{mode === 'login' ? 'Acesse com seu perfil para usar o VetCare.' : mode === 'register' ? 'Crie sua conta como tutor ou veterinário. Contas de administrador são criadas por outro administrador.' : mode === 'forgot' ? 'Informe seu e-mail para gerar a redefinição de senha.' : 'Defina uma nova senha para sua conta.'}</p>
      </div>

      {mode === 'login' && <form className="login-form" onSubmit={submit}>
        <label className="field"><span>E-mail</span>
          <div className="input-icon"><Mail size={17}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="seu@email.com" required autoFocus /></div>
        </label>
        <label className="field"><span>Senha</span>
          <div className="input-icon"><Lock size={17}/><input type={show?'text':'password'} value={senha} onChange={e=>setSenha(e.target.value)} placeholder="Sua senha" required />
            <button type="button" className="icon-btn input-affix" onClick={()=>setShow(s=>!s)} aria-label={show?'Ocultar senha':'Mostrar senha'}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button>
          </div>
        </label>
        {error && <p className="inline-error">{error}</p>}
        {info && <p style={{margin:0,color:'#0f766e',fontSize:13}}>{info}</p>}
        <button className="btn primary login-submit" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>

        <div style={{borderTop:'1px solid #e5e7eb', paddingTop:12, marginTop:4}}>
          <PerfilSelector />
        </div>
        <GoogleBtn label="Continuar com Google" />

        <div style={{display:'flex',justifyContent:'space-between',gap:10,flexWrap:'wrap'}}>
          <button type="button" className="btn ghost" style={{padding:0}} onClick={()=>{setMode('forgot'); setError(''); setInfo('')}}>Esqueci minha senha</button>
          <button type="button" className="btn ghost" style={{padding:0}} onClick={()=>{setMode('register'); setError(''); setInfo('')}}>Criar conta</button>
        </div>
      </form>}

      {mode === 'register' && <form className="login-form" onSubmit={submitRegister}>
        <PerfilSelector showHint />
        <label className="field"><span>Nome completo</span>
          <div className="input-icon"><User size={17}/><input value={nome} onChange={e=>setNome(e.target.value)} placeholder="Seu nome" required autoFocus /></div>
        </label>
        <label className="field"><span>E-mail</span>
          <div className="input-icon"><Mail size={17}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="seu@email.com" required /></div>
        </label>
        <label className="field"><span>Telefone (opcional)</span>
          <div className="input-icon"><Phone size={17}/><input value={telefone} onChange={e=>setTelefone(e.target.value)} placeholder="(00) 00000-0000" /></div>
        </label>
        {perfil === 'veterinario' && <>
          <label className="field"><span>CRMV</span>
            <div className="input-icon"><Shield size={17}/><input value={crmv} onChange={e=>setCrmv(e.target.value)} placeholder="Ex: CRMV-SP 12345" required /></div>
          </label>
          <label className="field"><span>Especialidade (opcional)</span>
            <div className="input-icon"><Stethoscope size={17}/><input value={especialidade} onChange={e=>setEspecialidade(e.target.value)} placeholder="Ex: Clínica geral" /></div>
          </label>
        </>}
        <label className="field"><span>Senha</span>
          <div className="input-icon"><Lock size={17}/><input type={show?'text':'password'} value={senha} onChange={e=>setSenha(e.target.value)} placeholder="Crie uma senha segura" required />
            <button type="button" className="icon-btn input-affix" onClick={()=>setShow(s=>!s)} aria-label={show?'Ocultar senha':'Mostrar senha'}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button>
          </div>
          {passwordHint}
        </label>
        <label className="field"><span>Confirmar senha</span>
          <div className="input-icon"><Lock size={17}/><input type={show?'text':'password'} value={confirmacao} onChange={e=>setConfirmacao(e.target.value)} placeholder="Repita a senha" required /></div>
        </label>
        {error && <p className="inline-error">{error}</p>}
        {info && <p style={{margin:0,color:'#0f766e',fontSize:13}}>{info}</p>}
        <button className="btn primary login-submit" disabled={loading}>{loading ? 'Criando conta...' : 'Criar conta'}</button>
        <GoogleBtn label="Cadastrar/entrar com Google" />
        <button type="button" className="btn ghost" style={{justifyContent:'center'}} onClick={()=>{setMode('login'); setError(''); setInfo('')}}><ArrowLeft size={16}/> Já tenho conta</button>
      </form>}

      {mode === 'forgot' && <form className="login-form" onSubmit={submitForgot}>
        <label className="field"><span>E-mail</span>
          <div className="input-icon"><Mail size={17}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="seu@email.com" required autoFocus /></div>
        </label>
        {error && <p className="inline-error">{error}</p>}
        {info && <p style={{margin:0,color:'#0f766e',fontSize:13}}>{info}</p>}
        <button className="btn primary login-submit" disabled={loading}>{loading ? 'Gerando...' : 'Gerar redefinição'}</button>
        <button type="button" className="btn ghost" style={{justifyContent:'center'}} onClick={()=>{setMode('login'); setError(''); setInfo('')}}><ArrowLeft size={16}/> Voltar para o login</button>
      </form>}

      {mode === 'reset' && <form className="login-form" onSubmit={submitReset}>
        <label className="field"><span>Token de redefinição</span>
          <div className="input-icon"><KeyRound size={17}/><input value={resetToken} onChange={e=>setResetToken(e.target.value)} placeholder="Cole o token" required /></div>
        </label>
        <label className="field"><span>Nova senha</span>
          <div className="input-icon"><Lock size={17}/><input type={show?'text':'password'} value={novaSenha} onChange={e=>setNovaSenha(e.target.value)} placeholder="Crie uma senha segura" required />
            <button type="button" className="icon-btn input-affix" onClick={()=>setShow(s=>!s)} aria-label={show?'Ocultar senha':'Mostrar senha'}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button>
          </div>
          {passwordHint}
        </label>
        <label className="field"><span>Confirmar nova senha</span>
          <div className="input-icon"><Lock size={17}/><input type={show?'text':'password'} value={confirmacao} onChange={e=>setConfirmacao(e.target.value)} placeholder="Repita a nova senha" required /></div>
        </label>
        {error && <p className="inline-error">{error}</p>}
        {info && <p style={{margin:0,color:'#0f766e',fontSize:13}}>{info}</p>}
        <button className="btn primary login-submit" disabled={loading}>{loading ? 'Salvando...' : 'Redefinir senha'}</button>
        <button type="button" className="btn ghost" style={{justifyContent:'center'}} onClick={()=>{setMode('login'); setError(''); setInfo('')}}><ArrowLeft size={16}/> Voltar para o login</button>
      </form>}

      {mode === 'login' && <div className="login-demo">
        <p className="login-demo-title">Contas de teste (senha: 123456)</p>
        <div className="login-demo-list">
          <button type="button" className="demo-pill" onClick={()=>fill('admin@vetcare.com')}><b>Administrador</b><span>admin@vetcare.com</span></button>
          <button type="button" className="demo-pill" onClick={()=>fill('ana.souza@vetcare.com')}><b>Veterinário</b><span>ana.souza@vetcare.com</span></button>
          <button type="button" className="demo-pill" onClick={()=>fill('mariana.costa@email.com')}><b>Tutor</b><span>mariana.costa@email.com</span></button>
        </div>
      </div>}
    </div>
    {!embedded && <p className="login-foot">VetCare - ambiente local de demonstração. Utilize apenas dados fictícios.</p>}
  </div>
}
