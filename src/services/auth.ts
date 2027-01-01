import { api, getToken, setToken } from './api'
import type { Perfil } from '../types'

const USER_KEY = 'vetcare.session.user'
const listeners = new Set<() => void>()
let currentUser: any = readUser()

function readUser(): any {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) as any : null
  } catch { return null }
}
function writeUser(user: any) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
    else localStorage.removeItem(USER_KEY)
  } catch {}
}
function notify() { listeners.forEach(fn => fn()) }

function mapUser(apiUser: any): any {
  const roleSlug = (apiUser?.papeis?.[0]?.slug ?? 'tutor') as Perfil
  return {
    id: String(apiUser.id),
    createdAt: apiUser.created_at ?? new Date().toISOString(),
    nome: apiUser.nome ?? '',
    email: apiUser.email ?? '',
    senha: '',
    telefone: apiUser.telefone ?? '',
    cpf: apiUser.cpf ?? '',
    perfil: roleSlug,
    ativo: !!apiUser.ativo,
    crmv: '',
    especialidade: '',
    endereco: '',
    cidade: '',
    tutorId: '',
    cargo: '',
  }
}

export function subscribeAuth(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }
export function getSessionUser(): any { return currentUser }

export async function register(payload: {nome:string; email:string; senha:string; confirmacao:string; telefone?:string; perfil?: 'tutor'|'veterinario'; crmv?:string; especialidade?:string}): Promise<any> {
  const res = await api<{ data: { token: string; user: any } }>('/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  setToken(res.data.token)
  currentUser = mapUser(res.data.user)
  writeUser(currentUser)
  notify()
  return currentUser
}

export async function getGoogleAuthUrl(perfil: 'tutor'|'veterinario' = 'tutor'): Promise<string> {
  const res = await api<{ data: { url: string } }>('/auth/google/url?perfil=' + encodeURIComponent(perfil))
  return res.data.url
}

export async function login(email: string, senha: string): Promise<any> {
  const res = await api<{ data: { token: string; user: any } }>('/login', {
    method: 'POST',
    body: JSON.stringify({ email, senha }),
  })
  setToken(res.data.token)
  currentUser = mapUser(res.data.user)
  writeUser(currentUser)
  notify()
  return currentUser
}

export async function logout(): Promise<void> {
  try { if (getToken()) await api('/logout', { method: 'POST' }) } catch { /* limpa sessão local mesmo assim */ }
  setToken(null)
  currentUser = null
  writeUser(null)
  notify()
}

export async function refreshMe(): Promise<void> {
  if (!getToken()) return
  try {
    const res = await api<{ data: { user: any } }>('/me')
    currentUser = mapUser(res.data.user)
    writeUser(currentUser)
    notify()
  } catch {
    setToken(null)
    currentUser = null
    writeUser(null)
    notify()
  }
}

export async function forgotPassword(email: string) {
  return await api<{ data: any; message: string }>('/forgot-password', { method: 'POST', body: JSON.stringify({ email }) })
}

export async function resetPassword(payload: { token: string; nova_senha: string; confirmacao: string }) {
  return await api<{ data: any; message: string }>('/reset-password', { method: 'POST', body: JSON.stringify(payload) })
}

export async function changeMyPassword(payload: { senha_atual: string; nova_senha: string; confirmacao: string }) {
  return await api<{ data: any; message: string }>('/me/senha', { method: 'POST', body: JSON.stringify(payload) })
}

export async function refreshSession() {
  const res = await api<{ data: { token: string } }>('/auth/refresh', { method: 'POST' })
  if (res?.data?.token) setToken(res.data.token)
  return res
}

export function logAudit(_actor: Pick<any,'id'|'nome'> | null, _acao: string, _entidade: string, _entidadeId: string, _detalhes: string) {
  return
}

export function requireAdmin(actor: any): asserts actor is any {
  if (!actor || actor.perfil !== 'admin') throw new Error('Apenas o administrador pode realizar esta acao.')
}

function consumeGoogleCallback() {
  try {
    const url = new URL(window.location.href)
    const token = url.searchParams.get('google_token')
    const err = url.searchParams.get('google_error')
    if (token) {
      setToken(token)
      url.searchParams.delete('google_token')
      window.history.replaceState({}, '', url.pathname + (url.search ? '?' + url.searchParams.toString() : '') + url.hash)
    }
    if (err) {
      sessionStorage.setItem('vetcare.google_error', err)
      url.searchParams.delete('google_error')
      window.history.replaceState({}, '', url.pathname + (url.search ? '?' + url.searchParams.toString() : '') + url.hash)
    }
  } catch {}
}
consumeGoogleCallback()
void refreshMe()
