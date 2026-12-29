import { api } from "./api"

export async function apiListAgendamentos(params: Record<string, any> = {}) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k,v]) => { if(v !== '' && v !== undefined && v !== null) qs.set(k, String(v)) })
  const r: any = await api(`/agendamentos${qs.toString() ? `?${qs.toString()}` : ''}`)
  return r.data
}
export async function apiCreateAgendamento(payload: any) { const r: any = await api("/agendamentos", { method: "POST", body: JSON.stringify(payload) }); return r.data.agendamento }
export async function apiUpdateAgendamentoStatus(id: any, status: string) { const r: any = await api(`/agendamentos/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }); return r.data.agendamento }
