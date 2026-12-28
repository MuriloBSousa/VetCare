import { api } from "./api"

export async function apiListServicos(){ const r:any = await api('/servicos'); return r.data.items }
export async function apiCreateServico(payload:any){ const r:any = await api('/servicos',{method:'POST',body:JSON.stringify(payload)}); return r.data.item }
export async function apiUpdateServico(id:any,payload:any){ const r:any = await api(`/servicos/${id}`,{method:'PUT',body:JSON.stringify(payload)}); return r.data.item }

export async function apiListVeterinarios(){ const r:any = await api('/veterinarios'); return r.data.items }
export async function apiCreateVeterinario(payload:any){ const r:any = await api('/veterinarios',{method:'POST',body:JSON.stringify(payload)}); return r.data.item }
export async function apiUpdateVeterinario(id:any,payload:any){ const r:any = await api(`/veterinarios/${id}`,{method:'PUT',body:JSON.stringify(payload)}); return r.data.item }

export async function apiListEspecies(){ const r:any = await api('/especies'); return r.data.items }
export async function apiCreateEspecie(payload:any){ const r:any = await api('/especies',{method:'POST',body:JSON.stringify(payload)}); return r.data.item }
export async function apiUpdateEspecie(id:any,payload:any){ const r:any = await api(`/especies/${id}`,{method:'PUT',body:JSON.stringify(payload)}); return r.data.item }

export async function apiListRacas(){ const r:any = await api('/racas'); return r.data.items }
export async function apiCreateRaca(payload:any){ const r:any = await api('/racas',{method:'POST',body:JSON.stringify(payload)}); return r.data.item }
export async function apiUpdateRaca(id:any,payload:any){ const r:any = await api(`/racas/${id}`,{method:'PUT',body:JSON.stringify(payload)}); return r.data.item }

export async function apiGetConfiguracoes(){ const r:any = await api('/configuracoes'); return r.data }
export async function apiUpdateConfiguracoes(payload:any){ const r:any = await api('/configuracoes',{method:'PUT',body:JSON.stringify(payload)}); return r.data }
