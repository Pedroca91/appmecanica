"use client"

import { useEffect, useState, useCallback } from "react"
import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import {
  Building2, Plus, Users, FileText, ClipboardList, Car, DollarSign,
  Search, ToggleLeft, ToggleRight, Edit, ExternalLink, Loader2,
  Shield, Settings, ChevronDown, ChevronUp, X, Eye, EyeOff, Wrench,
  BarChart3, Palette, History, Copy, Phone, Mail, MapPin, Hash,
  UserPlus, Key, CheckCircle, XCircle, AlertTriangle, Globe, CreditCard,
  Layers, Activity, ArrowUpRight, TrendingUp, Clock, RefreshCw, UserCog, Lock
} from "lucide-react"

type TabType = 'visao-geral' | 'oficinas' | 'usuarios' | 'planos' | 'identidade' | 'auditoria' | 'configuracoes'

interface OficinaItem {
  id: string; nome: string; slug: string | null; cnpj: string | null
  telefone: string | null; whatsapp: string | null; email: string | null
  endereco: string | null; corPrimaria: string | null; corSecundaria: string | null
  corFundo: string | null; corTexto: string | null
  ativo: boolean; plano: string | null; createdAt: string
  limiteUsuarios: number; limiteOrcamentos: number; limiteOS: number
  modulosAtivos: any; textoLoginTitulo: string | null; textoLoginSubtitulo: string | null
  logoPath: string | null; bannerPath: string | null
  user: { id: string; name: string | null; email: string } | null
  _count: { clientes: number; veiculos: number; orcamentos: number; ordensServico: number; usuarios: number }
}

interface UserItem {
  id: string; name: string | null; email: string; role: string; createdAt: string
  oficinaId: string | null; oficina: { nome: string } | null
}

interface AuditItem {
  id: string; userEmail: string | null; action: string; entity: string | null
  entityId: string | null; details: string | null; createdAt: string
}

interface Stats {
  totalOficinas: number; oficinasAtivas: number; oficinasInativas: number
  totalUsuarios: number; totalClientes: number; totalVeiculos: number
  totalOrcamentos: number; totalOS: number; totalRecebido: number; totalAReceber: number
}

const TABS: { key: TabType; label: string; icon: any }[] = [
  { key: 'visao-geral', label: 'Visão Geral', icon: BarChart3 },
  { key: 'oficinas', label: 'Oficinas', icon: Building2 },
  { key: 'usuarios', label: 'Usuários', icon: Users },
  { key: 'planos', label: 'Planos e Limites', icon: CreditCard },
  { key: 'identidade', label: 'Identidade Visual', icon: Palette },
  { key: 'auditoria', label: 'Auditoria', icon: History },
  { key: 'configuracoes', label: 'Configurações', icon: Settings },
]

const ROLES: Record<string, string> = {
  admin: 'Admin da Oficina', user: 'Funcionário', financeiro: 'Financeiro',
  atendente: 'Atendente', mecanico: 'Mecânico',
}

const AUDIT_LABELS: Record<string, { label: string; color: string }> = {
  OFICINA_CREATED: { label: 'Oficina criada', color: 'text-green-400' },
  OFICINA_UPDATED: { label: 'Oficina editada', color: 'text-blue-400' },
  OFICINA_ACTIVATED: { label: 'Oficina ativada', color: 'text-green-400' },
  OFICINA_DEACTIVATED: { label: 'Oficina desativada', color: 'text-red-400' },
  USER_CREATED: { label: 'Usuário criado', color: 'text-green-400' },
  USER_UPDATED: { label: 'Usuário editado', color: 'text-blue-400' },
}

const fmt = (n: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n)
const fmtDate = (d: string) => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
const fmtDateTime = (d: string) => new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })

const inputCls = "w-full h-10 px-3 rounded-lg bg-white/[0.05] border border-white/[0.08] text-white text-sm focus:outline-none focus:ring-2 focus:ring-red-500/40 placeholder:text-gray-600"
const labelCls = "text-xs text-gray-400 mb-1 block font-medium"

