import { api, getToken, setToken } from './api'
import type { Usuário, Perfil } from '../types'

const USER_KEY = 'vetcare.session.user'
const listeners = new Set<() => void>()
let currentUser: Usuário | null = readUser()

function readUser(): Usuário | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) as Usuário : null
  } catch { return null }
}
function writeUser(user: Usuário | null) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
    else localStorage.removeItem(USER_KEY)
  } catch {}
}
function notify() { listeners.forEach(fn => fn()) }

function mapUser(apiUser: any): Usuário {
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

export function getSessionUser(): Usuário | null {
  return currentUser
}

export async function login(email: string, senha: string): Promise<Usuário> {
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
  try {
    if (getToken()) await api('/logout', { method: 'POST' })
  } catch {
    // mesmo se falhar, limpa sessão local
  }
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

// Compatibilidade: auditoria agora é registrada no backend
export function logAudit(_actor: Pick<Usuário,'id'|'nome'> | null, _acao: string, _entidade: string, _entidadeId: string, _detalhes: string) {
  return
}

export function requireAdmin(actor: Usuário | null): asserts actor is Usuário {
  if (!actor || actor.perfil !== 'admin') throw new Error('Apenas o administrador pode realizar esta acao.')
}

// tenta sincronizar sessão ao carregar
void refreshMe()