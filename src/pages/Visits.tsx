import { useEffect, useState } from "react"
import { Plus } from "lucide-react"
import { Editor, type Field } from "../components/Editor"
import { Badge, Empty, Modal, SearchBox, errorMessage, type NoticeFn } from "../components/ui"
import { apiListAtendimentos, apiCreateAtendimento, apiUpdateAtendimentoStatus } from "../services/atendimentosApi"
import { apiListProntuarios, apiSaveProntuario } from "../services/prontuariosApi"
import { apiListAnimais } from "../services/animaisApi"
import { apiListVeterinarios } from "../services/catalogoApi"
import { date, normalize } from "../utils/format"

export function VisitDetail({id,onClose,notify}:{id:string;onClose:()=>void;notify:NoticeFn}){
 const [item,setItem]=useState<any>(null)
 useEffect(()=>{ (async()=>{ try{ const items = await apiListAtendimentos(); const found=(items as any[]).find((x:any)=>String(x.id)===String(id)); setItem(found||{id, animal_nome:"Aténdimento", tutor_nome:"", veterinario_nome:"", status:"", inicio_em:new Date().toISOString()}) }catch{ setItem({id, animal_nome:"Aténdimento", tutor_nome:"", veterinario_nome:"", status:"", inicio_em:new Date().toISOString()}) } })() },[id])
 if(!item) return null
 return <VisitDetailModal atendimento={item} onClose={onClose} notify={notify} onSaved={async()=>{}} />
}

export function Visits({notify}:{notify:NoticeFn; openVisit?:(id:string)=>void}) {
 const [items,setItems]=useState<any[]>([])
 const [animais,setAnimais]=useState<any[]>([])
 const [vets,setVets]=useState<any[]>([])
 const [loading,setLoading]=useState(true)
 const [creating,setCreating]=useState(false)
 const [detail,setDetail]=useState<any|null>(null)
 const [search,setSearch]=useState(""); const [status,setStatus]=useState("")

 async function load(){
  try{ setLoading(true)
    const [ats, ans, vs] = await Promise.all([apiListAtendimentos(), apiListAnimais(), apiListVeterinarios()])
    setItems(ats); setAnimais(ans); setVets(vs)
  }catch(e){ notify(errorMessage(e), true) } finally{ setLoading(false) }
 }
 useEffect(()=>{ void load() },[])

 const rows = items.filter(a=>(!status||a.status===status)&&normalize([a.animal_nome,a.tutor_nome,a.veterinario_nome].join(" ")).includes(normalize(search)))
 const fields:Field[]=[
  {key:"animal_id",label:"Animal",type:"select",required:true,options:animais.map((a:any)=>({value:String(a.id),label:`${a.nome} (${a.tutor_nome||""})`}))},
  {key:"veterinario_id",label:"Veterinário",type:"select",required:true,options:vets.map((v:any)=>({value:String(v.id),label:v.nome}))},
  {key:"observacoes",label:"Observacoes",type:"textarea",full:true}
 ]

 return <><div className="page-heading"><div><div className="eyebrow">ROTINA CLINICA</div><h1>Aténdimentos</h1><p>Inicie e acompanhe atendimentos clinicos (API).</p></div><button className="btn primary" onClick={()=>setCreating(true)}><Plus size={18}/> Novo atendimento</button></div>
 <section className="panel"><div className="table-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Buscar animal, tutor ou veterinario..."/><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Todos</option><option value="em_andamento">Em andamento</option><option value="concluido">Concluído</option><option value="cancelado">Cancelado</option></select><span className="count">{loading?"Carregando...":`${rows.length} registros`}</span></div>
 {rows.length?<div className="table-scroll"><table><thead><tr><th>Início</th><th>Animal</th><th>Tutor</th><th>Veterinário</th><th>Tipo</th><th>Status</th><th>Ações</th></tr></thead><tbody>{rows.map(a=><tr key={a.id}><td className="strong">{date(a.inicio_em,"dd/MM/yyyy HH:mm")}</td><td>{a.animal_nome}</td><td>{a.tutor_nome}</td><td>{a.veterinario_nome}</td><td>{a.tipo}</td><td><Badge value={a.status}/></td><td><div className="row-actions"><button className="btn secondary" onClick={()=>setDetail(a)}>Abrir</button>{a.status==="em_andamento" && <button className="btn secondary" onClick={async()=>{try{await apiUpdateAtendimentoStatus(a.id,"concluido"); notify("Aténdimento concluido."); await load()}catch(e){notify(errorMessage(e),true)}}}>Concluir</button>}</div></td></tr>)}</tbody></table></div>:<Empty title="Nenhum atendimento" text="Registre um atendimento."/>}</section>
 {creating && <Editor title="Novo atendimento (avulso)" fields={fields} initial={{animal_id:"",veterinario_id:"",observacoes:""}} onSave={async(v:any)=>{ try{ await apiCreateAtendimento({animal_id:Number(v.animal_id), veterinario_id:Number(v.veterinario_id), observacoes:v.observacoes||null}); notify("Aténdimento iniciado."); setCreating(false); await load() }catch(e){ notify(errorMessage(e),true) } }} onClose={()=>setCreating(false)} />}
 {detail && <VisitDetailModal atendimento={detail} onClose={()=>setDetail(null)} notify={notify} onSaved={load} />}
 </> }

