import { useState } from 'react'
import { Plus, ClipboardList, Stethoscope, Wallet, Check, X } from 'lucide-react'
import { useDatabase } from '../hooks/useDatabase'
import { Editor, type Field } from '../components/Editor'
import { Badge, Empty, Modal, Pagination, SearchBox, errorMessage, type NoticeFn } from '../components/ui'
import { addItem, finishVisit, paidVisit, pay, saveRecord, saveVisitNotes, startVisit, totalVisit } from '../services/domain'
import { date, money, normalize } from '../utils/format'
const clinical:Field[]=[{key:'data',label:'Data',type:'date',required:true},{key:'queixa',label:'Queixa principal',type:'textarea',full:true},{key:'historico',label:'Histórico clínico e evolução',type:'textarea',full:true},{key:'diagnostico',label:'Diagnóstico',type:'textarea',full:true},{key:'tratamento',label:'Tratamento recomendado',type:'textarea',full:true},{key:'prescricao',label:'Prescrição',type:'textarea',full:true},{key:'observacoes',label:'Observações',type:'textarea',full:true}]
export function VisitDetail({id,onClose,notify}:{id:string;onClose:()=>void;notify:NoticeFn}) {
 const db=useDatabase(), visit=db.atendimentos.find(v=>v.id===id)
 const [edit,setEdit]=useState<'record'|'item'|'pay'|'notes'|null>(null),[finish,setFinish]=useState<'concluido'|'cancelado'|null>(null)
 if(!visit)return null
 const record=db.prontuarios.find(p=>p.atendimentoId===id), items=db.itens.filter(i=>i.atendimentoId===id), payments=db.pagamentos.filter(p=>p.atendimentoId===id)
 const total=totalVisit(db,id), paid=paidVisit(db,id), balance=Math.round((total-paid)*100)/100
 return <><Modal title={'Atendimento · '+db.animais.find(a=>a.id===visit.animalId)?.nome} description={date(visit.inicio,'dd/MM/yyyy · HH:mm')+' · '+(visit.tipo==='avulso'?'Avulso':'Agendado')} onClose={onClose} wide>
 <div className="visit-summary"><Badge value={visit.status}/><span>{db.tutores.find(t=>t.id===visit.tutorId)?.nome}</span></div>
 <div className="detail-section"><div className="section-title"><h3>Prontuário clínico</h3><button className="btn secondary" onClick={()=>setEdit('record')}><ClipboardList size={16}/>{record?'Editar':'Registrar'}</button></div>
 {record?<div className="detail-grid">{clinical.map(f=><div key={f.key}><small>{f.label}</small><strong>{String(record[f.key as keyof typeof record]||'—')}</strong></div>)}</div>:<p className="muted">Nenhum registro clínico ainda.</p>}
 {record?.revisoes?.slice().reverse().map((r,i)=><details className="revision" key={i}><summary>Versão anterior · {date(r.alteradoEm,'dd/MM/yyyy HH:mm')}</summary><div className="detail-grid">{clinical.map(f=><div key={f.key}><small>{f.label}</small><strong>{String(r.dados[f.key as keyof typeof r.dados]||'—')}</strong></div>)}</div></details>)}</div>
 <div className="detail-section"><div className="section-title"><h3>Observações do atendimento</h3>{visit.status==='em_andamento'&&<button className="btn secondary" onClick={()=>setEdit('notes')}>Editar</button>}</div><p className="muted">{visit.observacoes||'Sem observações.'}</p></div>
 <div className="detail-section"><div className="section-title"><h3>Serviços e produtos</h3>{visit.status==='em_andamento'&&<button className="btn secondary" onClick={()=>setEdit('item')}><Plus size={16}/> Item</button>}</div>
 {items.map(i=><div className="line-item" key={i.id}><span>{i.descricao} · {i.quantidade} × {money(i.valor)}</span><strong>{money(i.quantidade*i.valor)}</strong></div>)}
 {!items.length&&<p className="muted">Nenhum item adicionado.</p>}</div>
 <div className="detail-section"><div className="section-title"><h3>Pagamentos</h3>{balance>0&&<button className="btn secondary" onClick={()=>setEdit('pay')}><Wallet size={16}/> Registrar</button>}</div>
 {payments.map(p=><div className="line-item" key={p.id}><span>{p.forma} · {date(p.data)} {p.status==='cancelado'?'· Cancelado: '+p.justificativa:''}</span><strong>{money(p.valor)}</strong></div>)}
 <div className="totals"><span>Total <strong>{money(total)}</strong></span><span>Pago <strong>{money(paid)}</strong></span><span>Saldo <strong>{money(balance)}</strong></span></div></div>
 {visit.status==='em_andamento'&&<div className="modal-actions"><button className="btn secondary" onClick={()=>setFinish('cancelado')}>Cancelar atendimento</button><button className="btn primary" onClick={()=>setFinish('concluido')}><Check size={16}/> Concluir atendimento</button></div>}
 </Modal>
 {edit==='record'&&<Editor title="Prontuário clínico" fields={clinical} initial={record?{...record}:Object.fromEntries(clinical.map(f=>[f.key,f.key==='data'?new Date().toLocaleDateString('sv-SE'):'']))} onClose={()=>setEdit(null)} onSave={v=>{saveRecord(id,v as never);notify('Prontuário salvo.')}}/>}
 {edit==='notes'&&<Editor title="Observações do atendimento" fields={[{key:'observacoes',label:'Observações',type:'textarea',full:true}]} initial={{observacoes:visit.observacoes}} onClose={()=>setEdit(null)} onSave={v=>{saveVisitNotes(id,v.observacoes);notify('Observações salvas.')}}/>}
 {edit==='item'&&<Editor title="Adicionar item" fields={[{key:'catalogoId',label:'Item',type:'select',required:true,full:true,options:db.catalogo.filter(c=>c.ativo).map(c=>({value:c.id,label:c.nome+' · '+money(c.preco)}))},{key:'quantidade',label:'Quantidade',type:'number',min:0.01,required:true}]} initial={{catalogoId:'',quantidade:1}} onClose={()=>setEdit(null)} onSave={v=>{addItem(id,v.catalogoId,Number(v.quantidade));notify('Item adicionado.')}}/>}
 {edit==='pay'&&<Editor title="Registrar pagamento" fields={[{key:'valor',label:'Valor (R$)',type:'number',min:0.01,required:true},{key:'forma',label:'Forma',type:'select',required:true,options:['Dinheiro','PIX','Crédito','Débito','Outros'].map(x=>({value:x,label:x}))}]} initial={{valor:balance,forma:''}} onClose={()=>setEdit(null)} onSave={v=>{pay(id,Number(v.valor),v.forma);notify('Pagamento registrado.')}}/>}
 {finish&&<Modal title={finish==='concluido'?'Concluir atendimento?':'Cancelar atendimento?'} description="O agendamento relacionado terá seu status atualizado. O histórico será preservado." onClose={()=>setFinish(null)}><div className="modal-actions"><button className="btn secondary" onClick={()=>setFinish(null)}>Voltar</button><button className="btn primary" onClick={()=>{try{finishVisit(id,finish);notify('Atendimento atualizado.');setFinish(null)}catch(e){notify(errorMessage(e),true)}}}>Confirmar</button></div></Modal>}
 </>
}
export function Visits({notify,openVisit}:{notify:NoticeFn;openVisit:(id:string)=>void}) {
 const db=useDatabase(),[creating,setCreating]=useState(false),[search,setSearch]=useState(''),[page,setPage]=useState(0)
 const rows=db.atendimentos.filter(v=>normalize(db.animais.find(a=>a.id===v.animalId)?.nome??'').includes(normalize(search))).sort((a,b)=>b.inicio.localeCompare(a.inicio))
 const currentPage=Math.min(page,Math.max(0,Math.ceil(rows.length/12)-1))
 return <><div className="page-heading"><div><div className="eyebrow">ROTINA CLÍNICA</div><h1>Atendimentos</h1><p>Acompanhe atendimentos agendados e avulsos.</p></div><button className="btn primary" onClick={()=>setCreating(true)}><Plus size={18}/> Atendimento avulso</button></div>
 <section className="panel"><div className="table-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Buscar animal..."/></div>{rows.length?<div className="table-scroll"><table><thead><tr><th>Animal</th><th>Tutor</th><th>Data</th><th>Tipo</th><th>Status</th><th></th></tr></thead><tbody>{rows.slice(currentPage*12,currentPage*12+12).map(v=><tr key={v.id}><td className="strong">{db.animais.find(a=>a.id===v.animalId)?.nome}</td><td>{db.tutores.find(t=>t.id===v.tutorId)?.nome}</td><td>{date(v.inicio,'dd/MM/yyyy · HH:mm')}</td><td><Badge value={v.tipo}/></td><td><Badge value={v.status}/></td><td><button className="btn secondary" onClick={()=>openVisit(v.id)}><Stethoscope size={16}/> Abrir</button></td></tr>)}</tbody></table></div>:<Empty/>}<Pagination page={currentPage} total={rows.length} onChange={setPage}/></section>
 {creating&&<Editor title="Iniciar atendimento avulso" fields={[{key:'animalId',label:'Animal',type:'select',required:true,options:db.animais.map(a=>({value:a.id,label:a.nome+' · '+db.tutores.find(t=>t.id===a.tutorId)?.nome}))},{key:'vetId',label:'Veterinário',type:'select',required:true,options:db.veterinarios.map(v=>({value:v.id,label:v.nome}))}]} initial={{animalId:'',vetId:db.veterinarios[0]?.id??''}} onClose={()=>setCreating(false)} onSave={v=>{const id=startVisit(v.animalId,v.vetId);notify('Atendimento iniciado.');openVisit(id)}}/>}
 </>
}