export default function SuperAdminPage() {
  const { data: session, status } = useSession() || {}
  const router = useRouter()
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState<TabType>('visao-geral')
  const [oficinas, setOficinas] = useState<OficinaItem[]>([])
  const [users, setUsers] = useState<UserItem[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditItem[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  // Modals
  const [showCreate, setShowCreate] = useState(false)
  const [showEditOficina, setShowEditOficina] = useState<OficinaItem | null>(null)
  const [showEditIdentidade, setShowEditIdentidade] = useState<OficinaItem | null>(null)
  const [showUserModal, setShowUserModal] = useState<{ mode: 'create' | 'edit'; user?: UserItem; oficinaId?: string } | null>(null)
  const [showOficinaUsers, setShowOficinaUsers] = useState<OficinaItem | null>(null)
  const [showPlanos, setShowPlanos] = useState<OficinaItem | null>(null)

  // Form states
  const [creating, setCreating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState(getEmptyForm())
  const [editForm, setEditForm] = useState<any>({})
  const [identForm, setIdentForm] = useState<any>({})
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'user' })
  const [planosForm, setPlanosForm] = useState<any>({})
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  function getEmptyForm() {
    return {
      nome: "", slug: "", cnpj: "", telefone: "", whatsapp: "", email: "", endereco: "",
      corPrimaria: "#dc2626", corSecundaria: "#000000", corFundo: "#1a0a0a", corTexto: "#ffffff",
      plano: "basico", limiteUsuarios: 5, limiteOrcamentos: 0, limiteOS: 0,
      textoLoginTitulo: "", textoLoginSubtitulo: "",
      adminNome: "", adminEmail: "", adminSenha: "",
    }
  }

  const fetchAll = useCallback(async () => {
    try {
      const [oRes, sRes] = await Promise.all([
        fetch('/api/super-admin/oficinas'),
        fetch('/api/super-admin/stats'),
      ])
      if (oRes.ok) { const d = await oRes.json(); setOficinas(d.oficinas) }
      if (sRes.ok) { const d = await sRes.json(); setStats(d) }
    } catch (e) { console.error(e) } finally { setLoading(false) }
  }, [])

  const fetchUsers = useCallback(async (oficinaId?: string) => {
    try {
      const url = oficinaId ? `/api/super-admin/users?oficinaId=${oficinaId}` : '/api/super-admin/users'
      const res = await fetch(url)
      if (res.ok) { const d = await res.json(); setUsers(d.users) }
    } catch (e) { console.error(e) }
  }, [])

  const fetchAudit = useCallback(async () => {
    try {
      const res = await fetch('/api/super-admin/audit?limit=100')
      if (res.ok) { const d = await res.json(); setAuditLogs(d.logs) }
    } catch (e) { console.error(e) }
  }, [])

  useEffect(() => {
    if (status === 'unauthenticated') router.replace('/login')
    if (status === 'authenticated' && (session?.user as any)?.role !== 'super_admin') router.replace('/dashboard')
    if (status === 'authenticated' && (session?.user as any)?.role === 'super_admin') fetchAll()
  }, [status, session, router, fetchAll])

  useEffect(() => {
    if (activeTab === 'usuarios') fetchUsers()
    if (activeTab === 'auditoria') fetchAudit()
  }, [activeTab, fetchUsers, fetchAudit])

  const autoSlug = (nome: string) => nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await fetch('/api/super-admin/oficinas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      const data = await res.json()
      if (!res.ok) { toast({ title: 'Erro', description: data.error, variant: 'destructive' }); return }
      toast({ title: 'Oficina criada!', description: `${data.oficina.nome} criada com sucesso.` })
      setShowCreate(false); setForm(getEmptyForm()); fetchAll()
    } catch { toast({ title: 'Erro', description: 'Erro ao criar oficina', variant: 'destructive' }) }
    finally { setCreating(false) }
  }

  const handleEditOficina = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!showEditOficina) return
    setSaving(true)
    try {
      const res = await fetch(`/api/super-admin/oficinas/${showEditOficina.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editForm) })
      if (res.ok) { toast({ title: 'Oficina atualizada!' }); setShowEditOficina(null); fetchAll() }
      else { const d = await res.json(); toast({ title: 'Erro', description: d.error, variant: 'destructive' }) }
    } catch { toast({ title: 'Erro', variant: 'destructive' }) }
    finally { setSaving(false) }
  }

  const handleEditIdentidade = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!showEditIdentidade) return
    setSaving(true)
    try {
      const res = await fetch(`/api/super-admin/oficinas/${showEditIdentidade.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(identForm) })
      if (res.ok) { toast({ title: 'Identidade visual atualizada!' }); setShowEditIdentidade(null); fetchAll() }
      else { const d = await res.json(); toast({ title: 'Erro', description: d.error, variant: 'destructive' }) }
    } catch { toast({ title: 'Erro', variant: 'destructive' }) }
    finally { setSaving(false) }
  }

  const handleSavePlanos = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!showPlanos) return
    setSaving(true)
    try {
      const res = await fetch(`/api/super-admin/oficinas/${showPlanos.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(planosForm) })
      if (res.ok) { toast({ title: 'Plano e limites atualizados!' }); setShowPlanos(null); fetchAll() }
      else { const d = await res.json(); toast({ title: 'Erro', description: d.error, variant: 'destructive' }) }
    } catch { toast({ title: 'Erro', variant: 'destructive' }) }
    finally { setSaving(false) }
  }

  const handleUserSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!showUserModal) return
    setSaving(true)
    try {
      if (showUserModal.mode === 'create') {
        const res = await fetch('/api/super-admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...userForm, oficinaId: showUserModal.oficinaId }) })
        const d = await res.json()
        if (!res.ok) { toast({ title: 'Erro', description: d.error, variant: 'destructive' }); return }
        toast({ title: 'Usuário criado!' })
      } else if (showUserModal.user) {
        const payload: any = { name: userForm.name, email: userForm.email, role: userForm.role }
        if (userForm.password) payload.password = userForm.password
        const res = await fetch(`/api/super-admin/users/${showUserModal.user.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        const d = await res.json()
        if (!res.ok) { toast({ title: 'Erro', description: d.error, variant: 'destructive' }); return }
        toast({ title: 'Usuário atualizado!' })
      }
      setShowUserModal(null)
      if (showOficinaUsers) fetchUsers(showOficinaUsers.id)
      else fetchUsers()
    } catch { toast({ title: 'Erro', variant: 'destructive' }) }
    finally { setSaving(false) }
  }

  const toggleAtivo = async (id: string, ativo: boolean) => {
    try {
      const res = await fetch(`/api/super-admin/oficinas/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ativo: !ativo }) })
      if (res.ok) { fetchAll(); toast({ title: ativo ? 'Oficina desativada' : 'Oficina ativada' }) }
    } catch { toast({ title: 'Erro', variant: 'destructive' }) }
  }

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    toast({ title: `${label} copiado!` })
  }

  const filtered = oficinas.filter(o =>
    o.nome.toLowerCase().includes(search.toLowerCase()) ||
    o.slug?.toLowerCase().includes(search.toLowerCase()) ||
    o.email?.toLowerCase().includes(search.toLowerCase()) ||
    o.user?.email?.toLowerCase().includes(search.toLowerCase())
  )

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-red-500 mx-auto mb-3" />
          <p className="text-sm text-gray-500">Carregando painel...</p>
        </div>
      </div>
    )
  }

  // ========== RENDER ==========
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-white/[0.06] bg-gray-950/90 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-red-600 to-red-800 p-2 rounded-xl shadow-lg shadow-red-900/30">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-base font-bold tracking-tight">Gestão de Oficinas Mecânicas LP</h1>
                <p className="text-[10px] text-gray-500 uppercase tracking-widest">Super Admin — Painel de Gerenciamento</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => { fetchAll(); toast({ title: 'Dados atualizados!' }) }} className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors" title="Atualizar dados">
                <RefreshCw className="h-4 w-4" />
              </button>
              <button onClick={() => setShowCreate(true)} className="hidden sm:flex items-center gap-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-sm font-medium px-4 py-2 rounded-xl transition-all shadow-lg shadow-red-900/20">
                <Plus className="h-4 w-4" /> Nova Oficina
              </button>
              <button onClick={() => signOut({ callbackUrl: '/login' })} className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition-colors" title="Sair">
                <Lock className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <nav className="border-b border-white/[0.06] bg-gray-950/50 backdrop-blur-sm overflow-x-auto">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 -mb-px">
            {TABS.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all whitespace-nowrap ${
                  activeTab === tab.key
                    ? 'border-red-500 text-white'
                    : 'border-transparent text-gray-500 hover:text-gray-300 hover:border-gray-700'
                }`}
              >
                <tab.icon className="h-4 w-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Mobile: Nova Oficina */}
        <button onClick={() => setShowCreate(true)} className="sm:hidden w-full flex items-center justify-center gap-2 bg-gradient-to-r from-red-600 to-red-700 text-white text-sm font-medium px-4 py-3 rounded-xl mb-6 shadow-lg shadow-red-900/20">
          <Plus className="h-4 w-4" /> Nova Oficina
        </button>

        {/* ===== TAB: Visão Geral ===== */}
        {activeTab === 'visao-geral' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {[
                { label: 'Oficinas', value: stats.totalOficinas, sub: `${stats.oficinasAtivas} ativas`, icon: Building2, color: 'from-red-600 to-red-800', textColor: 'text-red-400' },
                { label: 'Usuários', value: stats.totalUsuarios, sub: 'internos', icon: Users, color: 'from-blue-600 to-blue-800', textColor: 'text-blue-400' },
                { label: 'Clientes', value: stats.totalClientes, sub: 'cadastrados', icon: UserCog, color: 'from-emerald-600 to-emerald-800', textColor: 'text-emerald-400' },
                { label: 'Veículos', value: stats.totalVeiculos, sub: 'cadastrados', icon: Car, color: 'from-amber-600 to-amber-800', textColor: 'text-amber-400' },
                { label: 'Orçamentos', value: stats.totalOrcamentos, sub: 'criados', icon: FileText, color: 'from-violet-600 to-violet-800', textColor: 'text-violet-400' },
                { label: 'Ordens de Serviço', value: stats.totalOS, sub: 'criadas', icon: ClipboardList, color: 'from-cyan-600 to-cyan-800', textColor: 'text-cyan-400' },
                { label: 'Total Recebido', value: fmt(stats.totalRecebido), sub: 'pagamentos', icon: DollarSign, color: 'from-green-600 to-green-800', textColor: 'text-green-400', isCurrency: true },
                { label: 'A Receber', value: fmt(stats.totalAReceber), sub: 'em aberto', icon: TrendingUp, color: 'from-orange-600 to-orange-800', textColor: 'text-orange-400', isCurrency: true },
                { label: 'Oficinas Inativas', value: stats.oficinasInativas, sub: 'desativadas', icon: XCircle, color: 'from-gray-600 to-gray-800', textColor: 'text-gray-400' },
                { label: 'Capacidade', value: `${stats.oficinasAtivas}/${stats.totalOficinas}`, sub: 'utilização', icon: Activity, color: 'from-pink-600 to-pink-800', textColor: 'text-pink-400' },
              ].map((s, i) => (
                <div key={i} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 hover:bg-white/[0.04] transition-all">
                  <div className="flex items-center gap-2 mb-3">
                    <div className={`bg-gradient-to-br ${s.color} p-1.5 rounded-lg`}>
                      <s.icon className="h-3.5 w-3.5 text-white" />
                    </div>
                    <span className="text-[11px] text-gray-500 font-medium">{s.label}</span>
                  </div>
                  <p className={`text-xl font-bold ${s.textColor}`}>{s.value}</p>
                  <p className="text-[10px] text-gray-600 mt-0.5">{s.sub}</p>
                </div>
              ))}
            </div>

            {/* Quick list of oficinas */}
            <div>
              <h3 className="text-sm font-semibold text-gray-300 mb-3 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-red-400" /> Oficinas Recentes
              </h3>
              <div className="space-y-2">
                {oficinas.slice(0, 5).map(o => (
                  <div key={o.id} className="flex items-center justify-between p-3 rounded-xl border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04] transition-all">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0" style={{ background: `linear-gradient(135deg, ${o.corPrimaria || '#dc2626'}, ${o.corSecundaria || '#000'})` }}>
                        {o.nome.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{o.nome}</p>
                        <p className="text-[11px] text-gray-500">{o.user?.email || 'N/A'} · {o._count.orcamentos} orç. · {o._count.ordensServico} OS</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${o.ativo ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
                        {o.ativo ? 'Ativa' : 'Inativa'}
                      </span>
                      <button onClick={() => setActiveTab('oficinas')} className="p-1.5 rounded-lg hover:bg-white/10 text-gray-500">
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ===== TAB: Oficinas ===== */}
        {activeTab === 'oficinas' && (
          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <input type="text" placeholder="Buscar oficina por nome, slug, email..." value={search} onChange={(e) => setSearch(e.target.value)}
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white placeholder:text-gray-600 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/40" />
            </div>

            {/* Oficinas Grid */}
            <div className="space-y-3">
              {filtered.map(oficina => (
                <div key={oficina.id} className={`rounded-2xl border ${oficina.ativo ? 'border-white/[0.06]' : 'border-red-900/20 opacity-70'} bg-white/[0.02] hover:bg-white/[0.04] transition-all overflow-hidden`}>
                  <div className="p-5">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      {/* Info */}
                      <div className="flex items-start gap-4 min-w-0 flex-1">
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-lg" style={{ background: `linear-gradient(135deg, ${oficina.corPrimaria || '#dc2626'}, ${oficina.corSecundaria || '#000'})` }}>
                          {oficina.nome.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-white truncate">{oficina.nome}</h3>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${oficina.ativo ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
                              {oficina.ativo ? 'Ativa' : 'Inativa'}
                            </span>
                            {oficina.plano && <span className="text-[10px] bg-white/10 text-gray-400 px-2 py-0.5 rounded-full capitalize">{oficina.plano}</span>}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-gray-500">
                            {oficina.slug && <span className="flex items-center gap-1"><Globe className="h-3 w-3" />/entrar/{oficina.slug}</span>}
                            {oficina.user && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{oficina.user.email}</span>}
                            {oficina.whatsapp && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{oficina.whatsapp}</span>}
                            {oficina.cnpj && <span className="flex items-center gap-1"><Hash className="h-3 w-3" />{oficina.cnpj}</span>}
                            <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{fmtDate(oficina.createdAt)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Stats row */}
                      <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400 shrink-0">
                        {[
                          { icon: Users, val: oficina._count.usuarios, label: 'Usuários' },
                          { icon: UserCog, val: oficina._count.clientes, label: 'Clientes' },
                          { icon: Car, val: oficina._count.veiculos, label: 'Veículos' },
                          { icon: FileText, val: oficina._count.orcamentos, label: 'Orç.' },
                          { icon: ClipboardList, val: oficina._count.ordensServico, label: 'OS' },
                        ].map((s, i) => (
                          <div key={i} className="flex items-center gap-1.5" title={s.label}>
                            <s.icon className="h-3.5 w-3.5" />
                            <span className="font-medium">{s.val}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-white/[0.04]">
                      <button onClick={() => { setEditForm({ nome: oficina.nome, slug: oficina.slug, cnpj: oficina.cnpj, telefone: oficina.telefone, whatsapp: oficina.whatsapp, email: oficina.email, endereco: oficina.endereco }); setShowEditOficina(oficina) }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-white/[0.06] transition-all">
                        <Edit className="h-3.5 w-3.5" /> Editar
                      </button>
                      <button onClick={() => { setIdentForm({ corPrimaria: oficina.corPrimaria || '#dc2626', corSecundaria: oficina.corSecundaria || '#000', corFundo: oficina.corFundo || '#1a0a0a', corTexto: oficina.corTexto || '#fff', textoLoginTitulo: oficina.textoLoginTitulo || '', textoLoginSubtitulo: oficina.textoLoginSubtitulo || '' }); setShowEditIdentidade(oficina) }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-white/[0.06] transition-all">
                        <Palette className="h-3.5 w-3.5" /> Visual
                      </button>
                      <button onClick={() => { setShowOficinaUsers(oficina); fetchUsers(oficina.id) }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-white/[0.06] transition-all">
                        <Users className="h-3.5 w-3.5" /> Usuários
                      </button>
                      <button onClick={() => { setPlanosForm({ plano: oficina.plano || 'basico', limiteUsuarios: oficina.limiteUsuarios, limiteOrcamentos: oficina.limiteOrcamentos, limiteOS: oficina.limiteOS }); setShowPlanos(oficina) }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-white/[0.06] transition-all">
                        <CreditCard className="h-3.5 w-3.5" /> Plano
                      </button>
                      <button onClick={() => toggleAtivo(oficina.id, oficina.ativo)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all ${oficina.ativo ? 'text-red-400 hover:bg-red-900/20' : 'text-green-400 hover:bg-green-900/20'}`}>
                        {oficina.ativo ? <><ToggleRight className="h-3.5 w-3.5" /> Desativar</> : <><ToggleLeft className="h-3.5 w-3.5" /> Ativar</>}
                      </button>
                      {oficina.slug && (
                        <button onClick={() => copyText(`${window.location.origin}/entrar/${oficina.slug}`, 'Link de login')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-white/[0.06] transition-all">
                          <Copy className="h-3.5 w-3.5" /> Link Login
                        </button>
                      )}
                      {oficina.slug && (
                        <button onClick={() => window.open(`/entrar/${oficina.slug}`, '_blank')}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-white/[0.06] transition-all">
                          <ExternalLink className="h-3.5 w-3.5" /> Abrir Login
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {filtered.length === 0 && <p className="text-center text-gray-600 py-12">Nenhuma oficina encontrada.</p>}
            </div>
          </div>
        )}

        {/* ===== TAB: Usuários ===== */}
        {activeTab === 'usuarios' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-300">Todos os Usuários da Plataforma</h3>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-white/[0.06]">
              <table className="w-full text-sm">
                <thead className="bg-white/[0.03]">
                  <tr className="text-left text-xs text-gray-500">
                    <th className="px-4 py-3 font-medium">Usuário</th>
                    <th className="px-4 py-3 font-medium">Oficina</th>
                    <th className="px-4 py-3 font-medium">Função</th>
                    <th className="px-4 py-3 font-medium">Criado em</th>
                    <th className="px-4 py-3 font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-white/[0.03]">
                      <td className="px-4 py-3">
                        <p className="font-medium text-white">{u.name || 'Sem nome'}</p>
                        <p className="text-xs text-gray-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-400">{u.oficina?.nome || '-'}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-gray-300 capitalize">{ROLES[u.role] || u.role}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">{fmtDate(u.createdAt)}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => { setUserForm({ name: u.name || '', email: u.email, password: '', role: u.role }); setShowUserModal({ mode: 'edit', user: u }) }}
                          className="p-1.5 rounded-lg hover:bg-white/10 text-gray-500 hover:text-white">
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {users.length === 0 && <p className="text-center text-gray-600 py-8">Nenhum usuário encontrado.</p>}
            </div>
          </div>
        )}

        {/* ===== TAB: Planos e Limites ===== */}
        {activeTab === 'planos' && (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-300">Planos e Limites por Oficina</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {oficinas.map(o => (
                <div key={o.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 hover:bg-white/[0.04] transition-all">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm" style={{ background: `linear-gradient(135deg, ${o.corPrimaria || '#dc2626'}, ${o.corSecundaria || '#000'})` }}>
                        {o.nome.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{o.nome}</p>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full capitalize ${o.plano === 'premium' ? 'bg-amber-900/30 text-amber-400' : o.plano === 'profissional' ? 'bg-blue-900/30 text-blue-400' : 'bg-gray-800 text-gray-400'}`}>
                          {o.plano || 'básico'}
                        </span>
                      </div>
                    </div>
                    <button onClick={() => { setPlanosForm({ plano: o.plano || 'basico', limiteUsuarios: o.limiteUsuarios, limiteOrcamentos: o.limiteOrcamentos, limiteOS: o.limiteOS }); setShowPlanos(o) }}
                      className="p-2 rounded-lg hover:bg-white/10 text-gray-500 hover:text-white transition-all"><Edit className="h-4 w-4" /></button>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-lg bg-white/[0.03] p-2">
                      <p className="text-lg font-bold text-white">{o._count.usuarios}/{o.limiteUsuarios}</p>
                      <p className="text-[10px] text-gray-500">Usuários</p>
                    </div>
                    <div className="rounded-lg bg-white/[0.03] p-2">
                      <p className="text-lg font-bold text-white">{o._count.orcamentos}/{o.limiteOrcamentos || '∞'}</p>
                      <p className="text-[10px] text-gray-500">Orçamentos</p>
                    </div>
                    <div className="rounded-lg bg-white/[0.03] p-2">
                      <p className="text-lg font-bold text-white">{o._count.ordensServico}/{o.limiteOS || '∞'}</p>
                      <p className="text-[10px] text-gray-500">OS</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===== TAB: Identidade Visual ===== */}
        {activeTab === 'identidade' && (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-300">Identidade Visual por Oficina</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {oficinas.map(o => (
                <div key={o.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden hover:bg-white/[0.04] transition-all">
                  {/* Preview bar */}
                  <div className="h-14 flex items-center px-4 gap-2" style={{ background: `linear-gradient(to right, ${o.corPrimaria || '#dc2626'}, ${o.corSecundaria || '#000'})` }}>
                    <div className="bg-white/20 p-1.5 rounded-lg"><Wrench className="h-4 w-4 text-white" /></div>
                    <span className="text-white font-semibold text-sm truncate">{o.nome}</span>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-3">
                      {[o.corPrimaria, o.corSecundaria, o.corFundo, o.corTexto].map((c, i) => (
                        <div key={i} className="flex items-center gap-1">
                          <div className="w-5 h-5 rounded border border-white/20" style={{ backgroundColor: c || '#000' }} />
                          <span className="text-[10px] text-gray-500">{c}</span>
                        </div>
                      ))}
                    </div>
                    {o.textoLoginTitulo && <p className="text-xs text-gray-400 mb-1">Título: {o.textoLoginTitulo}</p>}
                    <button onClick={() => { setIdentForm({ corPrimaria: o.corPrimaria || '#dc2626', corSecundaria: o.corSecundaria || '#000', corFundo: o.corFundo || '#1a0a0a', corTexto: o.corTexto || '#fff', textoLoginTitulo: o.textoLoginTitulo || '', textoLoginSubtitulo: o.textoLoginSubtitulo || '' }); setShowEditIdentidade(o) }}
                      className="w-full mt-2 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs text-gray-400 hover:text-white hover:bg-white/[0.06] border border-white/[0.06] transition-all">
                      <Palette className="h-3.5 w-3.5" /> Personalizar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===== TAB: Auditoria ===== */}
        {activeTab === 'auditoria' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-300">Log de Atividades</h3>
              <button onClick={fetchAudit} className="text-xs text-gray-500 hover:text-white flex items-center gap-1"><RefreshCw className="h-3 w-3" /> Atualizar</button>
            </div>
            {auditLogs.length === 0 ? (
              <div className="text-center py-16">
                <History className="h-10 w-10 text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500">Nenhuma atividade registrada ainda.</p>
                <p className="text-xs text-gray-600 mt-1">As ações administrativas serão registradas aqui automaticamente.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {auditLogs.map(log => {
                  const info = AUDIT_LABELS[log.action] || { label: log.action, color: 'text-gray-400' }
                  let details: any = {}
                  try { details = JSON.parse(log.details || '{}') } catch {}
                  return (
                    <div key={log.id} className="flex items-start gap-3 p-3 rounded-xl border border-white/[0.04] bg-white/[0.02] hover:bg-white/[0.04] transition-all">
                      <div className="mt-0.5">
                        <Activity className={`h-4 w-4 ${info.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm"><span className={`font-medium ${info.color}`}>{info.label}</span></p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {log.userEmail && <span>por {log.userEmail}</span>}
                          {details.nome && <span> · {details.nome}</span>}
                          {details.email && <span> · {details.email}</span>}
                        </p>
                      </div>
                      <span className="text-[10px] text-gray-600 whitespace-nowrap">{fmtDateTime(log.createdAt)}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* ===== TAB: Configurações ===== */}
        {activeTab === 'configuracoes' && (
          <div className="text-center py-20">
            <Settings className="h-12 w-12 text-gray-700 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-400 mb-2">Configurações da Plataforma</h3>
            <p className="text-sm text-gray-600 max-w-md mx-auto">
              Esta seção está em desenvolvimento. Em breve você poderá configurar parâmetros globais da plataforma, módulos padrão, templates e integrações.
            </p>
          </div>
        )}
      </main>

      {/* ===== MODALS ===== */}

      {/* Modal: Criar Oficina */}
      {showCreate && (
        <ModalWrapper onClose={() => setShowCreate(false)} title="Nova Oficina">
          <form onSubmit={handleCreate} className="p-6 space-y-5 overflow-y-auto max-h-[70vh]">
            <Section title="Dados da Oficina">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div><label className={labelCls}>Nome *</label><input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value, slug: autoSlug(e.target.value) })} className={inputCls} placeholder="Nome da oficina" /></div>
                <div><label className={labelCls}>Slug (URL) *</label><input required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={inputCls} placeholder="nome-da-oficina" /></div>
                <div><label className={labelCls}>CNPJ</label><input value={form.cnpj} onChange={(e) => setForm({ ...form, cnpj: e.target.value })} className={inputCls} placeholder="00.000.000/0000-00" /></div>
                <div><label className={labelCls}>Telefone</label><input value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} className={inputCls} placeholder="(11) 0000-0000" /></div>
                <div><label className={labelCls}>WhatsApp</label><input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className={inputCls} placeholder="(11) 90000-0000" /></div>
                <div><label className={labelCls}>Email</label><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputCls} placeholder="contato@oficina.com" /></div>
                <div className="col-span-full"><label className={labelCls}>Endereço</label><input value={form.endereco} onChange={(e) => setForm({ ...form, endereco: e.target.value })} className={inputCls} placeholder="Rua, número, bairro, cidade" /></div>
              </div>
            </Section>
            <Section title="Identidade Visual">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {([['Cor Primária', 'corPrimaria'], ['Cor Secundária', 'corSecundaria'], ['Cor Fundo', 'corFundo'], ['Cor Texto', 'corTexto']] as const).map(([label, key]) => (
                  <div key={key}><label className={labelCls}>{label}</label><div className="flex items-center gap-2"><input type="color" value={(form as any)[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="w-8 h-8 rounded cursor-pointer bg-transparent border-0" /><span className="text-xs text-gray-500">{(form as any)[key]}</span></div></div>
                ))}
              </div>
            </Section>
            <Section title="Limites e Plano">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div><label className={labelCls}>Plano</label><select value={form.plano} onChange={(e) => setForm({ ...form, plano: e.target.value })} className={inputCls}><option value="basico">Básico</option><option value="profissional">Profissional</option><option value="premium">Premium</option></select></div>
                <div><label className={labelCls}>Limite Usuários</label><input type="number" value={form.limiteUsuarios} onChange={(e) => setForm({ ...form, limiteUsuarios: parseInt(e.target.value) || 5 })} className={inputCls} /></div>
                <div><label className={labelCls}>Limite Orç. (0=ilim.)</label><input type="number" value={form.limiteOrcamentos} onChange={(e) => setForm({ ...form, limiteOrcamentos: parseInt(e.target.value) || 0 })} className={inputCls} /></div>
                <div><label className={labelCls}>Limite OS (0=ilim.)</label><input type="number" value={form.limiteOS} onChange={(e) => setForm({ ...form, limiteOS: parseInt(e.target.value) || 0 })} className={inputCls} /></div>
              </div>
            </Section>
            <Section title="Administrador da Oficina">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div><label className={labelCls}>Nome *</label><input required value={form.adminNome} onChange={(e) => setForm({ ...form, adminNome: e.target.value })} className={inputCls} placeholder="Nome do admin" /></div>
                <div><label className={labelCls}>Email *</label><input required type="email" value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} className={inputCls} placeholder="admin@oficina.com" /></div>
                <div><label className={labelCls}>Senha *</label>
                  <div className="relative"><input required type={showPassword ? 'text' : 'password'} value={form.adminSenha} onChange={(e) => setForm({ ...form, adminSenha: e.target.value })} className={inputCls} placeholder="Mínimo 6 caracteres" minLength={6} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300" tabIndex={-1}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
                </div>
              </div>
            </Section>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-gray-400 hover:text-white rounded-lg hover:bg-white/5">Cancelar</button>
              <button type="submit" disabled={creating} className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-sm font-medium px-6 py-2 rounded-xl disabled:opacity-50">
                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} {creating ? 'Criando...' : 'Criar Oficina'}
              </button>
            </div>
          </form>
        </ModalWrapper>
      )}

      {/* Modal: Editar Oficina */}
      {showEditOficina && (
        <ModalWrapper onClose={() => setShowEditOficina(null)} title={`Editar: ${showEditOficina.nome}`}>
          <form onSubmit={handleEditOficina} className="p-6 space-y-4 overflow-y-auto max-h-[70vh]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div><label className={labelCls}>Nome</label><input value={editForm.nome || ''} onChange={(e) => setEditForm({ ...editForm, nome: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Slug</label><input value={editForm.slug || ''} onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>CNPJ</label><input value={editForm.cnpj || ''} onChange={(e) => setEditForm({ ...editForm, cnpj: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Telefone</label><input value={editForm.telefone || ''} onChange={(e) => setEditForm({ ...editForm, telefone: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>WhatsApp</label><input value={editForm.whatsapp || ''} onChange={(e) => setEditForm({ ...editForm, whatsapp: e.target.value })} className={inputCls} /></div>
              <div><label className={labelCls}>Email</label><input value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className={inputCls} /></div>
              <div className="col-span-full"><label className={labelCls}>Endereço</label><input value={editForm.endereco || ''} onChange={(e) => setEditForm({ ...editForm, endereco: e.target.value })} className={inputCls} /></div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowEditOficina(null)} className="px-4 py-2 text-sm text-gray-400 hover:text-white rounded-lg hover:bg-white/5">Cancelar</button>
              <button type="submit" disabled={saving} className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-red-700 text-white text-sm font-medium px-6 py-2 rounded-xl disabled:opacity-50">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />} Salvar
              </button>
            </div>
          </form>
        </ModalWrapper>
      )}

      {/* Modal: Identidade Visual */}
      {showEditIdentidade && (
        <ModalWrapper onClose={() => setShowEditIdentidade(null)} title={`Visual: ${showEditIdentidade.nome}`}>
          <form onSubmit={handleEditIdentidade} className="p-6 space-y-5 overflow-y-auto max-h-[70vh]">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {([['Cor Primária', 'corPrimaria'], ['Cor Secundária', 'corSecundaria'], ['Cor Fundo', 'corFundo'], ['Cor Texto', 'corTexto']] as const).map(([label, key]) => (
                <div key={key}><label className={labelCls}>{label}</label><div className="flex items-center gap-2"><input type="color" value={identForm[key] || '#000'} onChange={(e) => setIdentForm({ ...identForm, [key]: e.target.value })} className="w-10 h-10 rounded cursor-pointer bg-transparent border-0" /><span className="text-xs text-gray-500">{identForm[key]}</span></div></div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div><label className={labelCls}>Título do Login</label><input value={identForm.textoLoginTitulo || ''} onChange={(e) => setIdentForm({ ...identForm, textoLoginTitulo: e.target.value })} className={inputCls} placeholder="Gestão completa..." /></div>
              <div><label className={labelCls}>Subtítulo do Login</label><input value={identForm.textoLoginSubtitulo || ''} onChange={(e) => setIdentForm({ ...identForm, textoLoginSubtitulo: e.target.value })} className={inputCls} placeholder="para sua oficina" /></div>
            </div>
            {/* Preview */}
            <div>
              <label className={labelCls}>Prévia do Header</label>
              <div className="h-14 rounded-xl flex items-center px-4 gap-2 shadow-lg" style={{ background: `linear-gradient(to right, ${identForm.corPrimaria || '#dc2626'}, ${identForm.corSecundaria || '#000'})` }}>
                <div className="bg-white/20 p-1.5 rounded-lg"><Wrench className="h-4 w-4 text-white" /></div>
                <span className="text-white font-semibold text-sm">{showEditIdentidade.nome}</span>
              </div>
            </div>
            <div>
              <label className={labelCls}>Prévia do Login</label>
              <div className="rounded-xl p-6 text-center" style={{ backgroundColor: identForm.corFundo || '#1a0a0a' }}>
                <p className="font-bold text-lg" style={{ color: identForm.corTexto || '#fff' }}>{identForm.textoLoginTitulo || showEditIdentidade.nome}</p>
                <p className="text-sm opacity-70" style={{ color: identForm.corTexto || '#fff' }}>{identForm.textoLoginSubtitulo || 'Sistema de Gestão'}</p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowEditIdentidade(null)} className="px-4 py-2 text-sm text-gray-400 hover:text-white rounded-lg hover:bg-white/5">Cancelar</button>
              <button type="submit" disabled={saving} className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-red-700 text-white text-sm font-medium px-6 py-2 rounded-xl disabled:opacity-50">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Palette className="h-4 w-4" />} Salvar Visual
              </button>
            </div>
          </form>
        </ModalWrapper>
      )}

      {/* Modal: Planos e Limites */}
      {showPlanos && (
        <ModalWrapper onClose={() => setShowPlanos(null)} title={`Plano: ${showPlanos.nome}`}>
          <form onSubmit={handleSavePlanos} className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><label className={labelCls}>Plano</label><select value={planosForm.plano} onChange={(e) => setPlanosForm({ ...planosForm, plano: e.target.value })} className={inputCls}><option value="basico">Básico</option><option value="profissional">Profissional</option><option value="premium">Premium</option></select></div>
              <div><label className={labelCls}>Limite Usuários</label><input type="number" value={planosForm.limiteUsuarios} onChange={(e) => setPlanosForm({ ...planosForm, limiteUsuarios: parseInt(e.target.value) || 5 })} className={inputCls} /></div>
              <div><label className={labelCls}>Limite Orçamentos (0=ilim.)</label><input type="number" value={planosForm.limiteOrcamentos} onChange={(e) => setPlanosForm({ ...planosForm, limiteOrcamentos: parseInt(e.target.value) || 0 })} className={inputCls} /></div>
              <div><label className={labelCls}>Limite OS (0=ilim.)</label><input type="number" value={planosForm.limiteOS} onChange={(e) => setPlanosForm({ ...planosForm, limiteOS: parseInt(e.target.value) || 0 })} className={inputCls} /></div>
            </div>
            {/* Current usage */}
            <div className="rounded-xl bg-white/[0.03] p-4 border border-white/[0.06]">
              <p className="text-xs text-gray-500 mb-2">Uso atual:</p>
              <div className="grid grid-cols-3 gap-3 text-center text-sm">
                <div><p className="font-bold text-white">{showPlanos._count.usuarios}</p><p className="text-[10px] text-gray-500">Usuários</p></div>
                <div><p className="font-bold text-white">{showPlanos._count.orcamentos}</p><p className="text-[10px] text-gray-500">Orçamentos</p></div>
                <div><p className="font-bold text-white">{showPlanos._count.ordensServico}</p><p className="text-[10px] text-gray-500">OS</p></div>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowPlanos(null)} className="px-4 py-2 text-sm text-gray-400 hover:text-white rounded-lg hover:bg-white/5">Cancelar</button>
              <button type="submit" disabled={saving} className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-red-700 text-white text-sm font-medium px-6 py-2 rounded-xl disabled:opacity-50">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />} Salvar
              </button>
            </div>
          </form>
        </ModalWrapper>
      )}

      {/* Modal: Usuários da Oficina */}
      {showOficinaUsers && (
        <ModalWrapper onClose={() => setShowOficinaUsers(null)} title={`Usuários: ${showOficinaUsers.nome}`} wide>
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">{users.length} usuário(s)</p>
              <button onClick={() => { setUserForm({ name: '', email: '', password: '', role: 'user' }); setShowUserModal({ mode: 'create', oficinaId: showOficinaUsers.id }) }}
                className="flex items-center gap-1.5 bg-gradient-to-r from-red-600 to-red-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg">
                <UserPlus className="h-3.5 w-3.5" /> Novo Usuário
              </button>
            </div>
            <div className="space-y-2">
              {users.map(u => (
                <div key={u.id} className="flex items-center justify-between p-3 rounded-xl border border-white/[0.06] bg-white/[0.02]">
                  <div>
                    <p className="text-sm font-medium">{u.name || 'Sem nome'}</p>
                    <p className="text-xs text-gray-500">{u.email} · <span className="capitalize">{ROLES[u.role] || u.role}</span></p>
                  </div>
                  <button onClick={() => { setUserForm({ name: u.name || '', email: u.email, password: '', role: u.role }); setShowUserModal({ mode: 'edit', user: u }) }}
                    className="p-2 rounded-lg hover:bg-white/10 text-gray-500 hover:text-white"><Edit className="h-4 w-4" /></button>
                </div>
              ))}
              {users.length === 0 && <p className="text-center text-gray-600 py-6">Nenhum usuário nesta oficina.</p>}
            </div>
          </div>
        </ModalWrapper>
      )}

      {/* Modal: Criar/Editar Usuário */}
      {showUserModal && (
        <ModalWrapper onClose={() => setShowUserModal(null)} title={showUserModal.mode === 'create' ? 'Novo Usuário' : 'Editar Usuário'}>
          <form onSubmit={handleUserSave} className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div><label className={labelCls}>Nome</label><input value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} className={inputCls} placeholder="Nome completo" /></div>
              <div><label className={labelCls}>Email *</label><input required type="email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} className={inputCls} placeholder="email@exemplo.com" /></div>
              <div><label className={labelCls}>{showUserModal.mode === 'create' ? 'Senha *' : 'Nova senha (vazio = manter)'}</label>
                <div className="relative"><input type={showPassword ? 'text' : 'password'} value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} className={inputCls} placeholder={showUserModal.mode === 'create' ? 'Mínimo 6 caracteres' : 'Deixe vazio para manter'} {...(showUserModal.mode === 'create' ? { required: true, minLength: 6 } : {})} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300" tabIndex={-1}>{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
              </div>
              <div><label className={labelCls}>Função</label><select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })} className={inputCls}>
                {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select></div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowUserModal(null)} className="px-4 py-2 text-sm text-gray-400 hover:text-white rounded-lg hover:bg-white/5">Cancelar</button>
              <button type="submit" disabled={saving} className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-red-700 text-white text-sm font-medium px-6 py-2 rounded-xl disabled:opacity-50">
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />} {showUserModal.mode === 'create' ? 'Criar' : 'Salvar'}
              </button>
            </div>
          </form>
        </ModalWrapper>
      )}
    </div>
  )
}

// ========== Helper Components ==========

function ModalWrapper({ onClose, title, children, wide }: { onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/70 backdrop-blur-sm overflow-y-auto py-8" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={`w-full ${wide ? 'max-w-4xl' : 'max-w-2xl'} mx-4 rounded-2xl border border-white/[0.08] bg-gray-900 shadow-2xl`}>
        <div className="flex items-center justify-between p-5 border-b border-white/[0.06]">
          <h2 className="text-base font-bold text-white">{title}</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-gray-400 mb-3 uppercase tracking-wider">{title}</h3>
      {children}
    </div>
  )
}
