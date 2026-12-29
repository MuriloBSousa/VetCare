import { useEffect, useState } from "react"
import { Eye, X } from "lucide-react"
import { Badge, Empty, SearchBox, errorMessage, type NoticeFn } from "../components/ui"
import { apiListProntuarios } from "../services/prontuariosApi"
import { apiListPagamentos, apiCreatePagamento, apiCancelarPagamento } from "../services/financeiroApi"
import { apiListAtendimentos } from "../services/atendimentosApi"
import { date, money, normalize } from "../utils/format"

export function Records({ openVisit, animalId }: { openVisit: (id: string) => void; animalId?: string }) {
  const [items, setItems] = useState<any[]>([])
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)
  useEffect(() => { (async () => { try { setItems(await apiListProntuarios(animalId)) } catch (e) { console.error(e) } finally { setLoading(false) } })() }, [animalId])
  const rows = items.filter(p => normalize([p.animal_nome, p.diagnostico, p.queixa].join(" ")).includes(normalize(search)))
  return <>
    <div className="page-heading"><div><div className="eyebrow">ROTINA CLÍNICA</div><h1>Prontuários</h1><p>Histórico clínico dos pacientes (API).</p></div></div>
    <section className="panel">
      <div className="table-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Buscar animal, queixa ou diagnóstico..." /><span className="count">{loading ? "Carregando..." : `${rows.length} registro(s)`}</span></div>
      {!loading && rows.length ? <div className="table-scroll"><table><thead><tr><th>Data</th><th>Animal</th><th>Veterinário</th><th>Queixa</th><th>Diagnóstico</th><th>Ações</th></tr></thead><tbody>{rows.map(p => <tr key={p.id}><td className="strong">{date(p.data_atendimento)}</td><td>{p.animal_nome}</td><td>{p.veterinario_nome}</td><td>{p.queixa || "-"}</td><td>{p.diagnostico || "-"}</td><td><button className="icon-btn" title="Abrir atendimento" onClick={() => openVisit(String(p.atendimento_id))}><Eye size={17} /></button></td></tr>)}</tbody></table></div> : (!loading ? <Empty title="Nenhum prontuário" text="Os prontuários salvos nos atendimentos aparecerão aqui." /> : <div className="empty"><p>Carregando prontuários...</p></div>)}
    </section>
  </>
}

