import type { Database, Entity, Usuário, Auditoria } from '../types'
import { addDays, setHours, setMinutes, startOfDay, subDays } from 'date-fns'

export function createSeed(demo = true): Database {
 const now = new Date()
 const e = (id: string): Entity => ({ id, createdAt: now.toISOString() })
 const at = (day: number, hour: number, min = 0) => setMinutes(setHours(startOfDay(addDays(now, day)), hour), min).toISOString()
 const especies = ['Cachorro', 'Gato', 'Ave', 'Roedor', 'Réptil', 'Outros'].map((nome, i) => ({ ...e('esp'+i), nome, ativo: true }))
 const racas = [['Labrador','Poodle','Vira-lata'],['Siames','Sem raca definida']].flatMap((names,i) => names.map((nome,j) => ({ ...e('r'+i+j), nome, especieId:'esp'+i, ativo:true })))
 const veterinarios = [
  { ...e('vet1'), nome: 'Dra. Ana Beatriz Souza' },
  { ...e('vet2'), nome: 'Dr. Carlos Henrique Lima' },
 ]
 const horarios = [
  ...Array.from({length:5},(_,i)=>({ ...e('h1'+i), veterinarioId:'vet1', dia:i+1, inicio:'08:00', fim:'18:00' })),
  ...Array.from({length:5},(_,i)=>({ ...e('h2'+i), veterinarioId:'vet2', dia:i+1, inicio:'10:00', fim:'20:00' })),
 ]
 const baseUser = (id:string, nome:string, email:string, perfil:Usuário['perfil'], extra:Partial<Usuário>={}): Usuário => ({
  ...e(id), nome, email, senha:'123456', telefone:'(11) 90000-0000', cpf:'000.000.000-00', perfil, ativo:true,
  crmv:'', especialidade:'', endereco:'', cidade:'', tutorId:'', cargo:'', ...extra
 })

 const db: Database = {
  version:2, demo, especies, racas, veterinarios, horarios,
  tutores:[], animais:[], catálogo:[], agendamentos:[], atendimentos:[], prontuarios:[], itens:[], pagamentos:[], bloqueios:[],
  usuarios:[], auditoria:[],
  config:{clinica:'VetCare',telefone:'(11) 3456-7890',endereco:'Rua das Acácias, 120 - São Paulo/SP',antecedencia:60,duracao:30}
 }

 if (!demo) {
  // minimal admin so the system is usable
  db.usuarios = [baseUser('u-admin','Administrador','admin@vetcare.com','admin',{telefone:'(11) 99999-0001',cpf:'111.111.111-11',cargo:'Gestor da clinica'})]
  return db
 }

 db.tutores = [
  { ...e('t0'), nome:'Mariana Costa',    cpf:'123.456.789-01', telefone:'(11) 98765-4321', email:'mariana.costa@email.com',  endereco:'Rua das Flores, 45',     cidade:'São Paulo',    observacoes:'Prefere contato por WhatsApp.' },
  { ...e('t1'), nome:'Rafael Almeida',   cpf:'234.567.890-12', telefone:'(11) 97654-3210', email:'rafael.almeida@email.com', endereco:'Av. Paulista, 1000',     cidade:'São Paulo',    observacoes:'' },
  { ...e('t2'), nome:'Camila Santos',    cpf:'345.678.901-23', telefone:'(11) 96543-2109', email:'camila.santos@email.com',  endereco:'Rua Bela Vista, 78',     cidade:'São Paulo',    observacoes:'Tutora de dois animais.' },
  { ...e('t3'), nome:'Pedro Oliveira',   cpf:'456.789.012-34', telefone:'(11) 95432-1098', email:'pedro.oliveira@email.com', endereco:'Rua do Sol, 210',        cidade:'Guarulhos',    observacoes:'' },
  { ...e('t4'), nome:'Ana Ribeiro',      cpf:'567.890.123-45', telefone:'(11) 94321-0987', email:'ana.ribeiro@email.com',    endereco:'Av. Central, 55',        cidade:'São Paulo',    observacoes:'Animal com alergia alimentar.' },
  { ...e('t5'), nome:'Lucas Martins',    cpf:'678.901.234-56', telefone:'(11) 93210-9876', email:'lucas.martins@email.com',  endereco:'Rua das Palmeiras, 300', cidade:'Osasco',       observacoes:'' },
 ]

 db.animais = [
  { ...e('a0'), nome:'Luna',   tutorId:'t0', especieId:'esp0', racaId:'r00', sexo:'femea',         nascimento:subDays(now,900).toISOString().slice(0,10),  peso:12.5, cor:'Caramelo',  observacoes:'Muito dócil.', alergias:'' },
  { ...e('a1'), nome:'Theo',   tutorId:'t1', especieId:'esp1', racaId:'r10', sexo:'macho',         nascimento:subDays(now,700).toISOString().slice(0,10),  peso:4.2,  cor:'Cinza',     observacoes:'', alergias:'Frango' },
  { ...e('a2'), nome:'Mel',    tutorId:'t2', especieId:'esp0', racaId:'r01', sexo:'femea',         nascimento:subDays(now,1200).toISOString().slice(0,10), peso:8.0,  cor:'Branco',    observacoes:'', alergias:'' },
  { ...e('a3'), nome:'Nina',   tutorId:'t3', especieId:'esp0', racaId:'r02', sexo:'femea',         nascimento:subDays(now,500).toISOString().slice(0,10),  peso:10.1, cor:'Preto',     observacoes:'', alergias:'' },
  { ...e('a4'), nome:'Bento',  tutorId:'t4', especieId:'esp0', racaId:'r00', sexo:'macho',         nascimento:subDays(now,1500).toISOString().slice(0,10), peso:18.0, cor:'Dourado',   observacoes:'Precisa de focinheira na consulta.', alergias:'Dipirona' },
  { ...e('a5'), nome:'Amora',  tutorId:'t5', especieId:'esp1', racaId:'r11', sexo:'femea',         nascimento:subDays(now,300).toISOString().slice(0,10),  peso:3.6,  cor:'Rajada',    observacoes:'', alergias:'' },
  { ...e('a6'), nome:'Pipoca', tutorId:'t2', especieId:'esp0', racaId:'r02', sexo:'femea',         nascimento:subDays(now,400).toISOString().slice(0,10),  peso:6.3,  cor:'Bege',      observacoes:'Filhote ativa.', alergias:'' },
  { ...e('a7'), nome:'Oliver', tutorId:'t0', especieId:'esp0', racaId:'r01', sexo:'macho',         nascimento:subDays(now,2000).toISOString().slice(0,10), peso:9.4,  cor:'Marrom',    observacoes:'', alergias:'' },
 ]

 db.catálogo = [
  { ...e('c0'), nome:'Consulta veterinária',     categoria:'Clínica',      descricao:'Avaliacao clinica geral.',                    tipo:'servico', preco:150, duracao:30, ativo:true },
  { ...e('c1'), nome:'Vacinacao',                categoria:'Preventivo',   descricao:'Aplicacao de vacina conforme protocolo.',      tipo:'servico', preco:95,  duracao:20, ativo:true },
  { ...e('c2'), nome:'Retorno clínico',          categoria:'Clínica',      descricao:'Reavaliacao pós-atendimento.',                 tipo:'servico', preco:90,  duracao:20, ativo:true },
  { ...e('c3'), nome:'Curativo',                 categoria:'Procedimento', descricao:'Limpeza e curativo de lesão.',                 tipo:'servico', preco:75,  duracao:30, ativo:true },
  { ...e('c4'), nome:'Banho e tosa',             categoria:'Estética',     descricao:'Higiene e tosa higiênica.',                    tipo:'servico', preco:80,  duracao:60, ativo:true },
  { ...e('c5'), nome:'Antipulgas (unidade)',     categoria:'Farmácia',     descricao:'Pipeta antipulgas para cães/gatos.',            tipo:'produto', preco:65,  duracao:0,  ativo:true },
 ]

 db.agendamentos = [
  { ...e('ag0'), tutorId:'t0', animalId:'a0', veterinarioId:'vet1', servicoId:'c0', inicio:at(0,10,0),  duracao:30, motivo:'Check-up anual',              observacoes:'', status:'confirmado' },
  { ...e('ag1'), tutorId:'t1', animalId:'a1', veterinarioId:'vet1', servicoId:'c0', inicio:at(0,14,0),  duracao:30, motivo:'Apatia e falta de apetite',   observacoes:'', status:'confirmado' },
  { ...e('ag2'), tutorId:'t2', animalId:'a2', veterinarioId:'vet2', servicoId:'c1', inicio:at(0,16,0),  duracao:20, motivo:'Vacina anual (V10)',          observacoes:'', status:'pendente' },
  { ...e('ag3'), tutorId:'t3', animalId:'a3', veterinarioId:'vet2', servicoId:'c0', inicio:at(1,11,0),  duracao:30, motivo:'Coceira persistente',         observacoes:'', status:'confirmado' },
  { ...e('ag4'), tutorId:'t4', animalId:'a4', veterinarioId:'vet1', servicoId:'c2', inicio:at(1,15,0),  duracao:20, motivo:'Retorno pós-cirúrgico',       observacoes:'', status:'pendente' },
  { ...e('ag5'), tutorId:'t5', animalId:'a5', veterinarioId:'vet2', servicoId:'c0', inicio:at(-1,9,0),  duracao:30, motivo:'Avaliacao geral',             observacoes:'', status:'concluido' },
  { ...e('ag6'), tutorId:'t0', animalId:'a7', veterinarioId:'vet1', servicoId:'c1', inicio:at(2,9,0),   duracao:20, motivo:'Reforço de vacina',           observacoes:'', status:'pendente' },
 ]

 for(let i=0;i<12;i++){
  const id='at'+i; const animal=db.animais[i%8]
  const done = i!==2
  db.atendimentos.push({ ...e(id), agendamentoId: i===5 ? 'ag5' : '', animalId:animal.id, tutorId:animal.tutorId, veterinarioId: i%2 ? 'vet2':'vet1', tipo: i===5?'agendado':'avulso', inicio:at(-1-i*3, 10 + (i%4)), status: done ? 'concluido' : 'cancelado', observacoes: i%3===0 ? 'Aténdimento de rotina.' : '' })
  const c=db.catálogo[i%4]
  db.itens.push({ ...e('it'+i), atendimentoId:id, catálogoId:c.id, descricao:c.nome, quantidade:1, valor:c.preco })
  if(i!==0 && i!==3) db.pagamentos.push({ ...e('p'+i), atendimentoId:id, valor:c.preco, forma: i%2 ? 'pix':'cartao', data:at(-1-i*3, 11 + (i%4)), status:'pago', justificativa:'' })
 }
 // one pending balance (at3 has no payment)
 // add prontuarios for some
 db.prontuarios = [
  { ...e('pr0'), atendimentoId:'at0', animalId:'a0', data:at(-1,10).slice(0,10), queixa:'Check-up de rotina.', historico:'Sem historico prévio relevante.', diagnostico:'Animal saudável.', tratamento:'Manutenção de cuidados.', prescricao:'Vermífugo em dose única.', observacoes:'Retorno em 6 meses.', revisoes:[] },
  { ...e('pr1'), atendimentoId:'at1', animalId:'a1', data:at(-4,11).slice(0,10), queixa:'Espirros frequentes.', historico:'Quadro recorrente no inverno.', diagnostico:'Rinite alérgica leve.', tratamento:'Antialérgico por 5 dias.', prescricao:'Loratadina 1mg/kg 1x/dia.', observacoes:'', revisoes:[] },
  { ...e('pr2'), atendimentoId:'at4', animalId:'a4', data:at(-13,13).slice(0,10), queixa:'Ferida em pata traseira.', historico:'Trauma em passeio.', diagnostico:'Laceracao superficial.', tratamento:'Curativo e antisséptico.', prescricao:'Dipirona proibida (alergia). Usar meloxicam.', observacoes:'Retorno em 7 dias.', revisoes:[] },
 ]

 db.usuarios = [
  baseUser('u-admin','Carlos Eduardo Menezes','admin@vetcare.com','admin',   { telefone:'(11) 99111-1001', cpf:'111.222.333-44', cargo:'Administrador geral' }),
  baseUser('u-vet1', 'Dra. Ana Beatriz Souza','ana.souza@vetcare.com','veterinario', { telefone:'(11) 99222-2002', cpf:'222.333.444-55', crmv:'CRMV-SP 12345', especialidade:'Clínica geral' }),
  baseUser('u-vet2', 'Dr. Carlos Henrique Lima','carlos.lima@vetcare.com','veterinario', { telefone:'(11) 99333-3003', cpf:'333.444.555-66', crmv:'CRMV-SP 67890', especialidade:'Dermatologia animal' }),
  baseUser('u-tut0', 'Mariana Costa',   'mariana.costa@email.com', 'tutor', { telefone:'(11) 98765-4321', cpf:'123.456.789-01', endereco:'Rua das Flores, 45',     cidade:'São Paulo', tutorId:'t0' }),
  baseUser('u-tut1', 'Rafael Almeida',  'rafael.almeida@email.com','tutor', { telefone:'(11) 97654-3210', cpf:'234.567.890-12', endereco:'Av. Paulista, 1000',     cidade:'São Paulo', tutorId:'t1' }),
  baseUser('u-tut2', 'Camila Santos',   'camila.santos@email.com', 'tutor', { telefone:'(11) 96543-2109', cpf:'345.678.901-23', endereco:'Rua Bela Vista, 78',     cidade:'São Paulo', tutorId:'t2' }),
  baseUser('u-tut3', 'Pedro Oliveira',  'pedro.oliveira@email.com','tutor', { telefone:'(11) 95432-1098', cpf:'456.789.012-34', endereco:'Rua do Sol, 210',        cidade:'Guarulhos', tutorId:'t3' }),
  baseUser('u-tut4', 'Ana Ribeiro',     'ana.ribeiro@email.com',   'tutor', { telefone:'(11) 94321-0987', cpf:'567.890.123-45', endereco:'Av. Central, 55',        cidade:'São Paulo', tutorId:'t4' }),
  baseUser('u-tut5', 'Lucas Martins',   'lucas.martins@email.com', 'tutor', { telefone:'(11) 93210-9876', cpf:'678.901.234-56', endereco:'Rua das Palmeiras, 300', cidade:'Osasco',    tutorId:'t5' }),
 ]

 const audit = (id:string, usuarioId:string, usuarioNome:string, acao:string, entidade:string, entidadeId:string, detalhes:string, diasAtras:number): Auditoria => ({
  ...e(id), usuarioId, usuarioNome, acao, entidade, entidadeId, detalhes, data: at(-diasAtras, 10, 0)
 })
 db.auditoria = [
  audit('aud1','u-admin','Carlos Eduardo Menezes','Login','sistema','','Acesso realizado no sistema.',0),
  audit('aud2','u-vet1','Dra. Ana Beatriz Souza','Login','sistema','','Acesso realizado no sistema.',0),
  audit('aud3','u-admin','Carlos Eduardo Menezes','Cadastro','usuarios','u-tut5','Cadastrou o tutor Lucas Martins.',5),
  audit('aud4','u-admin','Carlos Eduardo Menezes','Edição','usuarios','u-vet2','Atualizou dados do veterinario Dr. Carlos Henrique Lima.',3),
  audit('aud5','u-vet1','Dra. Ana Beatriz Souza','Cadastro','prontuarios','pr0','Registrou prontuario do atendimento.',1),
  audit('aud6','u-admin','Carlos Eduardo Menezes','Inativacao','usuarios','u-tut-old','Inativou um perfil de teste.',7),
 ]

 return db
}
