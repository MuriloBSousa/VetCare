import { useEffect, useState } from 'react'
import { PawPrint, CalendarDays, Stethoscope, ShieldCheck, HeartPulse, Clock3, ChartNoAxesCombined, ArrowRight, CheckCircle2, Menu, X, Star, Sparkles, BadgeCheck, PhoneCall, Mail, MapPin } from 'lucide-react'
import { Login } from './Login'

const img = (n:number) => `/images/landing/Imagem ${n}.jpeg`

export function Landing() {
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'login'|'register'>('login')
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll(); window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      if (params.get('google_error') || sessionStorage.getItem('vetcare.google_error')) {
        setAuthMode('login'); setAuthOpen(true)
      }
    } catch {}
  }, [])

  const openAuth = (mode:'login'|'register') => { setAuthMode(mode); setAuthOpen(true); setMenu(false) }
  const go = (id:string) => { document.getElementById(id)?.scrollIntoView({behavior:'smooth', block:'start'}); setMenu(false) }

  return <div className="landing">
    <header className={`landing-nav ${scrolled ? 'scrolled' : ''}`}>
      <div className="landing-container nav-inner">
        <a className="landing-brand" href="#inicio" onClick={(e)=>{e.preventDefault();go('inicio')}}>
          <div className="brand-mark"><PawPrint size={24} strokeWidth={2.2}/></div>
          <div><strong>VetCare</strong><span>GESTÃO VETERINÁRIA</span></div>
        </a>
        <button className="landing-menu-btn" onClick={()=>setMenu(v=>!v)} aria-label="Menu">{menu ? <X size={22}/> : <Menu size={22}/>}</button>
        <nav className={`landing-links ${menu ? 'open' : ''}`}>
          <button onClick={()=>go('sobre')}>Sobre</button>
          <button onClick={()=>go('recursos')}>Recursos</button>
          <button onClick={()=>go('rotina')}>No dia a dia</button>
          <button onClick={()=>go('contato')}>Contato</button>
          <button className="btn ghost landing-link-login" onClick={()=>openAuth('login')}>Entrar</button>
          <button className="btn primary" onClick={()=>openAuth('register')}>Criar conta</button>
        </nav>
      </div>
    </header>

    <section className="landing-hero" id="inicio">
      <div className="hero-bg-orb orb-a"></div>
      <div className="hero-bg-orb orb-b"></div>
      <div className="landing-container hero-grid">
        <div className="hero-copy reveal">
          <div className="landing-eyebrow"><Sparkles size={14}/> Plataforma completa para clínicas veterinárias</div>
          <h1>Cuidado veterinário com <span className="text-accent">gestão inteligente</span>.</h1>
          <p className="hero-lead">
            O VetCare organiza a rotina da sua clínica em um só lugar: agendamentos, prontuários, tutores, pacientes,
            equipe e financeiro. Mais tempo para o que importa — o cuidado com os animais.
          </p>
          <div className="hero-actions">
            <button className="btn primary btn-lg" onClick={()=>openAuth('register')}>Começar agora <ArrowRight size={18}/></button>
            <button className="btn secondary btn-lg" onClick={()=>go('sobre')}>Conhecer o sistema</button>
          </div>
          <div className="hero-trust">
            <div className="trust-avatars">
              <img src={img(3)} alt="" />
              <img src={img(4)} alt="" />
              <img src={img(1)} alt="" />
            </div>
            <div><div className="trust-stars">{[1,2,3,4,5].map(i=><Star key={i} size={14} fill="#f59e0b" color="#f59e0b"/>)}</div><span>Feito para a rotina real de clínicas e consultórios</span></div>
          </div>
        </div>

        <div className="hero-visual reveal delay-1">
          <div className="hero-photo-card">
            <img src={img(1)} alt="Veterinário com cachorro, gato e passarinho" className="hero-photo-main" />
            <div className="hero-float-card card-a">
              <div className="float-icon teal"><CalendarDays size={18}/></div>
              <div><strong>Agenda organizada</strong><span>Consultas e retornos no lugar certo</span></div>
            </div>
            <div className="hero-float-card card-b">
              <div className="float-icon green"><HeartPulse size={18}/></div>
              <div><strong>Cuidado completo</strong><span>Histórico clínico de cada paciente</span></div>
            </div>
          </div>
        </div>
      </div>
      <div className="hero-wave" aria-hidden="true">
        <svg viewBox="0 0 1440 100" preserveAspectRatio="none"><path d="M0,40 C180,100 360,100 540,70 C720,40 900,-10 1080,20 C1200,40 1380,80 1440,70 L1440,100 L0,100 Z" fill="#f7faf9"/></svg>
      </div>
    </section>

    <section className="landing-stats">
      <div className="landing-container stats-strip">
        {[
          {icon: PawPrint, label:'Pacientes com histórico', value:'Tudo em um só lugar'},
          {icon: Clock3, label:'Rotina mais ágil', value:'Menos papel, mais cuidado'},
          {icon: ShieldCheck, label:'Acesso por perfil', value:'Admin, Veterinário e Tutor'},
          {icon: ChartNoAxesCombined, label:'Visão da clínica', value:'Relatórios e indicadores'},
        ].map((s,i)=>{ const I=s.icon; return <div className="strip-item" key={i}><div className="strip-icon"><I size={20}/></div><div><strong>{s.value}</strong><span>{s.label}</span></div></div> })}
      </div>
    </section>

    <section className="landing-section" id="sobre">
      <div className="landing-container about-grid">
        <div className="about-photos reveal">
          <img src={img(3)} alt="Veterinário em ambiente clínico" className="about-photo a" />
          <img src={img(4)} alt="Veterinário cuidando de gatinho" className="about-photo b" />
          <div className="about-badge">
            <PawPrint size={22}/>
            <div><strong>VetCare</strong><span>Gestão que cuida</span></div>
          </div>
        </div>
        <div className="about-copy reveal delay-1">
          <div className="landing-eyebrow"><HeartPulse size={14}/> Sobre o VetCare</div>
          <h2>Um sistema feito para facilitar a vida de quem cuida.</h2>
          <p>
            O VetCare é um sistema de gestão veterinária criado para organizar o dia a dia de clínicas, consultórios e profissionais
            da área. Ele centraliza informações importantes e transforma processos manuais em fluxos simples, rápidos e seguros.
          </p>
          <p>
            Do primeiro agendamento ao histórico clínico do paciente, tudo fica conectado — ajudando a equipe a atender melhor,
            reduzir falhas e ter mais controle sobre a operação.
          </p>
          <div className="check-list">
            {[
              'Cadastro completo de tutores e animais',
              'Agenda e acompanhamento de atendimentos',
              'Prontuário e histórico clínico organizado',
              'Controle financeiro e relatórios de gestão',
            ].map(t=><div className="check-item" key={t}><CheckCircle2 size={18}/><span>{t}</span></div>)}
          </div>
          <button className="btn primary" onClick={()=>openAuth('register')}>Criar minha conta <ArrowRight size={18}/></button>
        </div>
      </div>
    </section>

    <section className="landing-section soft" id="recursos">
      <div className="landing-container">
        <div className="section-head center reveal">
          <div className="landing-eyebrow"><Sparkles size={14}/> Recursos</div>
          <h2>Tudo o que sua clínica precisa, em um só sistema.</h2>
          <p>Funcionalidades pensadas para tornar o atendimento mais eficiente e a gestão mais tranquila.</p>
        </div>
        <div className="features-grid">
          {[
            {icon:CalendarDays, title:'Agendamentos inteligentes', text:'Organize consultas, retornos e horários com visão clara da agenda e status de cada atendimento.'},
            {icon:Stethoscope, title:'Atendimentos e prontuários', text:'Registre consultas, diagnósticos e observações clínicas com histórico acessível em segundos.'},
            {icon:PawPrint, title:'Pacientes e tutores', text:'Cadastre animais e responsáveis com dados completos para um atendimento mais humano e rápido.'},
            {icon:ChartNoAxesCombined, title:'Relatórios e indicadores', text:'Acompanhe resultados, movimentação e dados importantes para tomar decisões com segurança.'},
            {icon:ShieldCheck, title:'Perfis e permissões', text:'Acesso por perfil (administrador, veterinário e tutor), com mais segurança e organização.'},
            {icon:BadgeCheck, title:'Financeiro e controle', text:'Registre pagamentos e acompanhe o financeiro da clínica com praticidade.'},
          ].map((f,i)=>{ const I=f.icon; return <article className="feature-card reveal" key={i} style={{animationDelay:`${i*0.06}s`}}>
            <div className="feature-icon"><I size={24}/></div>
            <h3>{f.title}</h3>
            <p>{f.text}</p>
          </article> })}
        </div>
      </div>
    </section>

    <section className="landing-section" id="rotina">
      <div className="landing-container routine-grid">
        <div className="routine-copy reveal">
          <div className="landing-eyebrow"><Clock3 size={14}/> No dia a dia</div>
          <h2>Mais organização para a equipe. Mais atenção para os pets.</h2>
          <p>
            O VetCare foi pensado para a rotina real da clínica: recepção, atendimento, registros e acompanhamento.
            Com informações centralizadas, o veterinário ganha agilidade e o tutor tem uma experiência mais clara e confiável.
          </p>
          <div className="routine-steps">
            {[
              {n:'01', title:'Cadastre e organize', text:'Tutores, animais e serviços ficam registrados e fáceis de encontrar.'},
              {n:'02', title:'Agende e atenda', text:'A equipe acompanha a agenda e realiza atendimentos com contexto completo.'},
              {n:'03', title:'Acompanhe resultados', text:'Prontuários, pagamentos e relatórios ajudam na gestão contínua da clínica.'},
            ].map(s=><div className="step" key={s.n}><div className="step-n">{s.n}</div><div><strong>{s.title}</strong><p>{s.text}</p></div></div>)}
          </div>
        </div>
        <div className="routine-visual reveal delay-1">
          <div className="routine-photo-wrap">
            <img src={img(2)} alt="Golden retriever com bolinha em um campo" className="routine-photo" />
            <div className="routine-quote">
              <p>“Tecnologia a serviço do cuidado — para que cada atendimento seja mais simples e eficiente.”</p>
              <span>VetCare</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section className="landing-cta reveal">
      <div className="landing-container cta-box">
        <div>
          <div className="landing-eyebrow light"><PawPrint size={14}/> Pronto para começar?</div>
          <h2>Leve mais organização para sua clínica veterinária.</h2>
          <p>Crie sua conta e comece a usar o VetCare para cuidar melhor da gestão e dos seus pacientes.</p>
        </div>
        <div className="cta-actions">
          <button className="btn primary btn-lg" onClick={()=>openAuth('register')}>Criar conta grátis</button>
          <button className="btn secondary btn-lg light-btn" onClick={()=>openAuth('login')}>Já tenho conta</button>
        </div>
      </div>
    </section>

    <footer className="landing-footer" id="contato">
      <div className="landing-container footer-grid">
        <div className="footer-brand">
          <div className="landing-brand"><div className="brand-mark"><PawPrint size={24} strokeWidth={2.2}/></div><div><strong>VetCare</strong><span>GESTÃO VETERINÁRIA</span></div></div>
          <p>Sistema de gestão veterinária para organizar atendimentos, pacientes e a rotina da clínica com mais eficiência.</p>
        </div>
        <div className="footer-col">
          <h4>Navegação</h4>
          <button onClick={()=>go('sobre')}>Sobre</button>
          <button onClick={()=>go('recursos')}>Recursos</button>
          <button onClick={()=>go('rotina')}>No dia a dia</button>
        </div>
        <div className="footer-col">
          <h4>Contato</h4>
          <span><Mail size={15}/> contato@vetcare.com</span>
          <span><PhoneCall size={15}/> (00) 0000-0000</span>
          <span><MapPin size={15}/> Atendimento local</span>
        </div>
      </div>
      <div className="landing-container footer-bottom">
        <span>© {new Date().getFullYear()} VetCare. Todos os direitos reservados.</span>
        <span>Demonstração local — utilize apenas dados fictícios.</span>
      </div>
    </footer>

    {authOpen && <div className="landing-modal-backdrop" onClick={(e)=>{ if(e.target===e.currentTarget) setAuthOpen(false) }}>
      <div className="landing-modal">
        <button className="landing-modal-close" onClick={()=>setAuthOpen(false)} aria-label="Fechar"><X size={20}/></button>
        <Login initialMode={authMode} embedded />
      </div>
    </div>}
  </div>
}
