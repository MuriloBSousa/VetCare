import { api } from "./api"
export async function apiListServicos(){ const r:any = await api('/servicos'); return r.data.items }
export async function apiListVeterinarios(){ const r:any = await api('/veterinarios'); return r.data.items }
export async function apiListEspecies(){ const r:any = await api('/especies'); return r.data.items }
export async function apiListRacas(){ const r:any = await api('/racas'); return r.data.items }
