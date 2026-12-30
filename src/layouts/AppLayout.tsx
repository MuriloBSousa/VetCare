import { useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, UsersRound, PawPrint, CalendarDays, Stethoscope, ClipboardList, Package, Wallet, CalendarRange, ChartNoAxesCombined, Settings2, Menu, X, ChevronRight, HeartPulse, LogOut, Shield, UserCircle, type LucideIcon } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { useDatabase } from '../hooks/useDatabase'
import { useAuth } from '../hooks/useAuth'
import { logout } from '../services/auth'
import { storageError } from '../services/storage'
import type { Perfil } from '../types'

type LinkDef = [string, string, LucideIcon]
const groups: {label:string; roles: Perfil[]; links:(LinkDef & {roles:Perfil[]})[]}[]=[
 {label:'PRINCIPAL', roles:['admin','veterinario','tutor'], links:[
   ['/', 'Dashboard', LayoutDashboard,] as unknown as LinkDef & {roles:Perfil[]},
 ]},
]
function buildGroups(role: Perfil) {
  const g: {label:string; links:LinkDef[]}[] = []
  const main: LinkDef[] = [['/','Dashboard',LayoutDashboard]]
  if (role !== 'tutor') main.push(['/tutores','Tutores',UsersRound])
  main.push(['/animais', role==='tutor' ? 'Meus animais' : 'Animais', PawPrint])
  g.push({label:'PRINCIPAL', links: main})

  const clinica: LinkDef[] = []
  if (role !== 'tutor') clinica.push(['/agenda','Agenda',CalendarRange])
  clinica.push(['/agendamentos','Agendamentos',CalendarDays])
  if (role !== 'tutor') { clinica.push(['/atendimentos','Aténdimentos',Stethoscope]); clinica.push(['/prontuarios','Prontuários',ClipboardList]) }
  g.push({label:'ROTINA CLÍNICA', links: clinica})

  const gestao: LinkDef[] = []
  if (role !== 'tutor') {
    gestao.push(['/catálogo','Serviços e produtos',Package])
    gestao.push(['/financeiro','Financeiro',Wallet])
    gestao.push(['/relatorios','Relatórios',ChartNoAxesCombined])
    gestao.push(['/configuracoes','Configuracoes',Settings2])
  }
  if (role === 'admin') gestao.push(['/usuarios','Usuários',Shield])
  if (gestao.length) g.push({label: role==='admin' ? 'GESTÃO / ADMINISTRAÇÃO' : 'GESTÃO', links: gestao})
  return g
}

const roleLabel: Record<Perfil,string> = { admin:'Administrador', veterinario:'Veterinário', tutor:'Tutor' }

export function AppLayout({children}:{children:ReactNode}) {
 const [menu,setMenu]=useState(false),location=useLocation(),db=useDatabase(),user=useAuth()
 const role = (user?.perfil ?? 'admin') as Perfil
 const nav = buildGroups(role)
 const current=nav.flatMap(g=>g.links).find(l=>l[0]===location.pathname)?.[1]??'Dashboard'
 return <div className="app-shell">
 {menu&&<button className="sidebar-scrim" aria-label="Fechar menu" onClick={()=>setMenu(false)}/>}
 <aside className={'sidebar '+(menu?'sidebar-open':'')}>
 <div className="brand"><div className="brand-mark"><PawPrint size={25} strokeWidth={2.3}/></div><div><strong>VetCare</strong><span>GESTÃO VETERINÁRIA</span></div><button className="mobile-close" onClick={()=>setMenu(false)} aria-label="Fechar menu"><X size={20}/></button></div>
 <div className="sidebar-scroll"><nav aria-label="Navegacao principal">{nav.map(g=><div className="nav-group" key={g.label}><div className="nav-label">{g.label}</div>{g.links.map(([path,label,Icon])=><NavLink key={path} end={path==='/'} to={path} className={({isActive})=>'nav-item '+(isActive?'active':'')} onClick={()=>setMenu(false)}><Icon size={19} strokeWidth={1.8}/><span>{label}</span></NavLink>)}</div>)}</nav></div>
 <div className="sidebar-bottom">
   <div className="user-card">
     <div className="user-avatar"><UserCircle size={20}/></div>
     <div className="user-card-info"><strong>{user?.nome ?? 'Usuário'}</strong><span>{roleLabel[role]}</span></div>
     <button className="icon-btn" title="Sair" aria-label="Sair" onClick={()=>logout()}><LogOut size={17}/></button>
   </div>
   <div className="local-mark-wrap"><div className="local-mark"><HeartPulse size={16}/></div><div><strong>Ambiente local</strong><span>Dados neste navegador</span></div></div>
 </div>
 </aside>
 <div className="main-column"><header className="topbar"><div className="breadcrumbs"><button className="menu-toggle icon-btn" onClick={()=>setMenu(true)} aria-label="Abrir menu"><Menu size={21}/></button><span>Clínica</span><ChevronRight size={15}/><strong>{current}</strong></div><div className="topbar-right"><span className="top-date">{format(new Date(),"EEEE, dd 'de' MMMM",{locale:ptBR})}</span><span className="top-divider"/><div className="clinic-avatar"><HeartPulse size={19}/></div><div className="clinic-name"><strong>{db.config.clinica}</strong><small>{roleLabel[role]}</small></div></div></header>
 <main className="main-content">{storageError()&&<div className="inline-error">{storageError()}</div>}{children}</main>
 <footer className="app-footer">VetCare <span>•</span> Demonstracao local — utilize apenas dados fictícios.</footer>
 </div></div>
}
