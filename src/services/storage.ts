import { createSeed } from '../data/seed'
import type { Database } from '../types'
const KEY = 'vetcare.local.v2'
const tables = ['tutores','animais','especies','racas','veterinarios','catalogo','agendamentos','atendimentos','prontuarios','itens','pagamentos','horarios','bloqueios','usuarios','auditoria'] as const
export interface StorageAdapter { read(): Database; write(db: Database): void }
export const localAdapter: StorageAdapter = {
 read() {
  const raw = localStorage.getItem(KEY)
  if (!raw) {
   // migrate from v1 key if present by resetting to fresh demo seed with users
   const old = localStorage.getItem('vetcare.local.v1')
   if (old) localStorage.removeItem('vetcare.local.v1')
   return createSeed()
  }
  const parsed = JSON.parse(raw) as Database
  if (parsed.version !== 2 || !parsed.config || !tables.every(k => Array.isArray((parsed as unknown as Record<string,unknown>)[k]))) throw new Error('Os dados locais estão inválidos. Restaure uma cópia ou os dados de demonstração.')
  return parsed
 },
 write(db) { localStorage.setItem(KEY, JSON.stringify(db)) }
}
let current: Database
let error = ''
try { current = localAdapter.read(); localAdapter.write(current) }
catch (e) { current = createSeed(false); error = e instanceof Error ? e.message : 'Não foi possível acessar os dados locais.' }
const listeners = new Set<() => void>()
export const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
export const snapshot = () => current
export const storageError = () => error
if (typeof window !== 'undefined') window.addEventListener('storage', event => {
 if (event.key !== KEY) return
 try { current = localAdapter.read(); error = '' }
 catch (e) { error = e instanceof Error ? e.message : 'Não foi possível ler os dados locais.' }
 listeners.forEach(fn => fn())
})
export function commit(change: (db: Database) => void, replace?: Database) {
 const next = structuredClone(replace ?? current)
 change(next)
 try { localAdapter.write(next) } catch { throw new Error('Não foi possível salvar. Verifique o espaço e as configurações do navegador.') }
 current = next; error = ''; listeners.forEach(fn => fn())
}
export function reset(demo: boolean) { commit(() => {}, createSeed(demo)) }
export function exportData() { return JSON.stringify(current, null, 2) }
export function importData(text: string) {
 const db = JSON.parse(text) as Database
 if (db.version !== 2 || !db.config || !tables.every(k => Array.isArray((db as unknown as Record<string,unknown>)[k]))) throw new Error('Arquivo de dados inválido.')
 commit(() => {}, db)
}
