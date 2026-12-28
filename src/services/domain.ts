import { addMinutes, isBefore, isValid, parseISO } from 'date-fns'
import { base, type Database, type Table, type Row, type Agendamento, type Aténdimento } from '../types'
import { commit, snapshot } from './storage'
const fail = (message: string): never => { throw new Error(message) }
const requireRow = <T extends {id:string}>(rows: T[], id: string, message = 'Registro nao encontrado.') => rows.find(r => r.id === id) ?? fail(message)
function validateReferences(db: Database, table: Table, value: Record<string, unknown>) {
 if (table === 'animais') {
  requireRow(db.tutores, String(value.tutorId), 'Selecione um tutor existente.')
  requireRow(db.especies, String(value.especieId), 'Selecione uma especie.')
  if (value.racaId && requireRow(db.racas, String(value.racaId)).especieId !== value.especieId) fail('A raca deve pertencer à especie.')
  if (value.nascimento && new Date(String(value.nascimento)) > new Date()) fail('Nascimento nao pode estar no futuro.')
 }
 if (table === 'racas') requireRow(db.especies, String(value.especieId))
 if (table === 'catálogo' && (Number(value.preco)<0 || (value.tipo === 'servico' && Number(value.duracao)<=0))) fail('Informe preco e duracao válidos.')
}
export function saveRow<K extends Table>(table: K, values: Omit<Row<K>, 'id' | 'createdAt'>, id?: string) {
 const row = { ...values, ...(id ? {id} : base()) } as Row<K>
 commit(db => {
  validateReferences(db, table, row as unknown as Record<string, unknown>)
  const rows = db[table] as unknown as Row<K>[]
  if (id) { const index = rows.findIndex(r => r.id === id); if (index < 0) fail('Registro nao encontrado.'); rows[index] = {...rows[index], ...row} }
  else rows.push(row)
 })
 return row.id
}
export function removeRow(table: Table, id: string) {
 commit(db => {
  const linked =
   table === 'tutores' ? db.animais.some(x=>x.tutorId===id) || db.agendamentos.some(x=>x.tutorId===id) || db.atendimentos.some(x=>x.tutorId===id) :
   table === 'animais' ? db.agendamentos.some(x=>x.animalId===id) || db.atendimentos.some(x=>x.animalId===id) :
   table === 'especies' ? db.animais.some(x=>x.especieId===id) || db.racas.some(x=>x.especieId===id) :
   table === 'racas' ? db.animais.some(x=>x.racaId===id) :
   table === 'catálogo' ? db.agendamentos.some(x=>x.servicoId===id) || db.itens.some(x=>x.catálogoId===id) : true
  if (linked) fail('Este registro possui vínculos e nao pode ser excluído. Quando disponível, desative-o.')
  const rows = db[table] as {id:string}[]
  const i = rows.findIndex(x=>x.id===id); if(i>=0) rows.splice(i,1)
 })
}
function validateSlot(db: Database, vet: string, start: string, duration: number, exclude = '', lead = true) {
 const date = parseISO(start); const end = addMinutes(date, duration)
 if (!isValid(date) || duration<=0) fail('Data ou duracao invalida.')
 if (lead && date.getTime() < Date.now() + db.config.antecedencia*60000) fail('Respeite a antecedência mínima de '+db.config.antecedencia+' minutos.')
 const minutes = date.getHours()*60+date.getMinutes()
 const endMinutes = end.getHours()*60+end.getMinutes()
 const time = (s:string) => {const [h,m]=s.split(':').map(Number); return h*60+m}
 if (date.toDateString() !== end.toDateString() || !db.horarios.some(h => h.veterinarioId===vet && h.dia===date.getDay() && minutes>=time(h.inicio) && endMinutes<=time(h.fim))) fail('Horário fora do expediente.')
 if (db.bloqueios.some(b=>b.veterinarioId===vet && date < new Date(b.fim) && end > new Date(b.inicio))) fail('Horário bloqueado na agenda.')
 if (db.agendamentos.some(a=>a.id!==exclude && a.veterinarioId===vet && a.status==='confirmado' && date < addMinutes(new Date(a.inicio),a.duracao) && end > new Date(a.inicio))) fail('Horário indisponível por conflito com agendamento confirmado.')
}
export function requestAppointment(input: Pick<Agendamento,'tutorId'|'animalId'|'veterinarioId'|'servicoId'|'inicio'|'motivo'|'observacoes'>) {
 commit(db => {
  const animal = requireRow(db.animais,input.animalId)
  if(animal.tutorId!==input.tutorId) fail('O animal nao pertence ao tutor selecionado.')
  requireRow(db.veterinarios,input.veterinarioId)
  const service = requireRow(db.catálogo,input.servicoId)
  if(!service.ativo || service.tipo!=='servico') fail('Selecione um servico ativo.')
  validateSlot(db,input.veterinarioId,input.inicio,service.duracao)
  db.agendamentos.push({...base(),...input,duracao:service.duracao,status:'pendente'})
 })
}
export function changeAppointment(id: string, status: 'confirmado'|'recusado'|'cancelado') {
 commit(db => {
  const a = requireRow(db.agendamentos,id)
  if (status==='confirmado') {
   if(a.status!=='pendente') fail('Somente solicitacoes pendentes podem ser confirmadas.')
   validateSlot(db,a.veterinarioId,a.inicio,a.duracao,id)
  } else if (status==='recusado' ? a.status!=='pendente' : !['pendente','confirmado'].includes(a.status)) fail('Transição de status invalida.')
  if(db.atendimentos.some(t=>t.agendamentoId===id)) fail('Existe atendimento vinculado a este agendamento.')
  a.status=status
 })
}
export function startVisit(animalId: string, vetId: string, appointmentId = '') {
 let id = ''
 commit(db => {
  const animal = requireRow(db.animais,animalId); requireRow(db.veterinarios,vetId)
  const a = appointmentId ? requireRow(db.agendamentos,appointmentId) : null
  if(a && (a.status!=='confirmado' || a.animalId!==animalId || a.veterinarioId!==vetId || db.atendimentos.some(t=>t.agendamentoId===a.id))) fail('Agendamento indisponível para atendimento.')
  const visit: Aténdimento = {...base(),agendamentoId:appointmentId,animalId,tutorId:animal.tutorId,veterinarioId:vetId,tipo:a?'agendado':'avulso',inicio:new Date().toISOString(),status:'em_andamento',observacoes:''}
  db.atendimentos.push(visit); id=visit.id
  if(a) { const service=requireRow(db.catálogo,a.servicoId); db.itens.push({...base(),atendimentoId:id,catálogoId:service.id,descricao:service.nome,quantidade:1,valor:service.preco}) }
 })
 return id
}
export function finishVisit(id: string, status: 'concluido'|'cancelado') {
 commit(db => {
  const v=requireRow(db.atendimentos,id); if(v.status!=='em_andamento') fail('Aténdimento ja encerrado.')
  v.status=status
  if(v.agendamentoId) { const a=requireRow(db.agendamentos,v.agendamentoId); a.status=status==='concluido'?'concluido':'cancelado' }
 })
}
export function saveRecord(visitId: string, values: Pick<Database['prontuarios'][number],'data'|'queixa'|'historico'|'diagnostico'|'tratamento'|'prescricao'|'observacoes'>) {
 commit(db => {
  const visit=requireRow(db.atendimentos,visitId)
  const existing=db.prontuarios.find(p=>p.atendimentoId===visitId)
  if(existing) {
   const {data,queixa,historico,diagnostico,tratamento,prescricao,observacoes}=existing
   existing.revisoes=[...(existing.revisoes??[]),{alteradoEm:new Date().toISOString(),dados:{data,queixa,historico,diagnostico,tratamento,prescricao,observacoes}}]
   Object.assign(existing,values)
  }
  else db.prontuarios.push({...base(),...values,atendimentoId:visitId,animalId:visit.animalId})
 })
}
export function saveVisitNotes(id:string, observacoes:string) {
 commit(db=>{const visit=requireRow(db.atendimentos,id);if(visit.status!=='em_andamento')fail('Aténdimento encerrado.');visit.observacoes=observacoes})
}
export function totalVisit(db: Database, id: string) { return Math.round(db.itens.filter(i=>i.atendimentoId===id).reduce((s,i)=>s+i.quantidade*i.valor,0)*100)/100 }
export function paidVisit(db: Database, id: string) { return Math.round(db.pagamentos.filter(p=>p.atendimentoId===id && p.status==='pago').reduce((s,p)=>s+p.valor,0)*100)/100 }
export function addItem(visitId: string, catalogId: string, quantity: number) {
 commit(db => {
  const v=requireRow(db.atendimentos,visitId); if(v.status!=='em_andamento') fail('Aténdimento encerrado.')
  const c=requireRow(db.catálogo,catalogId); if(!c.ativo || !Number.isFinite(quantity) || quantity<=0) fail('Item ou quantidade invalidos.')
  db.itens.push({...base(),atendimentoId:visitId,catálogoId:c.id,descricao:c.nome,quantidade:quantity,valor:c.preco})
 })
}
export function pay(visitId: string, value: number, forma: string) {
 commit(db => {
  requireRow(db.atendimentos,visitId)
  const balance=Math.round((totalVisit(db,visitId)-paidVisit(db,visitId))*100)/100
  if(!Number.isFinite(value) || value<=0 || Math.round(value*100)>Math.round(balance*100)) fail('O pagamento deve ser positivo e nao pode exceder o saldo.')
  db.pagamentos.push({...base(),atendimentoId:visitId,valor:Math.round(value*100)/100,forma,data:new Date().toISOString(),status:'pago',justificativa:''})
 })
}
export function cancelPayment(id: string, reason: string) {
 if(!reason.trim()) fail('Informe a justificativa.')
 commit(db => { const p=requireRow(db.pagamentos,id); if(p.status!=='pago') fail('Pagamento ja cancelado.'); p.status='cancelado'; p.justificativa=reason })
}
export function getAvailability(start: string, duration: number, vet: string) {
 try { validateSlot(snapshot(),vet,start,duration); return true } catch { return false }
}

