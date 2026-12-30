import { useEffect, useState } from 'react'
import { Settings2, Clock, PawPrint, Database, Download, RotateCcw, Lock } from 'lucide-react'
import { useDatabase } from '../hooks/useDatabase'
import { Editor } from '../components/Editor'
import { Modal, errorMessage, type NoticeFn } from '../components/ui'
import { RegistryPage } from './Registries'
import { exportData, reset } from '../services/storage'
import { apiGetConfiguracoes, apiUpdateConfiguracoes } from '../services/catalogoApi'
import { changeMyPassword } from '../services/auth'

export function Settings({notify}:{notify:NoticeFn}) {
 const db=useDatabase()
 const [tab,setTab]=useState('clinica')
 const [edit,setEdit]=useState('')
 const [resetMode,setResetMode]=useState<'demo'|'blank'|null>(null)
 const [configMap,setConfigMap]=useState<Record<string,string>>({})
 const [loadingCfg,setLoadingCfg]=useState(true)

 async function loadConfig(){
  try{ setLoadingCfg(true); const r = await apiGetConfiguracoes(); setConfigMap(r.config || {}) }
  catch(e){ notify(errorMessage(e), true) }
  finally{ setLoadingCfg(false) }
 }
 useEffect(()=>{ void loadConfig() },[])

 const cfg = {
  clinica: configMap['clinica.nome'] || db.config.clinica || '',
  cnpj: configMap['clinica.cnpj'] || '',
  telefone: configMap['clinica.telefone'] || db.config.telefone || '',
  email: configMap['clinica.email'] || '',
  endereco: configMap['clinica.endereco'] || db.config.endereco || '',
  abertura: configMap['agenda.hora_abertura'] || '08:00',
  fechamento: configMap['agenda.hora_fechamento'] || '18:00',
  duracao: configMap['agenda.duracao_padrao_minutos'] || String(db.config.duracao || 30),
 }

 const download=()=>{const url=URL.createObjectURL(new Blob([exportData()],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='vetcare-backup.json';a.click();URL.revokeObjectURL(url);notify('Copia exportada.')}

 return <><div className="page-heading"><div><div className="eyebrow">GESTAO</div><h1>Configuracoes</h1><p>Configure a clinica e os cadastros auxiliares.</p></div></div>
 <div className="tabs">{[['clinica','Clínica',Settings2],['especies','Espécies',PawPrint],['racas','Raças',PawPrint],['veterinarios','Veterinários',Settings2],['seguranca','Segurança',Lock],['dados','Dados locais',Database]].map(([id,label,Icon])=>{const I=Icon as typeof Clock;return <button className={tab===id?'active':''} key={String(id)} onClick={()=>setTab(String(id))}><I size={16}/>{String(label)}</button>})}</div>

 {tab==='seguranca'&&<SecurityPanel notify={notify} />}

 {tab==='clinica'&&<section className="panel"><div className="panel-heading"><div><h2>Dados da clinica</h2><p>Informacoes gerais e agenda (salvas no banco via API).</p></div><button className="btn secondary" onClick={()=>setEdit('config')}>Editar</button></div>
 {loadingCfg ? <p className="muted">Carregando configuracoes...</p> : <div className="detail-grid">{[
  ['Nome',cfg.clinica],['CNPJ',cfg.cnpj],['Telefone',cfg.telefone],['E-mail',cfg.email],['Endereço',cfg.endereco],
  ['Abertura',cfg.abertura],['Fechamento',cfg.fechamento],['Duracao padrao',cfg.duracao + ' minutos']
 ].map(([k,v])=><div key={k}><small>{k}</small><strong>{v||'Não informado'}</strong></div>)}</div>}
 </section>}

 {(tab==='especies'||tab==='racas'||tab==='veterinarios')&&<RegistryPage key={tab} table={tab} notify={notify}/>}

 {tab==='dados'&&<section className="panel"><div className="panel-heading"><div><h2>Armazenamento local</h2><p>Os dados principais agora usam a API. Esta area ficou apenas para backup/limpeza do cache local antigo.</p></div></div><div className="settings-actions"><button className="btn secondary" onClick={download}><Download size={17}/> Exportar copia JSON</button><button className="btn secondary" onClick={()=>setResetMode('demo')}><RotateCcw size={17}/> Restaurar demonstracao local</button><button className="btn destructive" onClick={()=>setResetMode('blank')}>Limpar registros locais</button></div></section>}

 {edit==='config'&&<Editor title="Editar dados da clinica" fields={[
  {key:'clinica.nome',label:'Nome da clinica',required:true,full:true},
  {key:'clinica.cnpj',label:'CNPJ'},
  {key:'clinica.telefone',label:'Telefone',mask:'phone'},
  {key:'clinica.email',label:'E-mail',type:'email'},
  {key:'clinica.endereco',label:'Endereço',full:true},
  {key:'agenda.hora_abertura',label:'Abertura',type:'time',required:true},
  {key:'agenda.hora_fechamento',label:'Fechamento',type:'time',required:true},
  {key:'agenda.duracao_padrao_minutos',label:'Duracao padrao (min)',type:'number',min:1,required:true}
 ]} initial={{
  'clinica.nome':cfg.clinica,'clinica.cnpj':cfg.cnpj,'clinica.telefone':cfg.telefone,'clinica.email':cfg.email,'clinica.endereco':cfg.endereco,
  'agenda.hora_abertura':cfg.abertura,'agenda.hora_fechamento':cfg.fechamento,'agenda.duracao_padrao_minutos':Number(cfg.duracao)
 }} onClose={()=>setEdit('')} onSave={async(v:any)=>{ try{ await apiUpdateConfiguracoes(v); notify('Configuracoes salvas.'); setEdit(''); await loadConfig() } catch(e){ notify(errorMessage(e), true) } }}/>}

 {resetMode&&<Modal title={resetMode==='demo'?'Restaurar demonstracao?':'Limpar registros locais?'} description="Isso afeta apenas o armazenamento local deste navegador (nao apaga o banco da API)." onClose={()=>setResetMode(null)}><div className="modal-actions"><button className="btn secondary" onClick={()=>setResetMode(null)}>Cancelar</button><button className="btn destructive" onClick={()=>{try{reset(resetMode==='demo');notify('Dados locais reiniciados.');setResetMode(null)}catch(e){notify(errorMessage(e),true)}}}>Confirmar</button></div></Modal>}
 </>
}


function SecurityPanel({notify}:{notify:NoticeFn}){
  const [form,setForm]=useState({senha_atual:'',nova_senha:'',confirmacao:''})
  const [saving,setSaving]=useState(false)
  const set=(k:string,v:string)=>setForm(f=>({...f,[k]:v}))
  return <section className="panel"><div className="panel-heading"><div><h2>Segurança da conta</h2><p>Altere sua senha. Por segurança, as outras sessões serão encerradas.</p></div></div>
    <form className="form-grid" style={{maxWidth:720}} onSubmit={async(e)=>{e.preventDefault();
      if(form.nova_senha.length<6) return notify('A nova senha deve ter no mínimo 6 caracteres.', true)
      if(form.nova_senha!==form.confirmacao) return notify('A confirmação da senha não confere.', true)
      try{ setSaving(true); const res:any = await changeMyPassword(form); notify(res?.message || 'Senha alterada com sucesso.'); setForm({senha_atual:'',nova_senha:'',confirmacao:''}) }
      catch(err){ notify(errorMessage(err), true) }
      finally{ setSaving(false) }
    }}>
      <label className="field"><span>Senha atual</span><input type="password" value={form.senha_atual} onChange={e=>set('senha_atual',e.target.value)} required /></label>
      <label className="field"><span>Nova senha</span><input type="password" value={form.nova_senha} onChange={e=>set('nova_senha',e.target.value)} required /></label>
      <label className="field"><span>Confirmar nova senha</span><input type="password" value={form.confirmacao} onChange={e=>set('confirmacao',e.target.value)} required /></label>
      <div className="modal-actions" style={{gridColumn:'1 / -1', justifyContent:'flex-start'}}><button className="btn primary" disabled={saving}>{saving?'Salvando...':'Alterar senha'}</button></div>
    </form>
  </section>
}
