import { useState } from 'react'
import { addDays, addMonths, startOfWeek, startOfMonth, endOfMonth, endOfWeek, eachDayOfInterval, format, isSameMonth, subDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { useDatabase } from '../hooks/useDatabase'
import { Badge, Empty, errorMessage, type NoticeFn, Modal } from '../components/ui'
import { Editor } from '../components/Editor'
import { commit } from '../services/storage'
import { base } from '../types'
import { date } from '../utils/format'
import { getAvailability } from '../services/domain'
export function Calendar({notify}:{notify:NoticeFn}) {
 const db=useDatabase(),[cursor,setCursor]=useState(new Date()),[view,setView]=useState<'dia'|'semana'|'mes'>('semana'),[block,setBlock]=useState(false),[selected,setSelected]=useState('')
 const days=view==='dia'?[cursor]:view==='semana'?eachDayOfInterval({start:startOfWeek(cursor,{weekStartsOn:1}),end:endOfWeek(cursor,{weekStartsOn:1})}):eachDayOfInterval({start:startOfWeek(startOfMonth(cursor),{weekStartsOn:1}),end:endOfWeek(endOfMonth(cursor),{weekStartsOn:1})})
 const move=(dir:number)=>setCursor(d=>view==='mes'?addMonths(d,dir):addDays(d,dir*(view==='semana'?7:1)))
 return <><div className="page-heading"><div><div className="eyebrow">ROTINA CLÍNICA</div><h1>Agenda</h1><p>Visualize consultas, disponibilidade e bloqueios.</p></div><button className="btn primary" onClick={()=>setBlock(true)}><Plus size={18}/> Bloquear horário</button></div>
 <section className="panel"><div className="calendar-toolbar"><div className="row-actions"><button className="icon-btn" onClick={()=>move(-1)} aria-label="Anterior"><ChevronLeft size={19}/></button><button className="icon-btn" onClick={()=>move(1)} aria-label="Próximo"><ChevronRight size={19}/></button><button className="btn secondary" onClick={()=>setCursor(new Date())}>Hoje</button></div><h2>{format(cursor,'MMMM yyyy',{locale:ptBR})}</h2><div className="segmented">{(['dia','semana','mes'] as const).map(v=><button key={v} className={v===view?'selected':''} onClick={()=>setView(v)}>{v==='mes'?'Mês':v==='dia'?'Dia':'Semana'}</button>)}</div></div>
 <div className={'calendar-grid '+(view==='dia'?'calendar-day':'')}>{days.map(d=>{
 const key=format(d,'yyyy-MM-dd')
 const apps=db.agendamentos.filter(a=>date(a.inicio,'yyyy-MM-dd')===key&&['pendente','confirmado','concluido'].includes(a.status)).sort((a,b)=>a.inicio.localeCompare(b.inicio))
 const blocks=db.bloqueios.filter(b=>date(b.inicio,'yyyy-MM-dd')===key)
 const hours=db.horarios.filter(h=>h.dia===d.getDay())
 const visits=db.atendimentos.filter(v=>v.tipo==='avulso'&&date(v.inicio,'yyyy-MM-dd')===key)
 const slots=view==='mes'?[]:hours.flatMap(h=>{
  const [sh,sm]=h.inicio.split(':').map(Number),[eh,em]=h.fim.split(':').map(Number)
  const available:string[]=[]
  for(let m=sh*60+sm;m+db.config.duracao<=eh*60+em;m+=Math.max(1,db.config.duracao)){
   const time=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
   if(getAvailability(key+'T'+time,db.config.duracao,h.veterinarioId))available.push(time)
  }
  return available
 })
 return <div className={'calendar-cell '+(view==='mes'&&!isSameMonth(d,cursor)?'muted-cell':'')} key={key}><button className={'calendar-date '+(key===format(new Date(),'yyyy-MM-dd')?'today':'')} onClick={()=>{setCursor(d);setView('dia')}}>{format(d,view==='mes'?'d':'EEE dd',{locale:ptBR})}</button>
 {view!=='mes'&&<small className="hours-label">{hours.map(h=>h.inicio+'–'+h.fim).join(' / ')||'Fechado'}</small>}
 {apps.map(a=><button className={'calendar-event '+a.status} key={a.id} onClick={()=>setSelected(a.id)}>{date(a.inicio,'HH:mm')} · {db.animais.find(x=>x.id===a.animalId)?.nome}</button>)}
 {blocks.map(b=><div className="calendar-event blocked" key={b.id}>{date(b.inicio,'HH:mm')} · {b.motivo}</div>)}
 {visits.map(v=><div className="calendar-event" key={v.id}>{date(v.inicio,'HH:mm')} · Avulso · {db.animais.find(a=>a.id===v.animalId)?.nome}</div>)}
 {slots.length>0&&<div className="available-slots">{view==='dia'?'Disponíveis: '+slots.join(' · '):slots.length+' horários livres'}</div>}</div>
 })}</div></section>
 <section className="panel spaced"><div className="panel-heading"><h2>Bloqueios cadastrados</h2></div>{db.bloqueios.length?db.bloqueios.map(b=><div className="line-item" key={b.id}><span>{b.motivo} · {date(b.inicio,'dd/MM HH:mm')} – {date(b.fim,'dd/MM HH:mm')}</span><button className="icon-btn danger" title="Remover bloqueio" onClick={()=>{if(window.confirm('Remover este bloqueio?')){try{commit(d=>{d.bloqueios=d.bloqueios.filter(x=>x.id!==b.id)});notify('Bloqueio removido.')}catch(e){notify(errorMessage(e),true)}}}}><Trash2 size={17}/></button></div>):<Empty title="Nenhum bloqueio" text="Bloqueios de agenda aparecerão aqui."/>}</section>
 {block&&<Editor title="Bloquear horário" fields={[{key:'vet',label:'Veterinário',type:'select',required:true,options:db.veterinarios.map(v=>({value:v.id,label:v.nome}))},{key:'inicio',label:'Início',type:'datetime-local',required:true},{key:'fim',label:'Fim',type:'datetime-local',required:true},{key:'motivo',label:'Motivo',required:true,full:true}]} initial={{vet:db.veterinarios[0]?.id??'',inicio:'',fim:'',motivo:''}} onClose={()=>setBlock(false)} onSave={v=>{if(new Date(v.fim)<=new Date(v.inicio))throw new Error('O fim deve ser posterior ao início.');commit(d=>{if(d.agendamentos.some(a=>a.veterinarioId===v.vet&&a.status==='confirmado'&&new Date(v.inicio)<new Date(new Date(a.inicio).getTime()+a.duracao*60000)&&new Date(v.fim)>new Date(a.inicio)))throw new Error('Há uma consulta confirmada neste intervalo.');d.bloqueios.push({...base(),veterinarioId:v.vet,inicio:new Date(v.inicio).toISOString(),fim:new Date(v.fim).toISOString(),motivo:v.motivo})});notify('Bloqueio criado.')}}/>}
 {selected&&(()=>{const a=db.agendamentos.find(x=>x.id===selected);return a?<Modal title="Detalhes do agendamento" onClose={()=>setSelected('')}><div className="detail-grid"><div><small>Animal</small><strong>{db.animais.find(x=>x.id===a.animalId)?.nome}</strong></div><div><small>Data</small><strong>{date(a.inicio,'dd/MM/yyyy HH:mm')}</strong></div><div><small>Serviço</small><strong>{db.catalogo.find(x=>x.id===a.servicoId)?.nome}</strong></div><div><small>Status</small><Badge value={a.status}/></div><div><small>Motivo</small><strong>{a.motivo}</strong></div></div></Modal>:null})()}
 </>
}

