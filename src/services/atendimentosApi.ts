import { api } from "./api"
export async function apiListAtendimentos(){ const r:any = await api("/atendimentos"); return r.data.items }
export async function apiCreateAtendimento(payload:any){ const r:any = await api("/atendimentos",{method:"POST",body:JSON.stringify(payload)}); return r.data.atendimento }
export async function apiUpdateAtendimentoStatus(id:any,status:string){ const r:any = await api(`/atendimentos/${id}/status`,{method:"PATCH",body:JSON.stringify({status})}); return r.data.atendimento }
