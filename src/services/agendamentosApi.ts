import { api } from "./api"
export async function apiListAgendamentos(){ const r:any = await api("/agendamentos"); return r.data.items }
export async function apiCreateAgendamento(payload:any){ const r:any = await api("/agendamentos",{method:"POST",body:JSON.stringify(payload)}); return r.data.agendamento }
export async function apiUpdateAgendamentoStatus(id:any,status:string){ const r:any = await api(`/agendamentos/${id}/status`,{method:"PATCH",body:JSON.stringify({status})}); return r.data.agendamento }
