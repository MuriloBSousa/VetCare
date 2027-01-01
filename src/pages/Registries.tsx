import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Eye } from 'lucide-react'
import { useDatabase } from '../hooks/useDatabase'
import { useAuth } from '../hooks/useAuth'
import { Editor, type Field } from '../components/Editor'
import { Badge, Empty, Modal, SearchBox, errorMessage, type NoticeFn } from '../components/ui'
import { apiListTutores, apiCreateTutor, apiUpdateTutor } from '../services/tutoresApi'
import { apiListAnimais, apiCreateAnimal, apiUpdateAnimal } from '../services/animaisApi'
import { apiListEspecies, apiCreateEspecie, apiUpdateEspecie, apiListRacas, apiCreateRaca, apiUpdateRaca, apiListServicos, apiCreateServico, apiUpdateServico, apiListVeterinarios, apiCreateVeterinario, apiUpdateVeterinario } from '../services/catalogoApi'
import { date, money, normalize } from '../utils/format'
import type { Database } from '../types'

type Registry = 'tutores'|'animais'|'especies'|'racas'|'catálogo'|'veterinarios'
type Row = {id:string; createdAt:string; [key:string]:unknown}
const opt=(rows:{id:string;nome:string}[])=>rows.map(r=>({value:r.id,label:r.nome}))
const text=(key:string,label:string,required=false,full=false):Field=>({key,label,required,full})
export function registryFields(table:Registry,db:Database):Field[] {
 switch(table) {
 case 'tutores': return [text('nome','Nome completo',true,true),{...text('cpf','CPF'),mask:'cpf'},{...text('telefone','Telefone'),mask:'phone'}, {...text('email','E-mail',false,true),type:'email'},text('endereco','Endereço'),text('cidade','Cidade'),{key:'observacoes',label:'Observacoes',type:'textarea',full:true}]
 case 'animais': return [text('nome','Nome do animal',true,true),{key:'tutorId',label:'Tutor responsavel',type:'select',required:true,options:opt(db.tutores)}, {key:'especieId',label:'Espécie',type:'select',required:true,options:opt(db.especies.filter(x=>x.ativo))}, {key:'racaId',label:'Raça',type:'select',options:opt(db.racas.filter(x=>x.ativo))},{key:'sexo',label:'Sexo',type:'select',required:true,options:[{value:'macho',label:'Macho'},{value:'femea',label:'Femea'},{value:'nao_informado',label:'Não informado'}]}, {key:'nascimento',label:'Nascimento',type:'date'},{key:'peso',label:'Peso (kg)',type:'number',min:0},text('cor','Cor'),text('alergias','Alergias conhecidas',false,true),{key:'observacoes',label:'Observacoes',type:'textarea',full:true}]
 case 'especies': return [text('nome','Nome',true,true),{key:'ativo',label:'Ativo',type:'checkbox'}]
 case 'racas': return [text('nome','Nome',true),{key:'especieId',label:'Espécie',type:'select',required:true,options:opt(db.especies)}, {key:'ativo',label:'Ativo',type:'checkbox'}]
 case 'catálogo': return [text('nome','Nome',true,true),text('categoria','Categoria'),{key:'tipo',label:'Tipo',type:'select',required:true,options:[{value:'servico',label:'Serviço'},{value:'produto',label:'Produto'}]}, {key:'preco',label:'Preço (R$)',type:'number',required:true,min:0},{key:'duracao',label:'Duracao em minutos (servico)',type:'number',min:0}, {key:'descricao',label:'Descrição',type:'textarea',full:true},{key:'ativo',label:'Ativo',type:'checkbox'}]
 case 'veterinarios': return [text('nome','Nome do veterinario',true,true),text('crmv','CRMV',true),text('especialidade','Especialidade'),{...text('telefone','Telefone'),mask:'phone'},{...text('email','E-mail'),type:'email'},{key:'ativo',label:'Ativo',type:'checkbox'}]
 }
}
const names:Record<Registry,string>={tutores:'tutor',animais:'animal',especies:'especie',racas:'raca',catálogo:'item',veterinarios:'veterinario'}
const titles:Record<Registry,string>={tutores:'Tutores',animais:'Animais',especies:'Espécies',racas:'Raças',catálogo:'Serviços e produtos',veterinarios:'Veterinários'}

