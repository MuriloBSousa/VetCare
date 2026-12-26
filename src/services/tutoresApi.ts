import { api } from "./api"
export async function apiListTutores(){ const r:any = await api("/tutores"); return r.data.items }
export async function apiCreateTutor(payload:any){ const r:any = await api("/tutores",{method:"POST",body:JSON.stringify(payload)}); return r.data.tutor }
export async function apiUpdateTutor(id:any,payload:any){ const r:any = await api(`/tutores/${id}`,{method:"PUT",body:JSON.stringify(payload)}); return r.data.tutor }
