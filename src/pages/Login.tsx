import { useState } from 'react'
import { PawPrint, Lock, Mail, Eye, EyeOff } from 'lucide-react'
import { login } from '../services/auth'
import { errorMessage } from '../components/ui'

export function Login() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setLoading(true)
    try { await login(email, senha) }
    catch (err) { setError(errorMessage(err)) }
    finally { setLoading(false) }
  }

  const fill = (em: string) => { setEmail(em); setSenha('123456'); setError('') }

  return <div className="login-page">
    <div className="login-card">
      <div className="login-brand">
        <div className="brand-mark"><PawPrint size={28} strokeWidth={2.2} /></div>
        <div><strong>VetCare</strong><span>GESTÃO VETERINÁRIA</span></div>
      </div>
      <div className="login-head">
        <h1>Entrar no sistema</h1>
        <p>Acesse com seu perfil para usar o VetCare.</p>
      </div>
      <form className="login-form" onSubmit={submit}>
        <label className="field"><span>E-mail</span>
          <div className="input-icon"><Mail size={17}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="seu@email.com" required autoFocus /></div>
        </label>
        <label className="field"><span>Senha</span>
          <div className="input-icon"><Lock size={17}/><input type={show?'text':'password'} value={senha} onChange={e=>setSenha(e.target.value)} placeholder="Sua senha" required />
            <button type="button" className="icon-btn input-affix" onClick={()=>setShow(s=>!s)} aria-label={show?'Ocultar senha':'Mostrar senha'}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button>
          </div>
        </label>
        {error && <p className="inline-error">{error}</p>}
        <button className="btn primary login-submit" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
      </form>
      <div className="login-demo">
        <p className="login-demo-title">Contas de teste (senha: 123456)</p>
        <div className="login-demo-list">
          <button type="button" className="demo-pill" onClick={()=>fill('admin@vetcare.com')}><b>Administrador</b><span>admin@vetcare.com</span></button>
          <button type="button" className="demo-pill" onClick={()=>fill('ana.souza@vetcare.com')}><b>Veterinário</b><span>ana.souza@vetcare.com</span></button>
          <button type="button" className="demo-pill" onClick={()=>fill('mariana.costa@email.com')}><b>Tutor</b><span>mariana.costa@email.com</span></button>
        </div>
      </div>
    </div>
    <p className="login-foot">VetCare · Demonstração local — utilize apenas dados fictícios.</p>
  </div>
}