function mapTutor(r:any):Row { return { id:String(r.id), createdAt:r.created_at||'', nome:r.nome||'', cpf:r.cpf||'', telefone:r.telefone||'', email:r.email||'', endereco:r.endereco||'', cidade:r.cidade||'', observacoes:r.observacoes||'' } }
function mapAnimal(r:any):Row { return { id:String(r.id), createdAt:r.created_at||'', nome:r.nome||'', tutorId:String(r.tutor_id||''), especieId:String(r.especie_id||''), racaId:r.raca_id?String(r.raca_id):'', sexo:r.sexo||'nao_informado', nascimento:r.nascimento||'', peso:r.peso_kg??r.peso??0, cor:r.cor||'', alergias:r.alergias||'', observacoes:r.observacoes||'' } }
function mapEspécie(r:any):Row { return { id:String(r.id), createdAt:r.created_at||'', nome:r.nome||'', ativo: !!r.ativo } }
function mapRaça(r:any):Row { return { id:String(r.id), createdAt:r.created_at||'', nome:r.nome||'', especieId:String(r.especie_id||''), ativo: !!r.ativo } }
function mapServiço(r:any):Row { return { id:String(r.id), createdAt:r.created_at||'', nome:r.nome||'', categoria:r.categoria||'', tipo:r.tipo||'servico', preco:Number(r.preco||0), duracao:r.duracao_minutos??'', descricao:r.descricao||'', ativo: !!r.ativo } }
function mapVet(r:any):Row { return { id:String(r.id), createdAt:r.created_at||'', nome:r.nome||'', crmv:r.crmv||'', especialidade:r.especialidade||'', telefone:r.telefone||'', email:r.email||r.usuario_email||'', ativo: !!r.ativo, usuario_id:r.usuario_id?String(r.usuario_id):'' } }

