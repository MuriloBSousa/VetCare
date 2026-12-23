export type Status = 'pendente' | 'confirmado' | 'recusado' | 'cancelado' | 'concluido'
export type Perfil = 'admin' | 'veterinario' | 'tutor'
export interface Entity { id: string; createdAt: string }
export interface Tutor extends Entity { nome: string; cpf: string; telefone: string; email: string; endereco: string; cidade: string; observacoes: string }
export interface Especie extends Entity { nome: string; ativo: boolean }
export interface Raca extends Especie { especieId: string }
export interface Animal extends Entity { nome: string; tutorId: string; especieId: string; racaId: string; sexo: string; nascimento: string; peso: number | null; cor: string; observacoes: string; alergias: string }
export interface Veterinario extends Entity { nome: string }
export interface Catalogo extends Entity { nome: string; categoria: string; descricao: string; tipo: 'servico' | 'produto'; preco: number; duracao: number; ativo: boolean }
export interface Agendamento extends Entity { tutorId: string; animalId: string; veterinarioId: string; servicoId: string; inicio: string; duracao: number; motivo: string; observacoes: string; status: Status }
export interface Atendimento extends Entity { agendamentoId: string; animalId: string; tutorId: string; veterinarioId: string; tipo: 'agendado' | 'avulso'; inicio: string; status: 'em_andamento' | 'concluido' | 'cancelado'; observacoes: string }
export interface Prontuario extends Entity { atendimentoId: string; animalId: string; data: string; queixa: string; historico: string; diagnostico: string; tratamento: string; prescricao: string; observacoes: string; revisoes?: {alteradoEm:string; dados:Pick<Prontuario,'data'|'queixa'|'historico'|'diagnostico'|'tratamento'|'prescricao'|'observacoes'>}[] }
export interface Item extends Entity { atendimentoId: string; catalogoId: string; descricao: string; quantidade: number; valor: number }
export interface Pagamento extends Entity { atendimentoId: string; valor: number; forma: string; data: string; status: 'pago' | 'cancelado'; justificativa: string }
export interface Horario extends Entity { veterinarioId: string; dia: number; inicio: string; fim: string }
export interface Bloqueio extends Entity { veterinarioId: string; inicio: string; fim: string; motivo: string }
export interface Usuario extends Entity {
  nome: string
  email: string
  senha: string
  telefone: string
  cpf: string
  perfil: Perfil
  ativo: boolean
  crmv: string
  especialidade: string
  endereco: string
  cidade: string
  tutorId: string
  cargo: string
}
export interface Auditoria extends Entity {
  usuarioId: string
  usuarioNome: string
  acao: string
  entidade: string
  entidadeId: string
  detalhes: string
  data: string
}
export interface Config { clinica: string; telefone: string; endereco: string; antecedencia: number; duracao: number }
export interface Database {
 version: 2; demo: boolean; tutores: Tutor[]; animais: Animal[]; especies: Especie[]; racas: Raca[];
 veterinarios: Veterinario[]; catalogo: Catalogo[]; agendamentos: Agendamento[]; atendimentos: Atendimento[];
 prontuarios: Prontuario[]; itens: Item[]; pagamentos: Pagamento[]; horarios: Horario[]; bloqueios: Bloqueio[];
 usuarios: Usuario[]; auditoria: Auditoria[]; config: Config
}
export type Table = Exclude<keyof Database, 'version' | 'demo' | 'config'>
export type Row<K extends Table> = Database[K][number]
export const base = (): Entity => ({ id: crypto.randomUUID(), createdAt: new Date().toISOString() })
