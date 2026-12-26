import { api } from "./api"
export async function apiRelatorioFinanceiro(periodo:string,data:string){ const r:any = await api(`/relatorios/financeiro?periodo=${encodeURIComponent(periodo)}&data=${encodeURIComponent(data)}`); return r.data }
export async function apiRelatorioAgendamentos(periodo:string,data:string){ const r:any = await api(`/relatorios/agendamentos?periodo=${encodeURIComponent(periodo)}&data=${encodeURIComponent(data)}`); return r.data }
export async function apiListAuditoria(){ const r:any = await api('/auditoria'); return r.data.items }
