import { useState } from 'react'
import { ClipboardList, Eye, X } from 'lucide-react'
import { useDatabase } from '../hooks/useDatabase'
import { Badge, Empty, Pagination, SearchBox, type NoticeFn } from '../components/ui'
import { Editor } from '../components/Editor'
import { cancelPayment, paidVisit, totalVisit } from '../services/domain'
import { date, money, normalize } from '../utils/format'
export function Records({openVisit,animalId}:{openVisit:(id:string)=>void;animalId?:string}) {
 const db=useDatabase(),[search,setSearch]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState(''),[page,setPage]=useState(0)
 const rows=db.prontuarios.filter(p=>(!animalId||p.animalId===animalId)&&(!from||p.data>=from)&&(!to||p.data<=to)&&normalize(db.animais.find(a=>a.id===p.animalId)?.nome??'').includes(normalize(search))).sort((a,b)=>b.data.localeCompare(a.data))
 const currentPage=Math.min(page,Math.max(0,Math.ceil(rows.length/12)-1))
 return <><div className="page-heading"><div><div className="eyebrow">ROTINA CLÍNICA</div><h1>Prontuários</h1><p>Histórico clínico dos pacientes, organizado por data.</p></div></div><section className="panel"><div className="table-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Buscar animal..."/><input type="date" value={from} onChange={e=>setFrom(e.target.value)} aria-label="Data inicial"/><input type="date" value={to} onChange={e=>setTo(e.target.value)} aria-label="Data final"/></div>
 {rows.length?<div className="table-scroll"><table><thead><tr><th>Animal</th><th>Data</th><th>Queixa</th><th>Diagnóstico</th><th></th></tr></thead><tbody>{rows.slice(currentPage*12,currentPage*12+12).map(p=><tr key={p.id}><td className="strong">{db.animais.find(a=>a.id===p.animalId)?.nome}</td><td>{date(p.data)}</td><td>{p.queixa||'—'}</td><td>{p.diagnostico||'—'}</td><td><button className="btn secondary" onClick={()=>openVisit(p.atendimentoId)}><ClipboardList size={16}/> Abrir</button></td></tr>)}</tbody></table></div>:<Empty title="Nenhum prontuário" text="Registre informações clínicas dentro de um atendimento."/>}<Pagination page={currentPage} total={rows.length} onChange={setPage}/></section></>
}
export function Finance({notify,openVisit}:{notify:NoticeFn;openVisit:(id:string)=>void}) {
 const db=useDatabase(),[from,setFrom]=useState(''),[to,setTo]=useState(''),[cancel,setCancel]=useState('')
 const payments=db.pagamentos.filter(p=>(!from||date(p.data,'yyyy-MM-dd')>=from)&&(!to||date(p.data,'yyyy-MM-dd')<=to)).sort((a,b)=>b.data.localeCompare(a.data))
 const visits=db.atendimentos.filter(v=>(!from||date(v.inicio,'yyyy-MM-dd')>=from)&&(!to||date(v.inicio,'yyyy-MM-dd')<=to))
 const received=payments.filter(p=>p.status==='pago').reduce((s,p)=>s+p.valor,0)
 const balance=visits.reduce((s,v)=>s+Math.max(0,totalVisit(db,v.id)-paidVisit(db,v.id)),0)
 return <><div className="page-heading"><div><div className="eyebrow">GESTÃO</div><h1>Financeiro</h1><p>Controle pagamentos e valores em aberto por atendimento.</p></div></div>
 <div className="metrics two"><div className="metric-card"><div className="metric-label">Recebido no período</div><div className="metric-value">{money(received)}</div></div><div className="metric-card"><div className="metric-label">Saldo dos atendimentos</div><div className="metric-value">{money(balance)}</div></div></div>
 <section className="panel"><div className="table-toolbar"><h2>Pagamentos</h2><input type="date" value={from} onChange={e=>setFrom(e.target.value)} aria-label="Data inicial"/><input type="date" value={to} onChange={e=>setTo(e.target.value)} aria-label="Data final"/></div>
 {payments.length?<div className="table-scroll"><table><thead><tr><th>Animal</th><th>Data</th><th>Forma</th><th>Valor</th><th>Status</th><th></th></tr></thead><tbody>{payments.map(p=>{const v=db.atendimentos.find(x=>x.id===p.atendimentoId);return <tr key={p.id}><td>{db.animais.find(a=>a.id===v?.animalId)?.nome}</td><td>{date(p.data)}</td><td>{p.forma}</td><td className="strong">{money(p.valor)}</td><td><Badge value={p.status}/></td><td><div className="row-actions"><button className="icon-btn" title="Abrir atendimento" onClick={()=>openVisit(p.atendimentoId)}><Eye size={17}/></button>{p.status==='pago'&&<button className="icon-btn danger" title="Cancelar pagamento" onClick={()=>setCancel(p.id)}><X size={17}/></button>}</div></td></tr>})}</tbody></table></div>:<Empty/>}</section>
 <section className="panel spaced"><div className="panel-heading"><h2>Valores em aberto</h2></div>{visits.filter(v=>totalVisit(db,v.id)>paidVisit(db,v.id)).map(v=><div className="line-item" key={v.id}><span>{db.animais.find(a=>a.id===v.animalId)?.nome} · {date(v.inicio)}</span><button className="btn secondary" onClick={()=>openVisit(v.id)}>{money(totalVisit(db,v.id)-paidVisit(db,v.id))} · Abrir</button></div>)}{balance===0&&<Empty title="Sem valores em aberto" text="Os saldos pendentes aparecerão aqui."/>}</section>
 {cancel&&<Editor title="Cancelar pagamento" description="O registro será preservado com a justificativa." fields={[{key:'reason',label:'Justificativa',type:'textarea',required:true,full:true}]} initial={{reason:''}} onClose={()=>setCancel('')} onSave={v=>{cancelPayment(cancel,v.reason);notify('Pagamento cancelado.')}}/>}</>
}

