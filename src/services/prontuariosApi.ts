import { api } from "./api"
export async function apiListProntuários(animalId?:any){ const q = animalId ? `?animal_id=${animalId}` : ''; const r:any = await api(`/prontuarios${q}`); return r.data.items }
export async function apiSaveProntuário(payload:any){ const r:any = await api("/prontuarios",{method:"POST",body:JSON.stringify(payload)}); return r.data.prontuario }
