import { beforeEach, describe, expect, it, vi } from 'vitest'
import { addDays, setHours, setMinutes } from 'date-fns'
const storage = vi.hoisted(() => {
 const data=new Map<string,string>()
 return {getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)},removeItem:(k:string)=>{data.delete(k)}}
})
vi.stubGlobal('localStorage',storage)
import { reset, snapshot, localAdapter, commit } from './storage'
import { addItem, cancelPayment, changeAppointment, finishVisit, paidVisit, pay, removeRow, requestAppointment, saveRecord, startVisit, totalVisit } from './domain'
const future = (hour:number) => setMinutes(setHours(addDays(new Date(),3),hour),0).toISOString()
const request = (inicio=future(10)) => requestAppointment({tutorId:'t0',animalId:'a0',veterinarioId:'vet1',servicoId:'c0',inicio,motivo:'Consulta de teste',observacoes:''})
beforeEach(()=>reset(true))
describe('agenda',()=>{
 it('cria solicitações pendentes e impede conflito na confirmação',()=>{
  request();request()
  const [a,b]=snapshot().agendamentos.slice(-2)
  expect(a.status).toBe('pendente')
  changeAppointment(a.id,'confirmado')
  expect(()=>changeAppointment(b.id,'confirmado')).toThrow('indisponível')
 })
 it('valida tutor, antecedência, expediente e vínculos',()=>{
  expect(()=>requestAppointment({tutorId:'t1',animalId:'a0',veterinarioId:'vet1',servicoId:'c0',inicio:future(10),motivo:'',observacoes:''})).toThrow('tutor')
  expect(()=>request(new Date().toISOString())).toThrow('antecedência')
  expect(()=>request(future(9))).toThrow('expediente')
  expect(()=>removeRow('tutores','t0')).toThrow('vínculos')
 })
 it('respeita bloqueios e conserva dados no armazenamento',()=>{
  commit(db=>{db.bloqueios.push({id:'block',createdAt:new Date().toISOString(),veterinarioId:'vet1',inicio:future(10),fim:future(11),motivo:'Intervalo'})})
  expect(()=>request()).toThrow('bloqueado')
  expect(()=>request(future(11))).not.toThrow()
  const db=snapshot()
  expect(localAdapter.read().animais.length).toBe(db.animais.length)
  expect(()=>removeRow('animais','a0')).toThrow()
 })
})
describe('atendimento e financeiro',()=>{
 it('permite atendimento agendado uma única vez e conclui o agendamento',()=>{
  request()
  const a=snapshot().agendamentos.at(-1)!
  changeAppointment(a.id,'confirmado')
  const id=startVisit(a.animalId,a.veterinarioId,a.id)
  expect(()=>startVisit(a.animalId,a.veterinarioId,a.id)).toThrow()
  finishVisit(id,'concluido')
  expect(snapshot().agendamentos.find(x=>x.id===a.id)?.status).toBe('concluido')
 })
 it('preserva preços, versões clínicas e pagamentos parciais',()=>{
  const id=startVisit('a0','vet1')
  addItem(id,'c0',2)
  commit(db=>{db.catalogo.find(c=>c.id==='c0')!.preco=999})
  expect(totalVisit(snapshot(),id)).toBe(300)
  pay(id,100,'PIX')
  expect(paidVisit(snapshot(),id)).toBe(100)
  expect(()=>pay(id,201,'PIX')).toThrow()
  const record={data:'2026-01-01',queixa:'Teste',historico:'',diagnostico:'',tratamento:'',prescricao:'',observacoes:''}
  saveRecord(id,record);saveRecord(id,{...record,queixa:'Evolução'})
  expect(snapshot().prontuarios.find(p=>p.atendimentoId===id)?.revisoes).toHaveLength(1)
  const payment=snapshot().pagamentos.at(-1)!
  cancelPayment(payment.id,'Correção de teste')
  expect(paidVisit(snapshot(),id)).toBe(0)
  expect(snapshot().pagamentos.at(-1)?.status).toBe('cancelado')
 })
})

