import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { format, isSameMonth, subMonths } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useDatabase } from '../hooks/useDatabase'
import { money } from '../utils/format'
export function DashboardTrends() {
 const db=useDatabase()
 const months=Array.from({length:6},(_,i)=>subMonths(new Date(),5-i)).map(d=>({name:format(d,'MMM',{locale:ptBR}),valor:db.pagamentos.filter(p=>p.status==='pago'&&isSameMonth(new Date(p.data),d)).reduce((s,p)=>s+p.valor,0)}))
 const services=db.catalogo.filter(c=>c.tipo==='servico').map(c=>({name:c.nome,valor:db.itens.filter(i=>i.catalogoId===c.id&&db.atendimentos.some(v=>v.id===i.atendimentoId&&v.status==='concluido')).reduce((s,i)=>s+i.quantidade,0)})).filter(c=>c.valor>0).sort((a,b)=>b.valor-a.valor).slice(0,6)
 return <div className="report-grid spaced">
  <section className="panel chart-panel"><div className="panel-heading"><div><div className="section-kicker">FINANCEIRO</div><h2>Faturamento mensal</h2><p>Pagamentos efetivados nos últimos 6 meses</p></div></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={months}><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#e4ebe8"/><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize:12}}/><YAxis axisLine={false} tickLine={false} tick={{fontSize:11}}/><Tooltip formatter={v=>money(Number(v))}/><Bar dataKey="valor" name="Faturamento" fill="#35a68a" radius={[5,5,0,0]} isAnimationActive={false}/></BarChart></ResponsiveContainer></div></section>
  <section className="panel chart-panel"><div className="panel-heading"><div><div className="section-kicker">SERVIÇOS</div><h2>Distribuição por serviço</h2><p>Itens em atendimentos concluídos</p></div></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={services} layout="vertical" margin={{left:8,right:15}}><CartesianGrid strokeDasharray="3 5" horizontal={false} stroke="#e4ebe8"/><XAxis type="number" allowDecimals={false} tick={{fontSize:11}}/><YAxis type="category" dataKey="name" width={110} tick={{fontSize:10}}/><Tooltip/><Bar dataKey="valor" name="Quantidade" fill="#76b8a6" radius={[0,5,5,0]} isAnimationActive={false}/></BarChart></ResponsiveContainer></div></section>
 </div>
}
