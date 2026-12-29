import { api } from "./api"

export async function apiRelatorioFinanceiro(periodo: string, data: string) {
  const r: any = await api(`/relatorios/financeiro?periodo=${encodeURIComponent(periodo)}&data=${encodeURIComponent(data)}`)
  return r.data
}
export async function apiRelatorioAgendamentos(periodo: string, data: string) {
  const r: any = await api(`/relatorios/agendamentos?periodo=${encodeURIComponent(periodo)}&data=${encodeURIComponent(data)}`)
  return r.data
}
export async function apiListAuditoria(params: Record<string, any> = {}) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k,v]) => { if(v !== '' && v !== undefined && v !== null) qs.set(k, String(v)) })
  const r: any = await api(`/relatorios/auditoria${qs.toString() ? `?${qs.toString()}` : ''}`)
  return r.data
}