export function RegistryPage({table,notify,openAnimal,tutorScopeId}:{table:Registry;notify:NoticeFn;openAnimal?:(id:string)=>void;tutorScopeId?:string}) {
 const db=useDatabase()
 const authUser = useAuth() as any
 const effectiveTutorScopeId = tutorScopeId || (authUser?.perfil === 'tutor' ? String(authUser.id || 'self') : undefined)
 const [search,setSearch]=useState(''),[filter,setFilter]=useState(''),[editing,setEditing]=useState<Row|null|undefined>(undefined),[detail,setDetail]=useState<Row|null>(null),[deleting]=useState<Row|null>(null),[page,setPage]=useState(0)
 const [apiRows,setApiRows]=useState<Row[]>([])
 const [tutorOptions,setTutorOptions]=useState<{id:string;nome:string}[]>([])
 const [especieOptions,setEspécieOptions]=useState<{id:string;nome:string}[]>([])
 const [racaOptions,setRaçaOptions]=useState<{id:string;nome:string;especieId:string}[]>([])
 const [loading,setLoading]=useState(false)
 const readOnly = !!effectiveTutorScopeId && table !== 'animais'
 const useApi = true // migrated: all registries use API

 async function load(){
  try { setLoading(true)
    if(table==='tutores') setApiRows((await apiListTutores()).map(mapTutor))
    if(table==='animais') {
      const [as, ts, es, rs] = await Promise.all([apiListAnimais(), apiListTutores(), apiListEspecies(), apiListRacas()])
      setApiRows(as.map(mapAnimal))
      setTutorOptions(ts.map((t:any)=>({id:String(t.id), nome:t.nome})))
      setEspécieOptions(es.map((e:any)=>({id:String(e.id), nome:e.nome})))
      setRaçaOptions(rs.map((r:any)=>({id:String(r.id), nome:r.nome, especieId:String(r.especie_id)})))
    }
    if(table==='especies') setApiRows((await apiListEspecies()).map(mapEspécie))
    if(table==='racas') {
      const [rs, es] = await Promise.all([apiListRacas(), apiListEspecies()])
      setApiRows(rs.map(mapRaça))
      setEspécieOptions(es.map((e:any)=>({id:String(e.id), nome:e.nome})))
    }
    if(table==='catálogo') setApiRows((await apiListServicos()).map(mapServiço))
    if(table==='veterinarios') setApiRows((await apiListVeterinarios()).map(mapVet))
  } catch(e){ notify(errorMessage(e), true) } finally { setLoading(false) }
 }
 useEffect(()=>{ void load() },[table])

 const dbForFields: Database = { ...db,
  tutores: (tutorOptions.length ? tutorOptions.map(t=>({ ...t, ativo:true })) as any : db.tutores),
  especies: (especieOptions.length ? especieOptions.map(e=>({ ...e, ativo:true })) as any : db.especies),
  racas: (racaOptions.length ? racaOptions.map(r=>({ ...r, ativo:true })) as any : db.racas)
 } as Database
 let fields=registryFields(table,dbForFields)
 if (effectiveTutorScopeId && table==='animais') fields = fields.filter(f=>f.key!=='tutorId')
 if(table==='animais') {
  const espField = fields.find(f=>f.key==='especieId')
  if (espField) {
    const esSrc = especieOptions.length ? especieOptions : (db.especies as any)
    espField.options = esSrc.map((e:any)=>({value:String(e.id),label:e.nome}))
  }
  const breed=fields.find(f=>f.key==='racaId')!
  breed.dependsOn='especieId'
  const racasSrc = racaOptions.length ? racaOptions : (db.racas as any)
  breed.options=racasSrc.map((r:any)=>({value:String(r.id),label:r.nome + (r.especie_nome ? ' ('+r.especie_nome+')' : ''),group:String(r.especieId ?? r.especie_id ?? '')}))
 }
 if(table==='racas') {
  const esp = fields.find(f=>f.key==='especieId')
  if(esp) esp.options = (especieOptions.length ? especieOptions : db.especies as any).map((e:any)=>({value:String(e.id),label:e.nome}))
 }

 const sourceRows = useApi ? apiRows : (db[table] as unknown as Row[])
 const rows=sourceRows.filter(r => !effectiveTutorScopeId || r.tutorId === effectiveTutorScopeId)
 const filtered=rows.filter(r=>{
  const textMatch=normalize(Object.values(r).join(' ')).includes(normalize(search))
  const digits=search.replace(/\D/g,'')
  const numberMatch=table==='tutores'&&!!digits&&[r.cpf,r.telefone].some(v=>String(v??'').replace(/\D/g,'').includes(digits))
  const extraFilter = !filter || (table==='animais' ? r.especieId===filter : table==='racas' ? r.especieId===filter : table==='catálogo' ? r.tipo===filter : table==='veterinarios' ? (filter==='ativo'?!!r.ativo:!r.ativo) : true)
  return (textMatch||numberMatch) && extraFilter
 })
 const cols:Record<Registry,string[]>={tutores:['nome','telefone','email','cidade'],animais:['nome','tutorId','especieId','racaId'],especies:['nome','ativo'],racas:['nome','especieId','ativo'],catálogo:['nome','tipo','preco','ativo'],veterinarios:['nome','crmv','especialidade','ativo']}
 const labels:Record<string,string>={nome:'Nome',telefone:'Telefone',email:'E-mail',cidade:'Cidade',tutorId:'Tutor',especieId:'Espécie',racaId:'Raça',ativo:'Status',tipo:'Tipo',preco:'Preço',crmv:'CRMV',especialidade:'Especialidade'}

 const display=(key:string,v:unknown):string => {
  const refs:Record<string,{id:string;nome:string}[]> = {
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
  } else if(table==='animais'){
    const racasSrc = racaOptions.length ? racaOptions : (db.racas as any)
    if(v.racaId && !racasSrc.some((r:any)=>String(r.id)===String(v.racaId) && String(r.especieId||r.especie_id)===String(v.especieId))) throw new Error('Selecione uma raca da especie informada.')
    const tutorIdValue = effectiveTutorScopeId ? (Number((apiRows[0] as any)?.tutorId) || Number(effectiveTutorScopeId) || 0) : Number(v.tutorId)
    const payload:any = { tutor_id: tutorIdValue, especie_id:Number(v.especieId), raca_id:v.racaId?Number(v.racaId):null, nome:v.nome, sexo:v.sexo, nascimento:v.nascimento||null, peso_kg:v.peso?Number(v.peso):null, cor:v.cor||null, alergias:v.alergias||null, observacoes:v.observacoes||null }
    if(editing) await apiUpdateAnimal(editing.id, payload); else await apiCreateAnimal(payload)
  } else if(table==='especies'){
    const payload = { nome:v.nome, ativo: !!v.ativo }
    if(editing) await apiUpdateEspecie(editing.id, payload); else await apiCreateEspecie(payload)
  } else if(table==='racas'){
    const payload = { nome:v.nome, especie_id:Number(v.especieId), ativo: !!v.ativo }
    if(editing) await apiUpdateRaca(editing.id, payload); else await apiCreateRaca(payload)
  } else if(table==='catálogo'){
    const payload:any = { nome:v.nome, categoria:v.categoria||null, tipo:v.tipo, preco:Number(v.preco||0), duracao_minutos: v.tipo==='servico' ? Number(v.duracao||0) : null, descricao:v.descricao||null, ativo: !!v.ativo }
    if(editing) await apiUpdateServico(editing.id, payload); else await apiCreateServico(payload)
  } else if(table==='veterinarios'){
    const payload:any = { nome:v.nome, crmv:v.crmv, especialidade:v.especialidade||null, telefone:v.telefone||null, email:v.email||null, ativo: !!v.ativo }
    if(editing) await apiUpdateVeterinario(editing.id, payload); else await apiCreateVeterinario(payload)
  }
  await load(); notify(editing?'Alteracao salva.':'Cadastro realizado com sucesso.')
 }

 return <><div className="page-heading"><div><div className="eyebrow">CADASTROS</div><h1>{effectiveTutorScopeId && table==='animais' ? 'Meus animais' : titles[table]}</h1><p>{effectiveTutorScopeId && table==='animais' ? 'Cadastre e gerencie os animais vinculados ao seu perfil.' : readOnly ? 'Consulte os animais vinculados ao seu cadastro.' : `Consulte e gerencie os registros de ${titles[table].toLowerCase()} (API).`}</p></div>{!readOnly && <button className="btn primary" onClick={()=>setEditing(null)}><Plus size={18}/> Cadastrar {names[table]}</button>}</div>
 <section className="panel"><div className="table-toolbar"><SearchBox value={search} onChange={s=>{setSearch(s);setPage(0)}} placeholder="Buscar registros..."/>
  {table==='animais'&&<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0)}}><option value="">Todas as especies</option>{(especieOptions.length?especieOptions:db.especies as any).map((o:any)=><option key={o.id} value={String(o.id)}>{o.nome}</option>)}</select>}
  {table==='racas'&&<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0)}}><option value="">Todas as especies</option>{(especieOptions.length?especieOptions:db.especies as any).map((o:any)=><option key={o.id} value={String(o.id)}>{o.nome}</option>)}</select>}
  {table==='catálogo'&&<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0)}}><option value="">Todos os tipos</option><option value="servico">Serviço</option><option value="produto">Produto</option></select>}
  {table==='veterinarios'&&<select value={filter} onChange={e=>{setFilter(e.target.value);setPage(0)}}><option value="">Todos</option><option value="ativo">Ativos</option><option value="inativo">Inativos</option></select>}
  <span className="count">{loading?'Carregando...':`${filtered.length} registros`}</span></div>
 {filtered.length?<div className="table-scroll"><table><thead><tr>{cols[table].map(c=><th key={c}>{labels[c]??c}</th>)}<th>Ações</th></tr></thead><tbody>{filtered.slice(page*12,page*12+12).map(r=><tr key={r.id}>{cols[table].map((c,i)=><td key={c} className={i===0?'strong':''}>{c==='ativo'?<Badge value={r[c]?'ativo':'inativo'}/>:c==='tipo'?<Badge value={String(r[c])}/>:display(c,r[c])}</td>)}<td><div className="row-actions"><button className="icon-btn" title="Visualizar" onClick={()=>setDetail(r)}><Eye size={17}/></button>{!readOnly && <button className="icon-btn" title="Editar" onClick={()=>setEditing(r)}><Pencil size={17}/></button>}</div></td></tr>)}</tbody></table></div>:<Empty/>}
 {filtered.length>12&&<div className="pagination"><button className="btn secondary" disabled={!page} onClick={()=>setPage(p=>p-1)}>Anterior</button><span>{page+1} / {Math.ceil(filtered.length/12)}</span><button className="btn secondary" disabled={(page+1)*12>=filtered.length} onClick={()=>setPage(p=>p+1)}>Próxima</button></div>}</section>
 {editing!==undefined&&!readOnly&&<Editor title={(editing?'Editar ':'Cadastrar ')+names[table]} fields={fields} initial={editing?{...editing,peso:editing.peso??0, ativo: editing.ativo ?? true, duracao: editing.duracao ?? ''}:{...defaults(fields),...(table==='catálogo'?{duracao:30, tipo:'servico'}:{}), ...(table==='animais'?{sexo:'nao_informado'}:{})}} onSave={async (v)=>{ await save(v) }} onClose={()=>setEditing(undefined)}/>}
 {detail&&<Modal title={'Detalhes de '+names[table]} description={String(detail.nome)} onClose={()=>setDetail(null)}><div className="detail-grid">{fields.map(f=><div key={f.key}><small>{f.label}</small><strong>{display(f.key,detail[f.key])}</strong></div>)}<div><small>Cadastro</small><strong>{date(String(detail.createdAt))}</strong></div></div>{table==='animais'&&openAnimal&&<div className="modal-actions"><button className="btn secondary" onClick={()=>{openAnimal(detail.id);setDetail(null)}}>Consultar historico</button></div>}</Modal>}
 {deleting&&!readOnly&&<span/>}
 </>
}
function defaults(fields:Field[]) {return Object.fromEntries(fields.map(f=>[f.key,f.type==='checkbox'?true:f.type==='number'?0:'']))}
