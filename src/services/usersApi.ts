import { api } from './api'

export type UsersListResult = { items: any[]; total: number; meta?: { total:number; page:number; per_page:number; pages:number } }

export async function apiListUsers(params: Record<string, any> = {}): Promise<UsersListResult> {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v !== '' && v !== undefined && v !== null) qs.set(k, String(v)) })
  const res = await api<{ data: UsersListResult }>(`/usuarios${qs.toString() ? `?${qs.toString()}` : ''}`)
  return res.data
}

export async function apiCreateUser(payload: any) {
  const res = await api<{ data: { user: any } }>('/usuarios', { method: 'POST', body: JSON.stringify(payload) })
  return res.data.user
}

export async function apiUpdateUser(id: string | number, payload: any) {
  const res = await api<{ data: { user: any } }>(`/usuarios/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
  return res.data.user
}

export async function apiSetUserStatus(id: string | number, ativo: boolean) {
  const res = await api<{ data: { user: any } }>(`/usuarios/${id}/status`, { method: 'PATCH', body: JSON.stringify({ ativo }) })
  return res.data.user
}
