import { useForm, type FieldValues } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Modal, errorMêssage } from './ui'
import { cpfMask, phoneMask } from '../utils/format'
import { Button } from './ui/button'
export interface Field { key:string; label:string; type?:'text'|'email'|'password'|'number'|'date'|'time'|'datetime-local'|'textarea'|'select'|'checkbox'; required?:boolean; options?:{value:string;label:string;group?:string}[]; dependsOn?:string; min?:number; max?:number; full?:boolean; mask?:'cpf'|'phone'; placeholder?:string }
export function Editor({title,fields,initial,onSave,onClose,description}:{title:string;fields:Field[];initial:Record<string,unknown>;onSave:(v:FieldValues)=>void;onClose:()=>void;description?:string}) {
 const shape:Record<string,z.ZodType>={}
 for(const f of fields) {
  if(f.type==='checkbox') shape[f.key]=z.boolean()
  else if(f.type==='number') {
   let n=z.coerce.number().finite('Informe um nÃºmero vÃ¡lido')
   if(f.min!==undefined)n=n.min(f.min,'Valor mÃ­nimo: '+f.min)
   if(f.max!==undefined)n=n.max(f.max,'Valor mÃ¡ximo: '+f.max)
   shape[f.key]=n
  } else {
   let s=z.string().trim()
   if(f.required) s=s.min(1,'Campo obrigatÃ³rio')
   if(f.type==='email') s=s.refine(v=>!v||z.email().safeParse(v).success,'E-mail invÃ¡lido')
   if(f.mask==='cpf') s=s.refine(v=>!v||v.replace(/\D/g,'').length===11,'Informe 11 dÃ­gitos')
   shape[f.key]=s
  }
 }
 const {register,handleSubmit,watch,setValue,formState:{errors,isSubmitting}}=useForm({resolver:zodResolver(z.object(shape)),defaultValues:initial})
 const values=watch()
 const [error,setError]=useState('')
 return <Modal title={title} description={description} onClose={onClose} wide><form onSubmit={handleSubmit(v=>{try{onSave(v);onClose()}catch(e){setError(errorMêssage(e))}})}>
 <div className="form-grid">{fields.map(f=>{
  const reg=register(f.key)
  const common={...reg, ...(f.mask?{onChange:(e:React.ChangeEvent<HTMLInputElement>)=>{e.target.value=f.mask==='cpf'?cpfMask(e.target.value):phoneMask(e.target.value);reg.onChange(e)}}:{})}
  return <label key={f.key} className={'field '+(f.full?'full':'')}><span>{f.label}{f.required&&<b> *</b>}</span>
  {f.type==='select'?<select {...reg} onChange={e=>{reg.onChange(e);fields.filter(x=>x.dependsOn===f.key).forEach(x=>setValue(x.key,''))}}><option value="">Selecione</option>{f.options?.filter(o=>!f.dependsOn||String(o.group??'')===String(values[f.dependsOn!]??'')).map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>
  :f.type==='textarea'?<textarea rows={3} {...reg} placeholder={f.placeholder}/>
   :<input {...common} type={f.type??'text'} step={f.type==='number'?'any':undefined} min={f.min} max={f.max} placeholder={f.placeholder} autoComplete={f.type==='password'?'new-password':undefined}/>}
  {errors[f.key]&&<small className="field-error">{String(errors[f.key]?.message)}</small>}</label>
 })}</div>{error&&<p className="inline-error">{error}</p>}<div className="modal-actions"><Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button><Button disabled={isSubmitting}>Salvar</Button></div></form></Modal>
}


