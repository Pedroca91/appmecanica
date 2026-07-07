'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  ArrowLeft, Edit, ClipboardList, Camera, AlertTriangle, Wrench, FileText,
  Clock, Plus, Trash2, Save, Loader2, Eye, EyeOff, X, User, Car, Upload,
  CheckCircle, Share2, Copy
} from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useToast } from '@/hooks/use-toast'
import {
  STATUS_OS_LABELS, PRIORIDADE_OS_LABELS, CATEGORIAS_FOTO,
  TIPOS_AVARIA, LOCAIS_AVARIA, ACESSORIOS_VEICULO
} from '@/lib/types'
import type { OrdemServico, Vistoria, FotoVistoria, Avaria, PecaDefeito } from '@/lib/types'

const statusColors: Record<string, string> = {
  ABERTA: 'bg-blue-100 text-blue-800',
  EM_DIAGNOSTICO: 'bg-purple-100 text-purple-800',
  AGUARDANDO_ORCAMENTO: 'bg-yellow-100 text-yellow-800',
  AGUARDANDO_APROVACAO: 'bg-orange-100 text-orange-800',
  EM_EXECUCAO: 'bg-indigo-100 text-indigo-800',
  AGUARDANDO_PECA: 'bg-amber-100 text-amber-800',
  PRONTA: 'bg-green-100 text-green-800',
  ENTREGUE: 'bg-gray-100 text-gray-800',
  CANCELADA: 'bg-red-100 text-red-800',
}

const PECAS_DEFEITO_STATUS = [
  'Identificada', 'Aguardando orçamento', 'Orçada', 'Aprovada para troca',
  'Reprovada pelo cliente', 'Substituída', 'Devolvida ao cliente'
]

type TabType = 'dados' | 'vistoria' | 'fotos' | 'avarias' | 'pecas-defeito' | 'orcamento' | 'historico'

