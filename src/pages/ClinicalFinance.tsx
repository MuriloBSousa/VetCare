import { useEffect, useState } from "react"
import { Eye, X } from "lucide-react"
import { Badge, Empty, SearchBox, errorMêssage, type NoticeFn } from "../components/ui"
import { apiListProntuários } from "../services/prontuariosApi"
import { apiListPagamentos, apiCreatePagamento, apiCancelarPagamento } from "../services/financeiroApi"
import { apiListAtendimentos } from "../services/atendimentosApi"
import { date, money, normalize } from "../utils/format"

export function Records({openVisit,animalId}:{openVisit:(id:string)=>void;animalId?:string}) {
 const [items,setItems]=useState<any[]>([])
 const [search,setSearch]=useState("")
 const [loading,setLoading]=useState(true)
 useEffect(()=>{ (async()=>{ try{ setItems(await apiListProntuários(animalId)) }catch(e){ console.error(e) } finally{ setLoading(false) } })() },[animalId])
 const rows = items.filter(p=>normalize([p.animal_nome,p.diagnostico,p.queixa].join(" ")).includes(normalize(search)))
 return <><div className="page-heading"><div><div className="eyebrow">ROTINA CLINICA</div><h1>Prontuários</h1><p>Histórico clinico dos pacientes (API).</p></div></div>
 <section className="panel"><div className="table-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Buscar animal, queixa ou diagnostico..."/><span className="count">{loading?"Carregando...":`${rows.length} registros`}</span></div>
 {rows.length?<div className="table-scroll"><table><thead><tr><th>Data</th><th>Animal</th><th>Veterinário</th><th>Queixa</th><th>Diagnóstico</th><th>Ações</th></tr></thead><tbody>{rows.map(p=><tr key={p.id}><td className="strong">{date(p.data_atendimento)}</td><td>{p.animal_nome}</td><td>{p.veterinario_nome}</td><td>{p.queixa||"-"}</td><td>{p.diagnostico||"-"}</td><td><button className="icon-btn" title="Abrir atendimento" onClick={()=>openVisit(String(p.atendimento_id))}><Eye size={17}/></button></td></tr>)}</tbody></table></div>:<Empty title="Nenhum prontuario" text="Os prontuarios salvos nos atendimentos aparecerao aqui."/>}</section></>
}

export function Finance({notify}:{notify:NoticeFn;openVisit?:(id:string)=>void}) {
 const [items,setItems]=useState<any[]>([])
 const [atendimentos,setAténdimentos]=useState<any[]>([])
 const [loading,setLoading]=useState(true)
 const [search,setSearch]=useState("")
 const [showForm,setShowForm]=useState(false)
 const [form,setForm]=useState<any>({atendimento_id:"",valor:"",forma:"pix",status:"pago"})
 const [cancelId,setCancelId]=useState<number|null>(null)
 const [just,setJust]=useState("")

 async function load(){
  try{ setLoading(true); const [p,a]=await Promise.all([apiListPagamentos(), apiListAtendimentos()]); setItems(p); setAténdimentos(a) }catch(e){ notify(errorMêssage(e),true) } finally{ setLoading(false) }
 }
 useEffect(()=>{ void load() },[])
 const rows = items.filter(p=>normalize([p.animal_nome,p.tutor_nome,p.forma,p.status].join(" ")).includes(normalize(search)))

 return <><div className="page-heading"><div><div className="eyebrow">GESTAO</div><h1>Financeiro</h1><p>Pagamentos registrados pela API.</p></div><button className="btn primary" onClick={()=>setShowForm(true)}>Registrar pagamento</button></div>
 <section className="panel"><div className="table-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Buscar pagamento..."/><span className="count">{loading?"Carregando...":`${rows.length} registros`}</span></div>
 {rows.length?<div className="table-scroll"><table><thead><tr><th>Data</th><th>Animal</th><th>Tutor</th><th>Valor</th><th>Forma</th><th>Status</th><th>Ações</th></tr></thead><tbody>{rows.map(p=><tr key={p.id}><td className="strong">{date(p.created_at,"dd/MM/yyyy HH:mm")}</td><td>{p.animal_nome||"-"}</td><td>{p.tutor_nome||"-"}</td><td>{money(Number(p.valor||0))}</td><td>{p.forma}</td><td><Badge value={p.status}/></td><td>{(p.status==="pago"||p.status==="pendente") && <button className="icon-btn danger" title="Cancelar" onClick={()=>{setCancelId(p.id); setJust("")}}><X size={17}/></button>}</td></tr>)}</tbody></table></div>:<Empty title="Nenhum pagamento" text="Registre um pagamento."/>}</section>

 {showForm && <div className="modal-backdrop"><div className="modal"><div className="modal-header"><div><h2>Registrar pagamento</h2><p>Informe os dados do pagamento.</p></div><button className="icon-btn" onClick={()=>setShowForm(false)}><X size={18}/></button></div>
 <form onSubmit={async(e)=>{e.preventDefault(); try{ await apiCreatePagamento({atendimento_id:Number(form.atendimento_id), valor:Number(form.valor), forma:form.forma, status:form.status}); notify("Pagamento registrado."); setShowForm(false); setForm({atendimento_id:"",valor:"",forma:"pix",status:"pago"}); await load() }catch(err){ notify(errorMêssage(err),true) } }}>
 <div className="form-grid">
  <label className="field full"><span>Aténdimento</span><select value={form.atendimento_id} onChange={e=>setForm({...form,atendimento_id:e.target.value})} required><option value="">Selecione</option>{atendimentos.map((a:any)=><option key={a.id} value={a.id}>#{a.id} - {a.animal_nome} ({a.tutor_nome})</option>)}</select></label>
  <label className="field"><span>Valor</span><input type="number" min="0" step="0.01" value={form.valor} onChange={e=>setForm({...form,valor:e.target.value})} required /></label>
  <label className="field"><span>Forma</span><select value={form.forma} onChange={e=>setForm({...form,forma:e.target.value})}><option value="pix">PIX</option><option value="dinheiro">Dinheiro</option><option value="cartao_credito">Cartão credito</option><option value="cartao_debito">Cartão debito</option><option value="outro">Outro</option></select></label>
  <label className="field"><span>Status</span><select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="pago">Pago</option><option value="pendente">Pendente</option></select></label>
 </div>
 <div className="modal-actions"><button type="button" className="btn secondary" onClick={()=>setShowForm(false)}>Cancelar</button><button className="btn primary">Salvar</button></div>
 </form></div></div>}

 {cancelId && <div className="modal-backdrop"><div className="modal"><div className="modal-header"><div><h2>Cancelar pagamento</h2><p>Informe a justificativa.</p></div></div>
 <label className="field full"><span>Justificativa</span><textarea value={just} onChange={e=>setJust(e.target.value)} /></label>
 <div className="modal-actions"><button className="btn secondary" onClick={()=>setCancelId(null)}>Voltar</button><button className="btn destructive" onClick={async()=>{ try{ await apiCancelarPagamento(cancelId, just || "Cancelado pelo usuario"); notify("Pagamento cancelado."); setCancelId(null); await load() }catch(e){ notify(errorMêssage(e),true) } }}>Cancelar pagamento</button></div>
 </div></div>}
 </> }
