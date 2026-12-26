import { api } from "./api"
export async function apiListPagamentos(){ const r:any = await api("/pagamentos"); return r.data.items }
export async function apiCreatePagamento(payload:any){ const r:any = await api("/pagamentos",{method:"POST",body:JSON.stringify(payload)}); return r.data.pagamento }
export async function apiCancelarPagamento(id:any, justificativa:string){ const r:any = await api(`/pagamentos/${id}/cancelar`,{method:"PATCH",body:JSON.stringify({justificativa})}); return r.data.pagamento }
export async function apiListItens(atendimentoId:any){ const r:any = await api(`/atendimentos/${atendimentoId}/itens`); return r.data.items }
export async function apiCreateItem(atendimentoId:any,payload:any){ const r:any = await api(`/atendimentos/${atendimentoId}/itens`,{method:"POST",body:JSON.stringify(payload)}); return r.data }
