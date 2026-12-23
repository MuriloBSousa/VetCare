import { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Plus, Check, X, Stethoscope, CalendarDays } from 'lucide-react'
import { useDatabase } from '../hooks/useDatabase'
import { Editor, type Field } from '../components/Editor'
import { Badge, Empty, Modal, Pagination, SearchBox, errorMessage, type NoticeFn } from '../components/ui'
import { changeAppointment, requestAppointment, startVisit } from '../services/domain'
import { date, normalize } from '../utils/format'

export function Appointments({notify,openVisit,tutorScopeId}:{notify:NoticeFn;openVisit:(id:string)=>void;tutorScopeId?:string}) {
 const db=useDatabase()
 const [params,setParams]=useSearchParams()
 const [creating,setCreating]=useState(params.get('novo')==='1'),[search,setSearch]=useState(''),[status,setStatus]=useState(''),[day,setDay]=useState('')
 const [action,setAction]=useState<{id:string;status:'confirmado'|'recusado'|'cancelado'}|null>(null)
 const [tutor,setTutor]=useState(''),[animal,setAnimal]=useState(''),[page,setPage]=useState(0)
 const close=()=>{setCreating(false);if(params.has('novo'))setParams({})}
 const myAnimals = tutorScopeId ? db.animais.filter(a=>a.tutorId===tutorScopeId) : db.animais
 const fields:Field[]=[
  {key:'tutorId',label:'Tutor',type:'select',required:true,options:(tutorScopeId?db.tutores.filter(t=>t.id===tutorScopeId):db.tutores).map(t=>({value:t.id,label:t.nome}))},
  {key:'animalId',label:'Animal',type:'select',required:true,dependsOn:'tutorId',options:myAnimals.map(t=>({value:t.id,label:t.nome,group:t.tutorId}))},
  {key:'veterinarioId',label:'Veterinário',type:'select',required:true,options:db.veterinarios.map(t=>({value:t.id,label:t.nome}))},
  {key:'servicoId',label:'Serviço',type:'select',required:true,options:db.catalogo.filter(t=>t.ativo&&t.tipo==='servico').map(t=>({value:t.id,label:t.nome+' — '+t.duracao+' min'}))},
  {key:'inicio',label:'Data e horário',type:'datetime-local',required:true,full:true},
  {key:'motivo',label:'Motivo da consulta',type:'textarea',required:true,full:true},
  {key:'observacoes',label:'Observações',type:'textarea',full:true}]
 const allRows=db.agendamentos.filter(a=>(!tutorScopeId||a.tutorId===tutorScopeId)&&(!status||a.status===status)&&(!day||date(a.inicio,'yyyy-MM-dd')===day)&&normalize([db.animais.find(x=>x.id===a.animalId)?.nome,db.tutores.find(x=>x.id===a.tutorId)?.nome,a.motivo].join(' ')).includes(normalize(search))).sort((a,b)=>b.inicio.localeCompare(a.inicio))
 const rows=allRows.filter(a=>(!tutor||a.tutorId===tutor)&&(!animal||a.animalId===animal))
 const currentPage=Math.min(page,Math.max(0,Math.ceil(rows.length/12)-1))
 const canManage = !tutorScopeId
 return <><div className="page-heading"><div><div className="eyebrow">ROTINA CLÍNICA</div><h1>{tutorScopeId ? 'Meus agendamentos' : 'Agendamentos'}</h1><p>{tutorScopeId ? 'Solicite agendamentos e acompanhe o status das consultas do seu animal.' : 'Gerencie solicitações e acompanhe o status das consultas.'}</p></div><button className="btn primary" onClick={()=>setCreating(true)}><Plus size={18}/> {tutorScopeId ? 'Solicitar agendamento' : 'Novo agendamento'}</button></div>
 <section className="panel"><div className="table-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Buscar animal ou tutor..."/><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Todos os status</option>{['pendente','confirmado','recusado','cancelado','concluido'].map(s=><option key={s} value={s}>{s}</option>)}</select>{!tutorScopeId && <select aria-label="Filtrar por tutor" value={tutor} onChange={e=>{setTutor(e.target.value);setAnimal('');setPage(0)}}><option value="">Todos os tutores</option>{db.tutores.map(t=><option key={t.id} value={t.id}>{t.nome}</option>)}</select>}<select aria-label="Filtrar por animal" value={animal} onChange={e=>{setAnimal(e.target.value);setPage(0)}}><option value="">Todos os animais</option>{myAnimals.filter(a=>!tutor||a.tutorId===tutor).map(a=><option key={a.id} value={a.id}>{a.nome}</option>)}</select><input type="date" value={day} onChange={e=>setDay(e.target.value)} aria-label="Filtrar por data"/></div>
 {rows.length?<div className="table-scroll"><table><thead><tr><th>Animal / Tutor</th><th>Serviço</th><th>Data e horário</th><th>Status</th><th>Ações</th></tr></thead><tbody>{rows.slice(currentPage*12,currentPage*12+12).map(a=><tr key={a.id}><td><strong>{db.animais.find(x=>x.id===a.animalId)?.nome}</strong><small className="cell-sub">{db.tutores.find(x=>x.id===a.tutorId)?.nome}</small></td><td>{db.catalogo.find(x=>x.id===a.servicoId)?.nome}<small className="cell-sub">{a.duracao} min</small></td><td>{date(a.inicio,'dd/MM/yyyy — HH:mm')}</td><td><Badge value={a.status}/></td><td><div className="row-actions">
 {canManage && a.status==='pendente'&&<><button className="icon-btn" title="Confirmar" onClick={()=>setAction({id:a.id,status:'confirmado'})}><Check size={18}/></button><button className="icon-btn danger" title="Recusar" onClick={()=>setAction({id:a.id,status:'recusado'})}><X size={18}/></button></>}
 {canManage && a.status==='confirmado'&&!db.atendimentos.some(v=>v.agendamentoId===a.id)&&<><button className="icon-btn" title="Iniciar atendimento" onClick={()=>{try{openVisit(startVisit(a.animalId,a.veterinarioId,a.id));notify('Atendimento iniciado.')}catch(e){notify(errorMessage(e),true)}}}><Stethoscope size={18}/></button><button className="icon-btn danger" title="Cancelar" onClick={()=>setAction({id:a.id,status:'cancelado'})}><X size={18}/></button></>}
 {!canManage && (a.status==='pendente'||a.status==='confirmado') && <button className="icon-btn danger" title="Cancelar solicitação" onClick={()=>setAction({id:a.id,status:'cancelado'})}><X size={18}/></button>}
 {canManage && a.status==='pendente'&&<button className="icon-btn danger" title="Cancelar" onClick={()=>setAction({id:a.id,status:'cancelado'})}><CalendarDays size={17}/></button>}
 </div></td></tr>)}</tbody></table></div>:<Empty/>}<Pagination page={currentPage} total={rows.length} onChange={setPage}/></section>
 {canManage && <div className="below-link"><Link className="text-link" to="/agenda"><CalendarDays size={16}/> Abrir calendário</Link></div>}
 {creating&&<Editor title={tutorScopeId ? 'Solicitar agendamento' : 'Novo agendamento'} description="A solicitação será registrada como pendente." fields={fields} initial={Object.fromEntries(fields.map(f=>[f.key, f.key==='tutorId' ? (tutorScopeId ?? '') : f.key==='veterinarioId'?db.veterinarios[0]?.id??'':'' ]))} onClose={close} onSave={v=>{requestAppointment({tutorId:v.tutorId,animalId:v.animalId,veterinarioId:v.veterinarioId,servicoId:v.servicoId,inicio:new Date(v.inicio).toISOString(),motivo:v.motivo,observacoes:v.observacoes});notify('Agendamento solicitado.');close()}}/>}
 {action&&<Modal title="Confirmar operação" description={'Deseja alterar o status para '+action.status+'?'} onClose={()=>setAction(null)}><div className="modal-actions"><button className="btn secondary" onClick={()=>setAction(null)}>Voltar</button><button className="btn primary" onClick={()=>{try{changeAppointment(action.id,action.status);notify('Status atualizado.')}catch(e){notify(errorMessage(e),true)}setAction(null)}}>Confirmar</button></div></Modal>}
 </>
}