function VisitDetailModal({atendimento,onClose,notify,onSaved}:{atendimento:any;onClose:()=>void;notify:NoticeFn;onSaved:()=>Promise<void>}){
 const [form,setForm]=useState<any>({data_atendimento: String(atendimento.inicio_em||"").slice(0,10), queixa:"", historico:"", diagnostico:"", tratamento:"", prescricao:"", observacoes:""})
 const [loading,setLoading]=useState(true)
 useEffect(()=>{ (async()=>{ try{ const items = await apiListProntuarios(atendimento.animal_id); const found = (items as any[]).find(p=>Number(p.atendimento_id)===Number(atendimento.id)); if(found){ setForm({data_atendimento:found.data_atendimento||String(atendimento.inicio_em||"").slice(0,10), queixa:found.queixa||"", historico:found.historico||"", diagnostico:found.diagnostico||"", tratamento:found.tratamento||"", prescricao:found.prescricao||"", observacoes:found.observacoes||""}) } }catch(e){ notify(errorMessage(e),true) } finally{ setLoading(false) } })() },[atendimento.id])
 const set=(k:string,v:string)=>setForm((f:any)=>({...f,[k]:v}))
 return <Modal title={`Aténdimento #${atendimento.id} - ${atendimento.animal_nome||""}`} description={`${atendimento.tutor_nome||""} / ${atendimento.veterinario_nome||""}`} onClose={onClose} wide>
  <div className="visit-summary"><Badge value={atendimento.status}/><span>{date(atendimento.inicio_em,"dd/MM/yyyy HH:mm")}</span></div>
  {loading ? <p className="muted">Carregando prontuario...</p> : <form onSubmit={async(e)=>{e.preventDefault(); try{ await apiSaveProntuario({atendimento_id:Number(atendimento.id), ...form}); notify("Prontuário salvo."); await onSaved(); onClose() }catch(err){ notify(errorMessage(err),true) } }}>
    <div className="form-grid">
      <label className="field"><span>Data</span><input type="date" value={form.data_atendimento} onChange={e=>set("data_atendimento",e.target.value)} /></label>
      <label className="field full"><span>Queixa</span><textarea value={form.queixa} onChange={e=>set("queixa",e.target.value)} /></label>
      <label className="field full"><span>Histórico</span><textarea value={form.historico} onChange={e=>set("historico",e.target.value)} /></label>
      <label className="field full"><span>Diagnóstico</span><textarea value={form.diagnostico} onChange={e=>set("diagnostico",e.target.value)} /></label>
      <label className="field full"><span>Tratamento</span><textarea value={form.tratamento} onChange={e=>set("tratamento",e.target.value)} /></label>
      <label className="field full"><span>Prescricao</span><textarea value={form.prescricao} onChange={e=>set("prescricao",e.target.value)} /></label>
      <label className="field full"><span>Observacoes</span><textarea value={form.observacoes} onChange={e=>set("observacoes",e.target.value)} /></label>
    </div>
    <div className="modal-actions"><button type="button" className="btn secondary" onClick={onClose}>Fechar</button><button className="btn primary">Salvar prontuario</button></div>
  </form>}
 </Modal>
}