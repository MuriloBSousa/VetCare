import { api } from "./api"
export async function apiListAnimais(){ const r:any = await api("/animais"); return r.data.items }
export async function apiCreateAnimal(payload:any){ const r:any = await api("/animais",{method:"POST",body:JSON.stringify(payload)}); return r.data.animal }
export async function apiUpdateAnimal(id:any,payload:any){ const r:any = await api(`/animais/${id}`,{method:"PUT",body:JSON.stringify(payload)}); return r.data.animal }
