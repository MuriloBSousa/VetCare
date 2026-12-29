import { api } from "./api"

export async function apiListPagamentos(params: Record<string, any> = {}) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k,v]) => { if(v !== '' && v !== undefined && v !== null) qs.set(k, String(v)) })
  const r: any = await api(`/pagamentos${qs.toString() ? `?${qs.toString()}` : ''}`)
  return r.data
}
export async function apiCreatePagamento(payload: any) { const r: any = await api("/pagamentos", { method: "POST", body: JSON.stringify(payload) }); return r.data.pagamento }
export async function apiCancelarPagamento(id: any, justificativa: string) { const r: any = await api(`/pagamentos/${id}/cancelar`, { method: "PATCH", body: JSON.stringify({ justificativa }) }); return r.data.pagamento }
export async function apiListItens(atendimentoId: any) { const r: any = await api(`/atendimentos/${atendimentoId}/itens`); return r.data.items }
export async function apiCreateItem(atendimentoId: any, payload: any) { const r: any = await api(`/atendimentos/${atendimentoId}/itens`, { method: "POST", body: JSON.stringify(payload) }); return r.data }
