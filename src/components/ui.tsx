import * as Dialog from '@radix-ui/react-dialog'
import { X, Search, Inbox, Check, AlertCircle } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { clsx } from 'clsx'
export function Modal({title, description, children, onClose, wide=false}:{title:string; description?:string; children:ReactNode; onClose:()=>void; wide?:boolean}) {
 return <Dialog.Root open onOpenChange={open=>{if(!open) onClose()}}><Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content className={clsx('modal',wide&&'modal-wide')}>
 <div className="modal-head"><div><Dialog.Title>{title}</Dialog.Title><Dialog.Description>{description ?? 'Preencha os dados abaixo.'}</Dialog.Description></div><Dialog.Close className="icon-btn" aria-label="Fechar"><X size={19}/></Dialog.Close></div>{children}</Dialog.Content></Dialog.Portal></Dialog.Root>
}
export function SearchBox({value,onChange,placeholder='Buscar...'}:{value:string;onChange:(s:string)=>void;placeholder?:string}) {
 return <div className="search-box"><Search size={18}/><input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}/></div>
}
export function Empty({title='Nenhum registro encontrado',text='Os registros aparecerão aqui quando forem cadastrados.',action}:{title?:string;text?:string;action?:ReactNode}) {
 return <div className="empty"><div className="empty-icon"><Inbox size={24}/></div><strong>{title}</strong><p>{text}</p>{action}</div>
}
export function Págination({page,total,size=12,onChange}:{page:number;total:number;size?:number;onChange:(p:number)=>void}) {
 const pages=Math.ceil(total/size)
 if(pages<=1)return null
 return <div className="pagination"><button className="btn secondary" disabled={page<=0} onClick={()=>onChange(page-1)}>Anterior</button><span>{page+1} / {pages}</span><button className="btn secondary" disabled={page>=pages-1} onClick={()=>onChange(page+1)}>Próxima</button></div>
}
export type NoticeFn = (message:string, error?:boolean)=>void
export function useNotice() {
 const [notice,setNotice]=useState<{message:string;error:boolean;key:number}|null>(null)
 const notify:NoticeFn=(message,error=false)=>setNotice({message,error,key:Date.now()})
 useEffect(()=>{if(!notice)return; const t=setTimeout(()=>setNotice(null),4500); return ()=>clearTimeout(t)},[notice])
 const toast=notice&&<div role="status" className={clsx('toast',notice.error&&'toast-error')}>{notice.error?<AlertCircle size={18}/>:<Check size={18}/>} {notice.message}</div>
 return {notify,toast}
}
export const errorMessage = (e:unknown) => e instanceof Error ? e.message : 'Ocorreu um erro. Tente novamente.'

export function Badge({value}:{value:string}) {
 const labels:Record<string,string>={pendente:'Pendente',confirmado:'Confirmado',recusado:'Recusado',cancelado:'Cancelado',concluido:'Concluído',em_andamento:'Em andamento',pago:'Pago',ativo:'Ativo',inativo:'Inativo',servico:'Serviço',produto:'Produto',agendado:'Agendado',avulso:'Avulso'}
 return <span className={'badge badge-'+value}><i/>{labels[value]??value}</span>
}

