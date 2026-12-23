import { useState } from 'react'
import { Plus, Pencil, Trash2, Eye } from 'lucide-react'
import { useDatabase } from '../hooks/useDatabase'
import { Editor, type Field } from '../components/Editor'
import { Badge, Empty, Modal, SearchBox, errorMessage, type NoticeFn } from '../components/ui'
import { saveRow, removeRow } from '../services/domain'
import { date, money, normalize } from '../utils/format'
import type { Database } from '../types'
type Registry = 'tutores'|'animais'|'especies'|'racas'|'catalogo'|'veterinarios'
type Row = {id:string; createdAt:string; [key:string]:unknown}
const opt=(rows:{id:string;nome:string}[])=>rows.map(r=>({value:r.id,label:r.nome}))
const text=(key:string,label:string,required=false,full=false):Field=>({key,label,required,full})
export function registryFields(table:Registry,db:Database):Field[] {
 switch(table) {
 case 'tutores': return [text('nome','Nome completo',true,true),{...text('cpf','CPF'),mask:'cpf'},{...text('telefone','Telefone'),mask:'phone'}, {...text('email','E-mail',false,true),type:'email'},text('endereco','Endereço'),text('cidade','Cidade'),{key:'observacoes',label:'Observações',type:'textarea',full:true}]
 case 'animais': return [text('nome','Nome do animal',true,true),{key:'tutorId',label:'Tutor responsável',type:'select',required:true,options:opt(db.tutores)}, {key:'especieId',label:'Espécie',type:'select',required:true,options:opt(db.especies.filter(x=>x.ativo))}, {key:'racaId',label:'Raça',type:'select',options:opt(db.racas.filter(x=>x.ativo))},{key:'sexo',label:'Sexo',type:'select',required:true,options:[{value:'macho',label:'Macho'},{value:'femea',label:'Fêmea'},{value:'nao_informado',label:'Não informado'}]}, {key:'nascimento',label:'Nascimento',type:'date'},{key:'peso',label:'Peso (kg)',type:'number',min:0},text('cor','Cor'),text('alergias','Alergias conhecidas',false,true),{key:'observacoes',label:'Observações',type:'textarea',full:true}]
 case 'especies': return [text('nome','Nome',true,true),{key:'ativo',label:'Ativo',type:'checkbox'}]
 case 'racas': return [text('nome','Nome',true),{key:'especieId',label:'Espécie',type:'select',required:true,options:opt(db.especies)}, {key:'ativo',label:'Ativo',type:'checkbox'}]
 case 'catalogo': return [text('nome','Nome',true,true),text('categoria','Categoria'),{key:'tipo',label:'Tipo',type:'select',required:true,options:[{value:'servico',label:'Serviço'},{value:'produto',label:'Produto'}]}, {key:'preco',label:'Preço (R$)',type:'number',required:true,min:0},{key:'duracao',label:'Duração em minutos (serviço)',type:'number',min:0}, {key:'descricao',label:'Descrição',type:'textarea',full:true},{key:'ativo',label:'Ativo',type:'checkbox'}]
 case 'veterinarios': return [text('nome','Nome do veterinário',true,true)]
 }
}
const names:Record<Registry,string>={tutores:'tutor',animais:'animal',especies:'espécie',racas:'raça',catalogo:'item',veterinarios:'veterinário'}
const titles:Record<Registry,string>={tutores:'Tutores',animais:'Animais',especies:'Espécies',racas:'Raças',catalogo:'Serviços e produtos',veterinarios:'Veterinários'}
function defaults(fields:Field[]) {return Object.fromEntries(fields.map(f=>[f.key,f.type==='checkbox'?true:f.type==='number'?0:'']))}
function display(db:Database,key:string,v:unknown):string {
 const refs:Record<string,{id:string;nome:string}[]>={tutorId:db.tutores,especieId:db.especies,racaId:db.racas}
 if(refs[key])return refs[key].find(x=>x.id===v)?.nome??'—'
 if(key==='preco')return money(Number(v))
 if(key==='createdAt'||key==='nascimento')return v?date(String(v)):'—'
 if(typeof v==='boolean')return v?'Ativo':'Inativo'
 return String(v||'—')
}
export function RegistryPage({table,notify,openAnimal,tutorScopeId}:{table:Registry;notify:NoticeFn;openAnimal?:(id:string)=>void;tutorScopeId?:string}) {
 const db=useDatabase()
 const [search,setSearch]=useState(''),[filter,setFilter]=useState(''),[editing,setEditing]=useState<Row|null|undefined>(undefined),[detail,setDetail]=useState<Row|null>(null),[deleting,setDeleting]=useState<Row|null>(null),[page,setPage]=useState(0)
 const readOnly = !!tutorScopeId
 const fields=registryFields(table,db)
 if(table==='animais') {
  const breed=fields.find(f=>f.key==='racaId')!
  breed.dependsOn='especieId'
  breed.options=db.racas.filter(r=>r.ativo).map(r=>({value:r.id,label:r.nome,group:r.especieId}))
 }
 const rows=(db[table] as unknown as Row[]).filter(r => !tutorScopeId || r.tutorId === tutorScopeId)
 const filtered=rows.filter(r=>{
  const textMatch=normalize(Object.values(r).join(' ')).includes(normalize(search))
  const digits=search.replace(/\D/g,'')
  const numberMatch=table==='tutores'&&!!digits&&[r.cpf,r.telefone].some(v=>String(v??'').replace(/\D/g,'').includes(digits))
  return (textMatch||numberMatch)&&(!filter||r.especieId===filter)
 })
 const cols:Record<Registry,string[]>={tutores:['nome','telefone','email','cidade'],animais:['nome','tutorId','especieId','racaId'],especies:['nome','ativo'],racas:['nome','especieId','ativo'],catalogo:['nome','tipo','preco','ativo'],veterinarios:['nome']}
 const labels:Record<string,string>={nome:'Nome',telefone:'Telefone',email:'E-mail',cidade:'Cidade',tutorId:'Tutor',especieId:'Espécie',racaId:'Raça',ativo:'Status',tipo:'Tipo',preco:'Preço'}
 const save=(v:Record<string,unknown>)=>{
  if(table==='animais' && v.racaId && !db.racas.some(r=>r.id===v.racaId && r.especieId===v.especieId)) throw new Error('Selecione uma raça da espécie informada.')
  if(table==='animais' && !v.peso)v.peso=null
  if(table==='tutores' && v.cpf && db.tutores.some(t=>t.id!==editing?.id && t.cpf.replace(/\D/g,'')===String(v.cpf).replace(/\D/g,''))) throw new Error('CPF já cadastrado.')
  if(editing && table==='animais' && v.tutorId!==editing.tutorId && (db.agendamentos.some(a=>a.animalId===editing.id)||db.atendimentos.some(a=>a.animalId===editing.id))) throw new Error('O tutor de um animal com histórico não pode ser alterado.')
  saveRow(table,v as never,editing?.id); notify(editing?'Alteração salva.':'Cadastro realizado com sucesso.')
 }
 return <><div className="page-heading"><div><div className="eyebrow">CADASTROS</div><h1>{readOnly && table==='animais' ? 'Meus animais' : titles[table]}</h1><p>{readOnly ? 'Consulte os animais vinculados ao seu cadastro.' : `Consulte e gerencie os registros de ${titles[table].toLowerCase()}.`}</p></div>{!readOnly && <button className="btn primary" onClick={()=>setEditing(null)}><Plus size={18}/> Cadastrar {names[table]}</button>}</div>
 <section className="panel"><div className="table-toolbar"><SearchBox value={search} onChange={s=>{setSearch(s);setPage(0)}} placeholder="Buscar registros..."/>{table==='animais'&&<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0)}}><option value="">Todas as espécies</option>{opt(db.especies).map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>}<span className="count">{filtered.length} registros</span></div>
 {filtered.length?<div className="table-scroll"><table><thead><tr>{cols[table].map(c=><th key={c}>{labels[c]??c}</th>)}<th>Ações</th></tr></thead><tbody>{filtered.slice(page*12,page*12+12).map(r=><tr key={r.id}>{cols[table].map((c,i)=><td key={c} className={i===0?'strong':''}>{c==='ativo'?<Badge value={r[c]?'ativo':'inativo'}/>:c==='tipo'?<Badge value={String(r[c])}/>:display(db,c,r[c])}</td>)}<td><div className="row-actions"><button className="icon-btn" title="Visualizar" onClick={()=>setDetail(r)}><Eye size={17}/></button>{!readOnly && <><button className="icon-btn" title="Editar" onClick={()=>setEditing(r)}><Pencil size={17}/></button><button className="icon-btn danger" title="Excluir" onClick={()=>setDeleting(r)}><Trash2 size={17}/></button></>}</div></td></tr>)}</tbody></table></div>:<Empty/>}
 {filtered.length>12&&<div className="pagination"><button className="btn secondary" disabled={!page} onClick={()=>setPage(p=>p-1)}>Anterior</button><span>{page+1} / {Math.ceil(filtered.length/12)}</span><button className="btn secondary" disabled={(page+1)*12>=filtered.length} onClick={()=>setPage(p=>p+1)}>Próxima</button></div>}</section>
 {editing!==undefined&&!readOnly&&<Editor title={(editing?'Editar ':'Cadastrar ')+names[table]} fields={fields} initial={editing?{...editing,peso:editing.peso??0}:{...defaults(fields),...(table==='catalogo'?{duracao:db.config.duracao}:{})}} onSave={save} onClose={()=>setEditing(undefined)}/>}
 {detail&&<Modal title={'Detalhes de '+names[table]} description={String(detail.nome)} onClose={()=>setDetail(null)}><div className="detail-grid">{fields.map(f=><div key={f.key}><small>{f.label}</small><strong>{display(db,f.key,detail[f.key])}</strong></div>)}<div><small>Cadastro</small><strong>{date(String(detail.createdAt))}</strong></div></div>{table==='animais'&&openAnimal&&<div className="modal-actions"><button className="btn secondary" onClick={()=>{openAnimal(detail.id);setDetail(null)}}>Consultar histórico</button></div>}</Modal>}
 {deleting&&!readOnly&&<Modal title="Confirmar exclusão" description={'Excluir '+String(deleting.nome)+'? Esta ação não pode ser desfeita.'} onClose={()=>setDeleting(null)}><div className="modal-actions"><button className="btn secondary" onClick={()=>setDeleting(null)}>Cancelar</button><button className="btn destructive" onClick={()=>{try{removeRow(table,deleting.id);setDeleting(null);setPage(0);notify('Registro excluído.')}catch(e){notify(errorMessage(e),true);setDeleting(null)}}}>Excluir</button></div></Modal>}
 </>
}
