import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/poppins/500.css'
import '@fontsource/poppins/600.css'
import '@fontsource/poppins/700.css'
import { AppLayout } from './layouts/AppLayout'
import { Dashboard } from './pages/Dashboard'
import { RegistryPage } from './pages/Registries'
import { Appointments } from './pages/Appointments'
import { Visits, VisitDetail } from './pages/Visits'
import { Records, Finance } from './pages/ClinicalFinance'
import { Calendar } from './pages/Calendar'
import { Settings } from './pages/Settings'
import { Reports } from './pages/Reports'
import { Landing } from './pages/Landing'
import { Users } from './pages/Users'
import { useNotice } from './components/ui'
import { useAuth } from './hooks/useAuth'
import './style.css'

function Protected() {
 const user = useAuth()
 const {notify,toast}=useNotice(),[visit,setVisit]=useState(''),navigate=useNavigate()
 if (!user) return <Landing/>
 const role = user.perfil
 const openAnimal=(id:string)=>navigate('/prontuarios?animal='+encodeURIComponent(id))
 const tutorScopeId = role==='tutor' ? (user.tutorId || String(user.id) || 'self') : undefined
 const deny = <Navigate to="/" replace/>

 return <AppLayout><Routes>
 <Route path="/" element={<Dashboard/>}/>
 <Route path="/tutores" element={role!=='tutor' ? <RegistryPage key="tutores" table="tutores" notify={notify}/> : deny}/>
 <Route path="/animais" element={<RegistryPage key="animais" table="animais" notify={notify} openAnimal={role!=='tutor'?openAnimal:undefined} tutorScopeId={tutorScopeId}/>}/>
 <Route path="/catálogo" element={role!=='tutor' ? <RegistryPage key="catálogo" table="catálogo" notify={notify}/> : deny}/>
 <Route path="/agendamentos" element={<Appointments notify={notify} openVisit={setVisit} tutorScopeId={tutorScopeId}/>}/>
 <Route path="/agenda" element={role!=='tutor' ? <Calendar notify={notify}/> : deny}/>
 <Route path="/atendimentos" element={role!=='tutor' ? <Visits notify={notify} openVisit={setVisit}/> : deny}/>
 <Route path="/prontuarios" element={role!=='tutor' ? <RecordsRoute openVisit={setVisit}/> : deny}/>
 <Route path="/financeiro" element={role!=='tutor' ? <Finance notify={notify} openVisit={setVisit}/> : deny}/>
 <Route path="/relatorios" element={role!=='tutor' ? <Reports/> : deny}/>
 <Route path="/configuracoes" element={role!=='tutor' ? <Settings notify={notify}/> : deny}/>
 <Route path="/usuarios" element={role==='admin' ? <Users notify={notify}/> : deny}/>
 <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes>{visit&&<VisitDetail id={visit} onClose={()=>setVisit('')} notify={notify}/>}{toast}</AppLayout>
}
function RecordsRoute({openVisit}:{openVisit:(id:string)=>void}) { const [p]=useSearchParams(); return <Records openVisit={openVisit} animalId={p.get('animal')??undefined}/> }
createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><Protected/></BrowserRouter></React.StrictMode>)
