import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Eye } from 'lucide-react'
import { useDatabase } from '../hooks/useDatabase'
import { Editor, type Field } from '../components/Editor'
import { Badge, Empty, Modal, SearchBox, errorMessage, type NoticeFn } from '../components/ui'
import { saveRow, removeRow } from '../services/domain'
import { apiListTutores, apiCreateTutor, apiUpdateTutor } from '../services/tutoresApi'
import { apiListAnimais, apiCreateAnimal, apiUpdateAnimal } from '../services/animaisApi'
import { apiListEspecies, apiListRacas } from '../services/catalogoApi'
import { date, money, normalize } from '../utils/format'
import type { Database } from '../types'
type Registry = 'tutores'|'animais'|'especies'|'racas'|'catalogo'|'veterinarios'
type Row = {id:string; createdAt:string; [key:string]:unknown}
const opt=(rows:{id:string;nome:string}[])=>rows.map(r=>({value:r.id,label:r.nome}))
const text=(key:string,label:string,required=false,full=false):Field=>({key,label,required,full})
export function registryFields(table:Registry,db:Database):Field[] {
 switch(table) {
 case 'tutores': return [text('nome','Nome completo',true,true),{...text('cpf','CPF'),mask:'cpf'},{...text('telefone','Telefone'),mask:'phone'}, {...text('email','E-mail',false,true),type:'email'},text('endereco','Endereco'),text('cidade','Cidade'),{key:'observacoes',label:'Observacoes',type:'textarea',full:true}]
 case 'animais': return [text('nome','Nome do animal',true,true),{key:'tutorId',label:'Tutor responsavel',type:'select',required:true,options:opt(db.tutores)}, {key:'especieId',label:'Especie',type:'select',required:true,options:opt(db.especies.filter(x=>x.ativo))}, {key:'racaId',label:'Raca',type:'select',options:opt(db.racas.filter(x=>x.ativo))},{key:'sexo',label:'Sexo',type:'select',required:true,options:[{value:'macho',label:'Macho'},{value:'femea',label:'Femea'},{value:'nao_informado',label:'Nao informado'}]}, {key:'nascimento',label:'Nascimento',type:'date'},{key:'peso',label:'Peso (kg)',type:'number',min:0},text('cor','Cor'),text('alergias','Alergias conhecidas',false,true),{key:'observacoes',label:'Observacoes',type:'textarea',full:true}]
 case 'especies': return [text('nome','Nome',true,true),{key:'ativo',label:'Ativo',type:'checkbox'}]
 case 'racas': return [text('nome','Nome',true),{key:'especieId',label:'Especie',type:'select',required:true,options:opt(db.especies)}, {key:'ativo',label:'Ativo',type:'checkbox'}]
 case 'catalogo': return [text('nome','Nome',true,true),text('categoria','Categoria'),{key:'tipo',label:'Tipo',type:'select',required:true,options:[{value:'servico',label:'Servico'},{value:'produto',label:'Produto'}]}, {key:'preco',label:'Preco (R$)',type:'number',required:true,min:0},{key:'duracao',label:'Duracao em minutos (servico)',type:'number',min:0}, {key:'descricao',label:'Descricao',type:'textarea',full:true},{key:'ativo',label:'Ativo',type:'checkbox'}]
 case 'veterinarios': return [text('nome','Nome do veterinario',true,true)]
 }
}
const names:Record<Registry,string>={tutores:'tutor',animais:'animal',especies:'especie',racas:'raca',catalogo:'item',veterinarios:'veterinario'}
const titles:Record<Registry,string>={tutores:'Tutores',animais:'Animais',especies:'Especies',racas:'Racas',catalogo:'Servicos e produtos',veterinarios:'Veterinarios'}

function mapTutor(r:any):Row { return { id:String(r.id), createdAt:r.created_at||'', nome:r.nome||'', cpf:r.cpf||'', telefone:r.telefone||'', email:r.email||'', endereco:r.endereco||'', cidade:r.cidade||'', observacoes:r.observacoes||'' } }
function mapAnimal(r:any):Row { return { id:String(r.id), createdAt:r.created_at||'', nome:r.nome||'', tutorId:String(r.tutor_id||''), especieId:String(r.especie_id||''), racaId:r.raca_id?String(r.raca_id):'', sexo:r.sexo||'nao_informado', nascimento:r.nascimento||'', peso:r.peso??0, cor:r.cor||'', alergias:r.alergias||'', observacoes:r.observacoes||'' } }

