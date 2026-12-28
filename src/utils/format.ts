import { format, differenceInYears, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
export const money = (n: number) => n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
export const date = (v: string, pattern = 'dd/MM/yyyy') => v ? format(parseISO(v),pattern,{locale:ptBR}) : '—'
export const age = (v: string) => v ? differenceInYears(new Date(),parseISO(v))+' anos' : 'Idade nao informada'
export const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
export const localDate = (d: Date) => format(d,'yyyy-MM-dd')
export const cpfMask = (s: string) => s.replace(/\D/g,'').slice(0,11).replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/,'$1.$2.$3').replace(/(\d{3})(\d{1,2})$/,'$1-$2')
export const phoneMask = (s: string) => { const n=s.replace(/\D/g,'').slice(0,11); return n.length>10 ? n.replace(/^(\d{2})(\d{5})(\d)/,'($1) $2-$3') : n.replace(/^(\d{2})(\d)/,'($1) $2').replace(/(\d{4})(\d)/,'$1-$2') }

