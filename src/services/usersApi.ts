import { api } from './api'

export async function apiListUsers() {
  const res = await api<{ data: { items: any[] } }>('/usuarios')
  return res.data.items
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