export function Finance({ notify }: { notify: NoticeFn; openVisit?: (id: string) => void }) {
  const [items, setItems] = useState<any[]>([])
  const [meta, setMeta] = useState<any>(null)
  const [atendimentos, setAtendimentos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("")
  const [forma, setForma] = useState("")
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<any>({ atendimento_id: "", valor: "", forma: "pix", status: "pago" })
  const [cancelId, setCancelId] = useState<number | null>(null)
  const [just, setJust] = useState("")

  async function load(p = page) {
    try {
      setLoading(true)
      const [pags, atds] = await Promise.all([
        apiListPagamentos({ q: search, status, forma, page: p, per_page: 10 }),
        apiListAtendimentos(),
      ])
      setItems((pags as any).items || [])
      setMeta((pags as any).meta || { total: (pags as any).total || 0, page: p, per_page: 10, pages: 1 })
      setAtendimentos(atds)
    } catch (e) { notify(errorMessage(e), true) }
    finally { setLoading(false) }
  }

  useEffect(() => { setPage(1) }, [search, status, forma])
  useEffect(() => { void load(page) }, [page, search, status, forma])

  return <>
    <div className="page-heading"><div><div className="eyebrow">GESTÃO</div><h1>Financeiro</h1><p>Pagamentos registrados pela API, com filtros e paginação.</p></div><button className="btn primary" onClick={() => setShowForm(true)}>Registrar pagamento</button></div>
    <section className="panel">
      <div className="table-toolbar">
        <SearchBox value={search} onChange={setSearch} placeholder="Buscar pagamento..." />
        <select value={status} onChange={e => setStatus(e.target.value)}><option value="">Todos os status</option><option value="pago">Pago</option><option value="pendente">Pendente</option><option value="cancelado">Cancelado</option></select>
        <select value={forma} onChange={e => setForma(e.target.value)}><option value="">Todas as formas</option><option value="pix">PIX</option><option value="dinheiro">Dinheiro</option><option value="cartao_credito">Cartão crédito</option><option value="cartao_debito">Cartão débito</option><option value="outro">Outro</option></select>
        <span className="count">{loading ? "Carregando..." : `${meta?.total ?? items.length} registro(s)`}</span>
      </div>
      {!loading && items.length ? <div className="table-scroll"><table><thead><tr><th>Data</th><th>Animal</th><th>Tutor</th><th>Valor</th><th>Forma</th><th>Status</th><th>Ações</th></tr></thead><tbody>{items.map(p => <tr key={p.id}><td className="strong">{date(p.created_at, "dd/MM/yyyy HH:mm")}</td><td>{p.animal_nome || "-"}</td><td>{p.tutor_nome || "-"}</td><td>{money(Number(p.valor || 0))}</td><td>{p.forma}</td><td><Badge value={p.status} /></td><td>{(p.status === "pago" || p.status === "pendente") && <button className="icon-btn danger" title="Cancelar" onClick={() => { setCancelId(p.id); setJust("") }}><X size={17} /></button>}</td></tr>)}</tbody></table></div> : (!loading ? <Empty title="Nenhum pagamento" text="Ajuste os filtros ou registre um pagamento." /> : <div className="empty"><p>Carregando pagamentos...</p></div>)}
      {meta && meta.pages > 1 && <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
        <span className="cell-sub">Página {meta.page} de {meta.pages}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn secondary" disabled={page <= 1 || loading} onClick={() => setPage(p => Math.max(1, p - 1))}>Anterior</button>
          <button className="btn secondary" disabled={page >= meta.pages || loading} onClick={() => setPage(p => p + 1)}>Próxima</button>
        </div>
      </div>}
    </section>

    {showForm && <div className="modal-backdrop"><div className="modal"><div className="modal-header"><div><h2>Registrar pagamento</h2><p>Informe os dados do pagamento.</p></div><button className="icon-btn" onClick={() => setShowForm(false)}><X size={18} /></button></div>
      <form onSubmit={async (e) => { e.preventDefault(); try { await apiCreatePagamento({ atendimento_id: Number(form.atendimento_id), valor: Number(form.valor), forma: form.forma, status: form.status }); notify("Pagamento registrado."); setShowForm(false); setForm({ atendimento_id: "", valor: "", forma: "pix", status: "pago" }); await load(page) } catch (err) { notify(errorMessage(err), true) } }}>
        <div className="form-grid">
          <label className="field full"><span>Atendimento</span><select value={form.atendimento_id} onChange={e => setForm({ ...form, atendimento_id: e.target.value })} required><option value="">Selecione</option>{atendimentos.map((a: any) => <option key={a.id} value={a.id}>#{a.id} - {a.animal_nome} ({a.tutor_nome})</option>)}</select></label>
          <label className="field"><span>Valor</span><input type="number" min="0" step="0.01" value={form.valor} onChange={e => setForm({ ...form, valor: e.target.value })} required /></label>
          <label className="field"><span>Forma</span><select value={form.forma} onChange={e => setForm({ ...form, forma: e.target.value })}><option value="pix">PIX</option><option value="dinheiro">Dinheiro</option><option value="cartao_credito">Cartão de crédito</option><option value="cartao_debito">Cartão de débito</option><option value="outro">Outro</option></select></label>
          <label className="field"><span>Status</span><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}><option value="pago">Pago</option><option value="pendente">Pendente</option></select></label>
        </div>
        <div className="modal-actions"><button type="button" className="btn secondary" onClick={() => setShowForm(false)}>Cancelar</button><button className="btn primary">Salvar</button></div>
      </form></div></div>}

    {cancelId && <div className="modal-backdrop"><div className="modal"><div className="modal-header"><div><h2>Cancelar pagamento</h2><p>Informe a justificativa.</p></div></div>
      <label className="field full"><span>Justificativa</span><textarea value={just} onChange={e => setJust(e.target.value)} /></label>
      <div className="modal-actions"><button className="btn secondary" onClick={() => setCancelId(null)}>Voltar</button><button className="btn destructive" onClick={async () => { try { await apiCancelarPagamento(cancelId, just || "Cancelado pelo usuário"); notify("Pagamento cancelado."); setCancelId(null); await load(page) } catch (e) { notify(errorMessage(e), true) } }}>Cancelar pagamento</button></div>
    </div></div>}
  </>
}