export default function OSDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session } = useSession() || {}
  const { toast } = useToast()
  const id = params?.id as string

  const [os, setOS] = useState<OrdemServico | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabType>('dados')
  const [statusUpdating, setStatusUpdating] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  // Vistoria state
  const [vistoria, setVistoria] = useState<Vistoria | null>(null)
  const [vistoriaForm, setVistoriaForm] = useState({ quilometragemEntrada: '', nivelCombustivel: '', observacoesGerais: '' })
  const [savingVistoria, setSavingVistoria] = useState(false)

  // Photo state
  const [fotos, setFotos] = useState<FotoVistoria[]>([])
  const [uploading, setUploading] = useState(false)
  const [fotoCategoria, setFotoCategoria] = useState('Outros')
  const [fotoDescricao, setFotoDescricao] = useState('')
  const [fotoVisivelCliente, setFotoVisivelCliente] = useState(false)
  const [selectedFoto, setSelectedFoto] = useState<FotoVistoria | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)

  // Avaria state
  const [avarias, setAvarias] = useState<Avaria[]>([])
  const [showAvariaForm, setShowAvariaForm] = useState(false)
  const [avariaForm, setAvariaForm] = useState({ tipo: '', local: '', gravidade: 'Leve', descricao: '', fotoId: '' })
  const [savingAvaria, setSavingAvaria] = useState(false)

  // Pecas defeito state
  const [pecasDefeito, setPecasDefeito] = useState<PecaDefeito[]>([])
  const [showPecaForm, setShowPecaForm] = useState(false)
  const [pecaForm, setPecaForm] = useState({ nomePeca: '', codigoPeca: '', localizacao: '', descricaoDefeito: '', status: 'Identificada', fotoId: '' })
  const [savingPeca, setSavingPeca] = useState(false)

  const fetchOS = useCallback(async () => {
    if (!id) return
    setLoading(true)
    try {
      const res = await fetch(`/api/ordens-servico/${id}`)
      if (!res.ok) { router.push('/ordens-servico'); return }
      const data = await res.json()
      const osData = data.ordemServico
      setOS(osData)
      setFotos(osData.fotosVistoria || [])
      setAvarias(osData.avarias || [])
      setPecasDefeito(osData.pecasDefeito || [])
      if (osData.vistorias?.length > 0) {
        const v = osData.vistorias[0]
        setVistoria(v)
        setVistoriaForm({
          quilometragemEntrada: v.quilometragemEntrada || '',
          nivelCombustivel: v.nivelCombustivel || '',
          observacoesGerais: v.observacoesGerais || '',
        })
      }
    } catch (error) {
      console.error('Erro:', error)
      toast({ title: 'Erro', description: 'Erro ao carregar OS', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [id, router, toast])

  useEffect(() => { fetchOS() }, [fetchOS])

  const updateStatus = async (newStatus: string) => {
    setStatusUpdating(true)
    try {
      const res = await fetch(`/api/ordens-servico/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      })
      if (res.ok) {
        const data = await res.json()
        setOS(prev => prev ? { ...prev, status: data.ordemServico.status, dataEntrega: data.ordemServico.dataEntrega } : prev)
        toast({ title: 'Status atualizado' })
      }
    } catch (e) { toast({ title: 'Erro', variant: 'destructive' }) }
    finally { setStatusUpdating(false) }
  }

  // Vistoria functions
  const createOrUpdateVistoria = async () => {
    setSavingVistoria(true)
    try {
      if (vistoria) {
        const res = await fetch(`/api/ordens-servico/${id}/vistoria`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vistoriaId: vistoria.id, ...vistoriaForm })
        })
        if (res.ok) { const data = await res.json(); setVistoria(data.vistoria); toast({ title: 'Vistoria atualizada' }) }
      } else {
        const res = await fetch(`/api/ordens-servico/${id}/vistoria`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(vistoriaForm)
        })
        if (res.ok) { const data = await res.json(); setVistoria(data.vistoria); toast({ title: 'Vistoria criada' }) }
      }
    } catch (e) { toast({ title: 'Erro', variant: 'destructive' }) }
    finally { setSavingVistoria(false) }
  }

  const finalizarVistoria = async () => {
    if (!vistoria) return
    setSavingVistoria(true)
    try {
      const res = await fetch(`/api/ordens-servico/${id}/vistoria`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vistoriaId: vistoria.id, status: 'FINALIZADA' })
      })
      if (res.ok) { const data = await res.json(); setVistoria(data.vistoria); toast({ title: 'Vistoria finalizada' }) }
    } catch (e) { toast({ title: 'Erro', variant: 'destructive' }) }
    finally { setSavingVistoria(false) }
  }

  // Photo functions
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files?.length) return
    setUploading(true)
    try {
      const formData = new FormData()
      Array.from(files).forEach(f => formData.append('files', f))
      formData.append('categoria', fotoCategoria)
      formData.append('descricao', fotoDescricao)
      if (vistoria) formData.append('vistoriaId', vistoria.id)
      formData.append('visivelCliente', fotoVisivelCliente.toString())

      const res = await fetch(`/api/ordens-servico/${id}/fotos`, { method: 'POST', body: formData })
      if (res.ok) {
        const data = await res.json()
        setFotos(prev => [...data.fotos, ...prev])
        toast({ title: `${data.fotos.length} foto(s) enviada(s)` })
        setFotoDescricao('')
      } else {
        const data = await res.json()
        toast({ title: 'Erro', description: data.error, variant: 'destructive' })
      }
    } catch (e) { toast({ title: 'Erro no upload', variant: 'destructive' }) }
    finally { setUploading(false); if (fileInputRef.current) fileInputRef.current.value = ''; if (cameraInputRef.current) cameraInputRef.current.value = '' }
  }

  const deletePhoto = async (fotoId: string) => {
    try {
      const res = await fetch(`/api/ordens-servico/${id}/fotos?fotoId=${fotoId}`, { method: 'DELETE' })
      if (res.ok) {
        setFotos(prev => prev.filter(f => f.id !== fotoId))
        toast({ title: 'Foto excluída' })
      }
    } catch (e) { toast({ title: 'Erro', variant: 'destructive' }) }
  }

  const toggleFotoVisibilidade = async (foto: FotoVistoria) => {
    try {
      const res = await fetch(`/api/ordens-servico/${id}/fotos/${foto.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ visivelCliente: !foto.visivelCliente })
      })
      if (res.ok) {
        setFotos(prev => prev.map(f => f.id === foto.id ? { ...f, visivelCliente: !f.visivelCliente } : f))
      }
    } catch (e) { console.error(e) }
  }

  // Avaria functions
  const createAvaria = async () => {
    if (!vistoria || !avariaForm.tipo || !avariaForm.local) {
      toast({ title: 'Erro', description: 'Preencha tipo e local da avaria', variant: 'destructive' }); return
    }
    setSavingAvaria(true)
    try {
      const res = await fetch(`/api/ordens-servico/${id}/avarias`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...avariaForm, vistoriaId: vistoria.id, fotoId: avariaForm.fotoId || null })
      })
      if (res.ok) {
        const data = await res.json()
        setAvarias(prev => [data.avaria, ...prev])
        setAvariaForm({ tipo: '', local: '', gravidade: 'Leve', descricao: '', fotoId: '' })
        setShowAvariaForm(false)
        toast({ title: 'Avaria registrada' })
      }
    } catch (e) { toast({ title: 'Erro', variant: 'destructive' }) }
    finally { setSavingAvaria(false) }
  }

  const deleteAvaria = async (avariaId: string) => {
    try {
      const res = await fetch(`/api/ordens-servico/${id}/avarias?avariaId=${avariaId}`, { method: 'DELETE' })
      if (res.ok) { setAvarias(prev => prev.filter(a => a.id !== avariaId)); toast({ title: 'Avaria excluída' }) }
    } catch (e) { toast({ title: 'Erro', variant: 'destructive' }) }
  }

  // Pecas defeito functions
  const createPecaDefeito = async () => {
    if (!pecaForm.nomePeca) {
      toast({ title: 'Erro', description: 'Nome da peça é obrigatório', variant: 'destructive' }); return
    }
    setSavingPeca(true)
    try {
      const res = await fetch(`/api/ordens-servico/${id}/pecas-defeito`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...pecaForm, vistoriaId: vistoria?.id || null, fotoId: pecaForm.fotoId || null })
      })
      if (res.ok) {
        const data = await res.json()
        setPecasDefeito(prev => [data.peca, ...prev])
        setPecaForm({ nomePeca: '', codigoPeca: '', localizacao: '', descricaoDefeito: '', status: 'Identificada', fotoId: '' })
        setShowPecaForm(false)
        toast({ title: 'Peça com defeito registrada' })
      }
    } catch (e) { toast({ title: 'Erro', variant: 'destructive' }) }
    finally { setSavingPeca(false) }
  }

  const updatePecaStatus = async (pecaId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/ordens-servico/${id}/pecas-defeito`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pecaId, status: newStatus })
      })
      if (res.ok) {
        setPecasDefeito(prev => prev.map(p => p.id === pecaId ? { ...p, status: newStatus } : p))
      }
    } catch (e) { console.error(e) }
  }

  const deletePecaDefeito = async (pecaId: string) => {
    try {
      const res = await fetch(`/api/ordens-servico/${id}/pecas-defeito?pecaId=${pecaId}`, { method: 'DELETE' })
      if (res.ok) { setPecasDefeito(prev => prev.filter(p => p.id !== pecaId)); toast({ title: 'Peça excluída' }) }
    } catch (e) { toast({ title: 'Erro', variant: 'destructive' }) }
  }

  const deleteOS = async () => {
    if (!os) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/ordens-servico/${id}`, { method: 'DELETE' })
      if (res.ok) {
        toast({ title: 'OS excluída com sucesso!' })
        router.push('/ordens-servico')
      } else {
        const data = await res.json()
        toast({ title: 'Erro', description: data.error || 'Erro ao excluir OS', variant: 'destructive' })
      }
    } catch (error) {
      toast({ title: 'Erro', description: 'Erro ao excluir OS', variant: 'destructive' })
    } finally {
      setDeleting(false)
      setShowDeleteConfirm(false)
    }
  }

  const copyPublicLink = () => {
    if (!os?.publicToken) return
    const url = `${window.location.origin}/os-publica/${os.publicToken}`
    navigator.clipboard.writeText(url)
    toast({ title: 'Link copiado!' })
  }

  if (loading) return <MainLayout><div className="p-8 text-center text-gray-500">Carregando...</div></MainLayout>
  if (!os) return <MainLayout><div className="p-8 text-center text-gray-500">OS não encontrada</div></MainLayout>

  const acessorios = os.acessoriosRecebidos ? (() => { try { return JSON.parse(os.acessoriosRecebidos) } catch { return [] } })() : []
  const vistoriaFinalizada = vistoria && ['FINALIZADA', 'ASSINADA'].includes(vistoria.status)

  const tabs: { key: TabType; label: string; icon: any }[] = [
    { key: 'dados', label: 'Dados', icon: ClipboardList },
    { key: 'vistoria', label: 'Vistoria', icon: CheckCircle },
    { key: 'fotos', label: `Fotos (${fotos.length})`, icon: Camera },
    { key: 'avarias', label: `Avarias (${avarias.length})`, icon: AlertTriangle },
    { key: 'pecas-defeito', label: `Peças (${pecasDefeito.length})`, icon: Wrench },
    { key: 'orcamento', label: 'Orçamento', icon: FileText },
    { key: 'historico', label: 'Histórico', icon: Clock },
  ]

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
          <div className="flex items-start gap-4">
            <Link href="/ordens-servico">
              <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4" /></Button>
            </Link>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold">OS #{os.numero}</h1>
                <Badge className={statusColors[os.status]}>{STATUS_OS_LABELS[os.status]}</Badge>
                <Badge className={`text-xs ${os.prioridade === 'URGENTE' ? 'bg-red-100 text-red-700' : os.prioridade === 'ALTA' ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-700'}`}>
                  {PRIORIDADE_OS_LABELS[os.prioridade]}
                </Badge>
              </div>
              <p className="text-gray-600 mt-1">{os.titulo}</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            {os.orcamentoId && (
              <Link href={`/orcamentos/${os.orcamentoId}`}>
                <Button variant="outline" size="sm" className="border-indigo-200 text-indigo-700 hover:bg-indigo-50">
                  <FileText className="h-4 w-4 mr-1" /> Ver Orçamento Original
                </Button>
              </Link>
            )}
            {os.publicToken && (
              <Button variant="outline" size="sm" onClick={copyPublicLink}>
                <Share2 className="h-4 w-4 mr-1" /> Link Público
              </Button>
            )}
            <Link href={`/ordens-servico/${id}/editar`}>
              <Button variant="outline" size="sm"><Edit className="h-4 w-4 mr-1" /> Editar</Button>
            </Link>
            {os && ['ABERTA', 'CANCELADA'].includes(os.status) && (
              <Button 
                variant="outline" 
                size="sm" 
                className="border-red-200 text-red-600 hover:bg-red-50"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 className="h-4 w-4 mr-1" /> Excluir
              </Button>
            )}
          </div>

          {/* Dialog de confirmação de exclusão */}
          <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Confirmar Exclusão</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <p className="text-gray-600">Tem certeza que deseja excluir a OS <strong>#{os?.numero}</strong>?</p>
                <p className="text-sm text-red-600">Esta ação não pode ser desfeita. Todos os dados da OS, incluindo vistorias, fotos, avarias e peças de defeito serão removidos.</p>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowDeleteConfirm(false)} disabled={deleting}>
                    Cancelar
                  </Button>
                  <Button variant="destructive" onClick={deleteOS} disabled={deleting}>
                    {deleting ? <><Loader2 className="h-4 w-4 mr-1 animate-spin" /> Excluindo...</> : <><Trash2 className="h-4 w-4 mr-1" /> Excluir OS</>}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Quick Info */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <User className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-sm text-gray-500">Cliente</p>
                <p className="font-medium">{(os.cliente as any)?.nome}</p>
                {(os.cliente as any)?.telefone && <p className="text-xs text-gray-400">{(os.cliente as any).telefone}</p>}
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardContent className="p-4 flex items-center gap-3">
              <Car className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-sm text-gray-500">Veículo</p>
                <p className="font-medium">{(os.veiculo as any)?.modelo}</p>
                {(os.veiculo as any)?.placa && <p className="text-xs text-gray-400">{(os.veiculo as any).placa}</p>}
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardContent className="p-4">
              <div className="flex justify-between">
                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <Select value={os.status} onValueChange={updateStatus} disabled={statusUpdating}>
                    <SelectTrigger className="w-full mt-1 h-8 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(STATUS_OS_LABELS).map(([k, l]) => (
                        <SelectItem key={k} value={k}>{l}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <div className="border-b overflow-x-auto">
          <div className="flex gap-0 min-w-max">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.key ? 'border-red-600 text-red-600' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'dados' && (
          <div className="space-y-6">
          {os.orcamentoId && os.orcamento && (
            <Card className="border-indigo-200 bg-indigo-50 shadow-sm">
              <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-indigo-600 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-indigo-900">Originada do Orçamento #{(os.orcamento as any).numero}</p>
                    <p className="text-sm text-indigo-600">Valor orçado: R$ {Number((os.orcamento as any).valorTotal).toFixed(2).replace('.', ',')}</p>
                  </div>
                </div>
                <Link href={`/orcamentos/${os.orcamentoId}`}>
                  <Button variant="outline" size="sm" className="border-indigo-300 text-indigo-700 hover:bg-indigo-100">
                    <FileText className="h-4 w-4 mr-1" /> Ver Orçamento
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="shadow-sm">
              <CardHeader><CardTitle className="text-lg">Informações</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                {os.descricaoProblema && <div><p className="text-gray-500">Problema Relatado</p><p>{os.descricaoProblema}</p></div>}
                {os.diagnostico && <div><p className="text-gray-500">Diagnóstico</p><p>{os.diagnostico}</p></div>}
                {os.tecnicoResponsavel && <div><p className="text-gray-500">Técnico</p><p>{os.tecnicoResponsavel}</p></div>}
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-gray-500">Entrada</p><p>{new Date(os.dataEntrada).toLocaleDateString('pt-BR')}</p></div>
                  {os.dataPrevisaoEntrega && <div><p className="text-gray-500">Previsão</p><p>{new Date(os.dataPrevisaoEntrega).toLocaleDateString('pt-BR')}</p></div>}
                  {os.dataEntrega && <div><p className="text-gray-500">Entrega</p><p>{new Date(os.dataEntrega).toLocaleDateString('pt-BR')}</p></div>}
                </div>
                {(os.valorPrevisto || os.valorFinal) && (
                  <div className="grid grid-cols-2 gap-4">
                    {os.valorPrevisto && <div><p className="text-gray-500">Valor Previsto</p><p className="font-medium">R$ {Number(os.valorPrevisto).toFixed(2).replace('.', ',')}</p></div>}
                    {os.valorFinal && <div><p className="text-gray-500">Valor Final</p><p className="font-medium">R$ {Number(os.valorFinal).toFixed(2).replace('.', ',')}</p></div>}
                  </div>
                )}
                {os.observacoes && <div><p className="text-gray-500">Observações</p><p>{os.observacoes}</p></div>}
              </CardContent>
            </Card>
            <Card className="shadow-sm">
              <CardHeader><CardTitle className="text-lg">Acessórios Recebidos</CardTitle></CardHeader>
              <CardContent>
                {acessorios.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {acessorios.map((a: string) => (
                      <Badge key={a} variant="secondary">{a}</Badge>
                    ))}
                  </div>
                ) : <p className="text-sm text-gray-400">Nenhum acessório registrado</p>}
              </CardContent>
            </Card>
          </div>
          </div>
        )}

        {activeTab === 'vistoria' && (
          <Card className="shadow-sm">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="text-lg">Vistoria de Entrada</CardTitle>
                {vistoria && (
                  <Badge className={vistoria.status === 'RASCUNHO' ? 'bg-yellow-100 text-yellow-800' : vistoria.status === 'FINALIZADA' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}>
                    {vistoria.status === 'RASCUNHO' ? 'Rascunho' : vistoria.status === 'FINALIZADA' ? 'Finalizada' : 'Assinada'}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Quilometragem de Entrada</Label>
                  <Input value={vistoriaForm.quilometragemEntrada} onChange={e => setVistoriaForm(f => ({ ...f, quilometragemEntrada: e.target.value }))} placeholder="Ex: 45.000" disabled={!!vistoriaFinalizada} />
                </div>
                <div className="space-y-2">
                  <Label>Nível de Combustível</Label>
                  <Select value={vistoriaForm.nivelCombustivel} onValueChange={v => setVistoriaForm(f => ({ ...f, nivelCombustivel: v }))} disabled={!!vistoriaFinalizada}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {['Reserva', '1/4', '1/2', '3/4', 'Cheio'].map(n => (
                        <SelectItem key={n} value={n}>{n}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Observações Gerais</Label>
                <Textarea value={vistoriaForm.observacoesGerais} onChange={e => setVistoriaForm(f => ({ ...f, observacoesGerais: e.target.value }))} rows={3} disabled={!!vistoriaFinalizada} />
              </div>
              <div className="flex gap-2">
                {!vistoriaFinalizada && (
                  <>
                    <Button onClick={createOrUpdateVistoria} className="bg-red-600 hover:bg-red-700 text-white" disabled={savingVistoria}>
                      {savingVistoria ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                      {vistoria ? 'Salvar' : 'Criar Vistoria'}
                    </Button>
                    {vistoria && (
                      <Button variant="outline" onClick={finalizarVistoria} disabled={savingVistoria}>
                        <CheckCircle className="h-4 w-4 mr-2" /> Finalizar Vistoria
                      </Button>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {activeTab === 'fotos' && (
          <div className="space-y-4">
            {/* Upload */}
            <Card className="shadow-sm">
              <CardHeader><CardTitle className="text-lg">Upload de Fotos</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Categoria</Label>
                    <Select value={fotoCategoria} onValueChange={setFotoCategoria}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {CATEGORIAS_FOTO.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Descrição</Label>
                    <Input value={fotoDescricao} onChange={e => setFotoDescricao(e.target.value)} placeholder="Descrição opcional" />
                  </div>
                  <div className="space-y-2">
                    <Label>Visível para cliente</Label>
                    <div className="flex items-center gap-2 h-10">
                      <Checkbox checked={fotoVisivelCliente} onCheckedChange={(c) => setFotoVisivelCliente(!!c)} />
                      <span className="text-sm">Sim</span>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-gray-500">Use <strong>Abrir Câmera</strong> para fotografar o veículo na hora. Use <strong>Escolher da Galeria</strong> para enviar fotos já tiradas.</p>
                <div className="flex flex-wrap gap-3">
                  <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handlePhotoUpload} className="hidden" />
                  <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handlePhotoUpload} className="hidden" />
                  <Button onClick={() => cameraInputRef.current?.click()} disabled={uploading} className="bg-red-600 hover:bg-red-700 text-white">
                    {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Camera className="h-4 w-4 mr-2" />}
                    {uploading ? 'Enviando...' : 'Abrir Câmera'}
                  </Button>
                  <Button onClick={() => fileInputRef.current?.click()} disabled={uploading} variant="outline" className="border-red-300 text-red-700 hover:bg-red-50">
                    {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
                    {uploading ? 'Enviando...' : 'Escolher da Galeria'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Gallery */}
            {fotos.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {fotos.map(foto => (
                  <Card key={foto.id} className="shadow-sm overflow-hidden">
                    <div className="relative aspect-square bg-gray-100 cursor-pointer" onClick={() => setSelectedFoto(foto)}>
                      {foto.signedUrl ? (
                        <Image src={foto.signedUrl} alt={foto.descricao || foto.categoria} fill className="object-cover" />
                      ) : (
                        <div className="flex items-center justify-center h-full"><Camera className="h-8 w-8 text-gray-300" /></div>
                      )}
                    </div>
                    <CardContent className="p-2 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Badge className="text-xs" variant="secondary">{foto.categoria}</Badge>
                        <div className="flex gap-1">
                          <button onClick={(e) => { e.stopPropagation(); toggleFotoVisibilidade(foto) }} title={foto.visivelCliente ? 'Visível para cliente' : 'Foto interna'}>
                            {foto.visivelCliente ? <Eye className="h-3.5 w-3.5 text-green-600" /> : <EyeOff className="h-3.5 w-3.5 text-gray-400" />}
                          </button>
                          <button onClick={(e) => { e.stopPropagation(); deletePhoto(foto.id) }}>
                            <Trash2 className="h-3.5 w-3.5 text-red-500" />
                          </button>
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full ${foto.visivelCliente ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {foto.visivelCliente ? <><Eye className="h-2.5 w-2.5" /> Cliente vê</> : <><EyeOff className="h-2.5 w-2.5" /> Interna</>}
                      </span>
                      {foto.descricao && <p className="text-xs text-gray-500 truncate">{foto.descricao}</p>}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="shadow-sm"><CardContent className="p-8 text-center text-gray-400"><Camera className="h-12 w-12 mx-auto mb-2" />Nenhuma foto enviada</CardContent></Card>
            )}

            {/* Photo Lightbox */}
            <Dialog open={!!selectedFoto} onOpenChange={() => setSelectedFoto(null)}>
              <DialogContent className="max-w-3xl">
                <DialogHeader><DialogTitle>{selectedFoto?.descricao || selectedFoto?.categoria}</DialogTitle></DialogHeader>
                {selectedFoto?.signedUrl && (
                  <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
                    <Image src={selectedFoto.signedUrl} alt={selectedFoto.descricao || ''} fill className="object-contain" />
                  </div>
                )}
              </DialogContent>
            </Dialog>
          </div>
        )}

        {activeTab === 'avarias' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium">Avarias Registradas</h3>
              {vistoria && !vistoriaFinalizada && (
                <Button onClick={() => setShowAvariaForm(true)} className="bg-red-600 hover:bg-red-700 text-white" size="sm">
                  <Plus className="h-4 w-4 mr-1" /> Registrar Avaria
                </Button>
              )}
              {!vistoria && <p className="text-sm text-gray-400">Crie uma vistoria primeiro</p>}
            </div>

            {showAvariaForm && (
              <Card className="shadow-sm border-red-200">
                <CardContent className="p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Tipo *</Label>
                      <Select value={avariaForm.tipo} onValueChange={v => setAvariaForm(f => ({ ...f, tipo: v }))}>
                        <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                        <SelectContent>{TIPOS_AVARIA.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Local *</Label>
                      <Select value={avariaForm.local} onValueChange={v => setAvariaForm(f => ({ ...f, local: v }))}>
                        <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                        <SelectContent>{LOCAIS_AVARIA.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Gravidade</Label>
                      <Select value={avariaForm.gravidade} onValueChange={v => setAvariaForm(f => ({ ...f, gravidade: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['Leve', 'Média', 'Grave'].map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  {fotos.length > 0 && (
                    <div className="space-y-2">
                      <Label>Vincular Foto (opcional)</Label>
                      <Select value={avariaForm.fotoId} onValueChange={v => setAvariaForm(f => ({ ...f, fotoId: v === 'none' ? '' : v }))}>
                        <SelectTrigger><SelectValue placeholder="Nenhuma" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Nenhuma</SelectItem>
                          {fotos.map(f => <SelectItem key={f.id} value={f.id}>{f.categoria} - {f.descricao || 'Sem descrição'}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label>Descrição</Label>
                    <Textarea value={avariaForm.descricao} onChange={e => setAvariaForm(f => ({ ...f, descricao: e.target.value }))} rows={2} />
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={createAvaria} className="bg-red-600 hover:bg-red-700 text-white" disabled={savingAvaria}>
                      {savingAvaria ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />} Salvar
                    </Button>
                    <Button variant="outline" onClick={() => setShowAvariaForm(false)}>Cancelar</Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {avarias.length > 0 ? (
              <div className="space-y-3">
                {avarias.map(avaria => (
                  <Card key={avaria.id} className="shadow-sm">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{avaria.tipo}</Badge>
                            <Badge className={avaria.gravidade === 'Grave' ? 'bg-red-100 text-red-700' : avaria.gravidade === 'Média' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}>
                              {avaria.gravidade}
                            </Badge>
                          </div>
                          <p className="text-sm"><span className="text-gray-500">Local:</span> {avaria.local}</p>
                          {avaria.descricao && <p className="text-sm text-gray-600">{avaria.descricao}</p>}
                        </div>
                        {!vistoriaFinalizada && (
                          <Button variant="ghost" size="sm" onClick={() => deleteAvaria(avaria.id)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="shadow-sm"><CardContent className="p-8 text-center text-gray-400"><AlertTriangle className="h-12 w-12 mx-auto mb-2" />Nenhuma avaria registrada</CardContent></Card>
            )}
          </div>
        )}

        {activeTab === 'pecas-defeito' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium">Peças com Defeito</h3>
              <Button onClick={() => setShowPecaForm(true)} className="bg-red-600 hover:bg-red-700 text-white" size="sm">
                <Plus className="h-4 w-4 mr-1" /> Registrar Peça
              </Button>
            </div>

            {showPecaForm && (
              <Card className="shadow-sm border-red-200">
                <CardContent className="p-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Nome da Peça *</Label>
                      <Input value={pecaForm.nomePeca} onChange={e => setPecaForm(f => ({ ...f, nomePeca: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Código (opcional)</Label>
                      <Input value={pecaForm.codigoPeca} onChange={e => setPecaForm(f => ({ ...f, codigoPeca: e.target.value }))} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Localização</Label>
                      <Input value={pecaForm.localizacao} onChange={e => setPecaForm(f => ({ ...f, localizacao: e.target.value }))} placeholder="Onde está a peça" />
                    </div>
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Select value={pecaForm.status} onValueChange={v => setPecaForm(f => ({ ...f, status: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{PECAS_DEFEITO_STATUS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Descrição do Defeito</Label>
                    <Textarea value={pecaForm.descricaoDefeito} onChange={e => setPecaForm(f => ({ ...f, descricaoDefeito: e.target.value }))} rows={2} />
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={createPecaDefeito} className="bg-red-600 hover:bg-red-700 text-white" disabled={savingPeca}>
                      {savingPeca ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />} Salvar
                    </Button>
                    <Button variant="outline" onClick={() => setShowPecaForm(false)}>Cancelar</Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {pecasDefeito.length > 0 ? (
              <div className="space-y-3">
                {pecasDefeito.map(peca => (
                  <Card key={peca.id} className="shadow-sm">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="space-y-1">
                          <p className="font-medium">{peca.nomePeca} {peca.codigoPeca && <span className="text-gray-400">({peca.codigoPeca})</span>}</p>
                          {peca.localizacao && <p className="text-sm text-gray-500">Local: {peca.localizacao}</p>}
                          {peca.descricaoDefeito && <p className="text-sm text-gray-600">{peca.descricaoDefeito}</p>}
                          <Select value={peca.status} onValueChange={(v) => updatePecaStatus(peca.id, v)}>
                            <SelectTrigger className="w-56 h-7 text-xs mt-1"><SelectValue /></SelectTrigger>
                            <SelectContent>{PECAS_DEFEITO_STATUS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => deletePecaDefeito(peca.id)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="shadow-sm"><CardContent className="p-8 text-center text-gray-400"><Wrench className="h-12 w-12 mx-auto mb-2" />Nenhuma peça com defeito registrada</CardContent></Card>
            )}
          </div>
        )}

        {activeTab === 'orcamento' && (
          <Card className="shadow-sm">
            <CardHeader><CardTitle className="text-lg">Orçamento Vinculado</CardTitle></CardHeader>
            <CardContent>
              {os.orcamento ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Orçamento #{(os.orcamento as any).numero}</p>
                      <p className="text-sm text-gray-500">Valor: R$ {Number((os.orcamento as any).valorTotal).toFixed(2).replace('.', ',')}</p>
                    </div>
                    <Link href={`/orcamentos/${os.orcamentoId}`}>
                      <Button variant="outline" size="sm"><Eye className="h-4 w-4 mr-1" /> Ver Orçamento</Button>
                    </Link>
                  </div>
                  {(os.orcamento as any).servicos?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-2">Serviços</p>
                      {(os.orcamento as any).servicos.map((s: any) => (
                        <div key={s.id} className="flex justify-between text-sm py-1 border-b last:border-0">
                          <span>{s.descricao}</span>
                          <span>R$ {Number(s.subtotal).toFixed(2).replace('.', ',')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {(os.orcamento as any).pecas?.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-2">Peças</p>
                      {(os.orcamento as any).pecas.map((p: any) => (
                        <div key={p.id} className="flex justify-between text-sm py-1 border-b last:border-0">
                          <span>{p.descricao}</span>
                          <span>R$ {Number(p.subtotal).toFixed(2).replace('.', ',')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-gray-400 text-center py-4">Nenhum orçamento vinculado a esta OS</p>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'historico' && (
          <Card className="shadow-sm">
            <CardHeader><CardTitle className="text-lg">Histórico</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="border-l-2 border-gray-200 pl-4 space-y-4">
                <div><p className="text-gray-500">{new Date(os.createdAt).toLocaleString('pt-BR')}</p><p>OS #{os.numero} criada</p></div>
                {vistoria && <div><p className="text-gray-500">{new Date(vistoria.createdAt).toLocaleString('pt-BR')}</p><p>Vistoria de entrada criada ({vistoria.status === 'RASCUNHO' ? 'rascunho' : 'finalizada'})</p></div>}
                {fotos.length > 0 && <div><p className="text-gray-500">{new Date(fotos[fotos.length - 1].createdAt).toLocaleString('pt-BR')}</p><p>{fotos.length} foto(s) registrada(s)</p></div>}
                {avarias.length > 0 && <div><p className="text-gray-500">{new Date(avarias[avarias.length - 1].createdAt).toLocaleString('pt-BR')}</p><p>{avarias.length} avaria(s) registrada(s)</p></div>}
                {pecasDefeito.length > 0 && <div><p className="text-gray-500">{new Date(pecasDefeito[pecasDefeito.length - 1].createdAt).toLocaleString('pt-BR')}</p><p>{pecasDefeito.length} peça(s) com defeito registrada(s)</p></div>}
                {os.dataEntrega && <div><p className="text-gray-500">{new Date(os.dataEntrega).toLocaleString('pt-BR')}</p><p>Veículo entregue ao cliente</p></div>}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  )
}
