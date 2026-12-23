import { commit, snapshot } from './storage'
import type { Usuario } from '../types'
import { base } from '../types'

const SESSION_KEY = 'vetcare.session.v1'
const listeners = new Set<() => void>()
let currentUserId: string | null = readSession()

function readSession() {
 try { return localStorage.getItem(SESSION_KEY) } catch { return null }
}
function writeSession(id: string | null) {
 try { if (id) localStorage.setItem(SESSION_KEY, id); else localStorage.removeItem(SESSION_KEY) } catch { /* ignore */ }
}

export function subscribeAuth(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }
function notify() { listeners.forEach(fn => fn()) }

export function getSessionUser(): Usuario | null {
  const db = snapshot()
  if (!currentUserId) return null
  const user = db.usuarios.find(u => u.id === currentUserId) ?? null
  if (!user || !user.ativo) return null
  return user
}

export function login(email: string, senha: string): Usuario {
  const db = snapshot()
  const user = db.usuarios.find(u => u.email.trim().toLowerCase() === email.trim().toLowerCase())
  if (!user || user.senha !== senha) throw new Error('E-mail ou senha inválidos.')
  if (!user.ativo) throw new Error('Este perfil está inativo. Procure o administrador.')
  currentUserId = user.id
  writeSession(user.id)
  logAudit(user, 'Login', 'sistema', '', 'Acesso realizado no sistema.')
  notify()
  return user
}

export function logout() {
  const user = getSessionUser()
  if (user) logAudit(user, 'Logout', 'sistema', '', 'Saiu do sistema.')
  currentUserId = null
  writeSession(null)
  notify()
}

export function logAudit(actor: Pick<Usuario,'id'|'nome'> | null, acao: string, entidade: string, entidadeId: string, detalhes: string) {
  const who = actor ?? { id: 'sistema', nome: 'Sistema' }
  commit(db => {
    db.auditoria.unshift({
      ...base(),
      usuarioId: who.id,
      usuarioNome: who.nome,
      acao,
      entidade,
      entidadeId,
      detalhes,
      data: new Date().toISOString(),
    })
  })
}

export function requireAdmin(actor: Usuario | null): asserts actor is Usuario {
  if (!actor || actor.perfil !== 'admin') throw new Error('Apenas o administrador pode realizar esta ação.')
}