export function RegistryPage({table,notify,openAnimal,tutorScopeId}:{table:Registry;notify:NoticeFn;openAnimal?:(id:string)=>void;tutorScopeId?:string}) {
 const db=useDatabase()
 const [search,setSearch]=useState(''),[filter,setFilter]=useState(''),[editing,setEditing]=useState<Row|null|undefined>(undefined),[detail,setDetail]=useState<Row|null>(null),[deleting,setDeleting]=useState<Row|null>(null),[page,setPage]=useState(0)
 const [apiRows,setApiRows]=useState<Row[]>([])
 const [tutorOptions,setTutorOptions]=useState<{id:string;nome:string}[]>([])
 const [especieOptions,setEspecieOptions]=useState<{id:string;nome:string}[]>([])
 const [racaOptions,setRacaOptions]=useState<{id:string;nome:string;especieId:string}[]>([])
 const [loading,setLoading]=useState(false)
 const readOnly = !!tutorScopeId
 const useApi = table==='tutores' || table==='animais'

 async function load(){
  if(!useApi) return
  try { setLoading(true)
    if(table==='tutores') setApiRows((await apiListTutores()).map(mapTutor))
    if(table==='animais') {
      const [as, ts, es, rs] = await Promise.all([apiListAnimais(), apiListTutores(), apiListEspecies(), apiListRacas()])
      setApiRows(as.map(mapAnimal))
      setTutorOptions(ts.map((t:any)=>({id:String(t.id), nome:t.nome})))
      setEspecieOptions(es.map((e:any)=>({id:String(e.id), nome:e.nome})))
      setRacaOptions(rs.map((r:any)=>({id:String(r.id), nome:r.nome, especieId:String(r.especie_id)})))
    }
  } catch(e){ notify(errorMessage(e), true) } finally { setLoading(false) }
 }
 useEffect(()=>{ void load() },[table])

 // enrich db refs for animal selects using API tutors when available
 const dbForFields: Database = { ...db, tutores: (table==='animais' && tutorOptions.length ? tutorOptions as any : db.tutores), especies: (table==='animais' && especieOptions.length ? especieOptions as any : db.especies), racas: (table==='animais' && racaOptions.length ? racaOptions as any : db.racas) } as Database
 const fields=registryFields(table,dbForFields)
 if(table==='animais') {
  const breed=fields.find(f=>f.key==='racaId')!
  breed.dependsOn='especieId'
  const racasSrc = racaOptions.length ? racaOptions : db.racas as any
  breed.options=racasSrc.map((r:any)=>({value:String(r.id),label:r.nome,group:String(r.especieId || r.especie_id)}))
 }

 const sourceRows = useApi ? apiRows : (db[table] as unknown as Row[])
 const rows=sourceRows.filter(r => !tutorScopeId || r.tutorId === tutorScopeId)
 const filtered=rows.filter(r=>{
  const textMatch=normalize(Object.values(r).join(' ')).includes(normalize(search))
  const digits=search.replace(/\D/g,'')
  const numberMatch=table==='tutores'&&!!digits&&[r.cpf,r.telefone].some(v=>String(v??'').replace(/\D/g,'').includes(digits))
  return (textMatch||numberMatch)&&(!filter||r.especieId===filter)
 })
 const cols:Record<Registry,string[]>={tutores:['nome','telefone','email','cidade'],animais:['nome','tutorId','especieId','racaId'],especies:['nome','ativo'],racas:['nome','especieId','ativo'],catalogo:['nome','tipo','preco','ativo'],veterinarios:['nome']}
 const labels:Record<string,string>={nome:'Nome',telefone:'Telefone',email:'E-mail',cidade:'Cidade',tutorId:'Tutor',especieId:'Especie',racaId:'Raca',ativo:'Status',tipo:'Tipo',preco:'Preco'}

 const display=(key:string,v:unknown):string => {
  const refs:Record<string,{id:string;nome:string}[]>={
    tutorId: (tutorOptions.length ? tutorOptions : db.tutores as any),
    especieId: (especieOptions.length ? especieOptions : db.especies as any),
    racaId: (racaOptions.length ? racaOptions as any : db.racas as any)
  }
  if(refs[key])return refs[key].find(x=>String(x.id)===String(v))?.nome??(v?String(v):'-')
  if(key==='preco')return money(Number(v))
  if(key==='createdAt'||key==='nascimento')return v?date(String(v)):'-'
  if(typeof v==='boolean')return v?'Ativo':'Inativo'
  return String(v||'-')
 }

 const save=async (v:Record<string,unknown>)=>{
  if(table==='tutores'){
    const payload = { nome:v.nome, email:v.email||null, telefone:v.telefone||null, cpf:v.cpf||null, endereco:v.endereco||null, cidade:v.cidade||null, observacoes:v.observacoes||null }
    if(editing) await apiUpdateTutor(editing.id, payload); else await apiCreateTutor(payload)
    await load(); notify(editing?'Alteracao salva.':'Cadastro realizado com sucesso.'); return
  }
  if(table==='animais'){
    const racasSrc = racaOptions.length ? racaOptions : (db.racas as any)
    if(v.racaId && !racasSrc.some((r:any)=>String(r.id)===String(v.racaId) && String(r.especieId||r.especie_id)===String(v.especieId))) throw new Error('Selecione uma raca da especie informada.')
    const payload:any = { tutor_id:Number(v.tutorId), especie_id:Number(v.especieId), raca_id:v.racaId?Number(v.racaId):null, nome:v.nome, sexo:v.sexo, nascimento:v.nascimento||null, peso_kg:v.peso?Number(v.peso):null, cor:v.cor||null, alergias:v.alergias||null, observacoes:v.observacoes||null }
    if(editing) await apiUpdateAnimal(editing.id, payload); else await apiCreateAnimal(payload)
    await load(); notify(editing?'Alteracao salva.':'Cadastro realizado com sucesso.'); return
  }
  // fallback local (especies/racas/catalogo/veterinarios)
  saveRow(table as any, v as never, editing?.id); notify(editing?'Alteracao salva.':'Cadastro realizado com sucesso.')
 }

 return <><div className="page-heading"><div><div className="eyebrow">CADASTROS</div><h1>{readOnly && table==='animais' ? 'Meus animais' : titles[table]}</h1><p>{readOnly ? 'Consulte os animais vinculados ao seu cadastro.' : `Consulte e gerencie os registros de ${titles[table].toLowerCase()}.`}</p></div>{!readOnly && <button className="btn primary" onClick={()=>setEditing(null)}><Plus size={18}/> Cadastrar {names[table]}</button>}</div>
 <section className="panel"><div className="table-toolbar"><SearchBox value={search} onChange={s=>{setSearch(s);setPage(0)}} placeholder="Buscar registros..."/>{table==='animais'&&<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0)}}><option value="">Todas as especies</option>{opt(db.especies).map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>}<span className="count">{loading?'Carregando...':`${filtered.length} registros`}</span></div>
 {filtered.length?<div className="table-scroll"><table><thead><tr>{cols[table].map(c=><th key={c}>{labels[c]??c}</th>)}<th>Acoes</th></tr></thead><tbody>{filtered.slice(page*12,page*12+12).map(r=><tr key={r.id}>{cols[table].map((c,i)=><td key={c} className={i===0?'strong':''}>{c==='ativo'?<Badge value={r[c]?'ativo':'inativo'}/>:c==='tipo'?<Badge value={String(r[c])}/>:display(c,r[c])}</td>)}<td><div className="row-actions"><button className="icon-btn" title="Visualizar" onClick={()=>setDetail(r)}><Eye size={17}/></button>{!readOnly && !useApi && <><button className="icon-btn" title="Editar" onClick={()=>setEditing(r)}><Pencil size={17}/></button><button className="icon-btn danger" title="Excluir" onClick={()=>setDeleting(r)}><Trash2 size={17}/></button></>}{!readOnly && useApi && <><button className="icon-btn" title="Editar" onClick={()=>setEditing(r)}><Pencil size={17}/></button></>}</div></td></tr>)}</tbody></table></div>:<Empty/>}
 {filtered.length>12&&<div className="pagination"><button className="btn secondary" disabled={!page} onClick={()=>setPage(p=>p-1)}>Anterior</button><span>{page+1} / {Math.ceil(filtered.length/12)}</span><button className="btn secondary" disabled={(page+1)*12>=filtered.length} onClick={()=>setPage(p=>p+1)}>Proxima</button></div>}</section>
 {editing!==undefined&&!readOnly&&<Editor title={(editing?'Editar ':'Cadastrar ')+names[table]} fields={fields} initial={editing?{...editing,peso:editing.peso??0}:{...defaults(fields),...(table==='catalogo'?{duracao:db.config.duracao}:{})}} onSave={async (v)=>{ await save(v) }} onClose={()=>setEditing(undefined)}/>}
 {detail&&<Modal title={'Detalhes de '+names[table]} description={String(detail.nome)} onClose={()=>setDetail(null)}><div className="detail-grid">{fields.map(f=><div key={f.key}><small>{f.label}</small><strong>{display(f.key,detail[f.key])}</strong></div>)}<div><small>Cadastro</small><strong>{date(String(detail.createdAt))}</strong></div></div>{table==='animais'&&openAnimal&&<div className="modal-actions"><button className="btn secondary" onClick={()=>{openAnimal(detail.id);setDetail(null)}}>Consultar historico</button></div>}</Modal>}
 {deleting&&!readOnly&&!useApi&&<Modal title="Confirmar exclusao" description={'Excluir '+String(deleting.nome)+'? Esta acao nao pode ser desfeita.'} onClose={()=>setDeleting(null)}><div className="modal-actions"><button className="btn secondary" onClick={()=>setDeleting(null)}>Cancelar</button><button className="btn destructive" onClick={()=>{try{removeRow(table,deleting.id);setDeleting(null);setPage(0);notify('Registro excluido.')}catch(e){notify(errorMessage(e),true);setDeleting(null)}}}>Excluir</button></div></Modal>}
 </>
}
function defaults(fields:Field[]) {return Object.fromEntries(fields.map(f=>[f.key,f.type==='checkbox'?true:f.type==='number'?0:'']))}