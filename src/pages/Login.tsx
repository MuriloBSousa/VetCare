import { useState } from 'react'
import { PawPrint, Lock, Mail, Eye, EyeOff, ArrowLeft, KeyRound } from 'lucide-react'
import { login, forgotPassword, resetPassword } from '../services/auth'
import { errorMessage } from '../components/ui'

export function Login() {
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [resetToken, setResetToken] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setInfo(''); setLoading(true)
    try { await login(email, senha) }
    catch (err) { setError(errorMessage(err)) }
    finally { setLoading(false) }
  }

  const submitForgot = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setInfo(''); setLoading(true)
    try {
      const res: any = await forgotPassword(email)
      setInfo(res?.message || 'Se o e-mail estiver cadastrado, as instruções foram geradas.')
      if (res?.data?.reset_token) {
        setResetToken(res.data.reset_token)
        setMode('reset')
      }
    } catch (err) { setError(errorMessage(err)) }
    finally { setLoading(false) }
  }

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setInfo(''); setLoading(true)
    try {
      const res: any = await resetPassword({ token: resetToken, nova_senha: novaSenha, confirmacao })
      setInfo(res?.message || 'Senha redefinida com sucesso.')
      setMode('login')
      setSenha('')
      setNovaSenha('')
      setConfirmacao('')
    } catch (err) { setError(errorMessage(err)) }
    finally { setLoading(false) }
  }

  const fill = (em: string) => { setEmail(em); setSenha('123456'); setError(''); setInfo('') }

  return <div className="login-page">
    <div className="login-card">
      <div className="login-brand">
        <div className="brand-mark"><PawPrint size={28} strokeWidth={2.2} /></div>
        <div><strong>VetCare</strong><span>GESTÃO VETERINÁRIA</span></div>
      </div>

      <div className="login-head">
        <h1>{mode === 'login' ? 'Entrar no sistema' : mode === 'forgot' ? 'Recuperar senha' : 'Redefinir senha'}</h1>
        <p>{mode === 'login' ? 'Acesse com seu perfil para usar o VetCare.' : mode === 'forgot' ? 'Informe seu e-mail para gerar a redefinição de senha.' : 'Defina uma nova senha para sua conta.'}</p>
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
        <button type="button" className="btn ghost" style={{justifyContent:'center'}} onClick={()=>{setMode('forgot'); setError(''); setInfo('')}}>Esqueci minha senha</button>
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
          <div className="input-icon"><Lock size={17}/><input type={show?'text':'password'} value={novaSenha} onChange={e=>setNovaSenha(e.target.value)} placeholder="Mínimo 6 caracteres" required /></div>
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
    <p className="login-foot">VetCare — ambiente local de demonstração. Utilize apenas dados fictícios.</p>
  </div>
}
