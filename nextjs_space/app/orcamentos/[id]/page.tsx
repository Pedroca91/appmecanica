'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Edit, Download, Share2, Mail, MessageCircle, ArrowLeft, Clock, CheckCircle, XCircle,
  User, Car, Calendar, FileText, Printer, ClipboardList, ArrowRight, AlertTriangle,
  Send, Ban, Loader2
} from 'lucide-react'
import { Orcamento, StatusOrcamento } from '@/lib/types'
import { useToast } from '@/hooks/use-toast'

interface OSVinculada { id: string; numero: string; status: string }

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  PENDENTE: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  ENVIADO: { label: 'Enviado', color: 'bg-blue-100 text-blue-800', icon: Send },
  APROVADO: { label: 'Aprovado', color: 'bg-green-100 text-green-800', icon: CheckCircle },
  REPROVADO: { label: 'Reprovado', color: 'bg-orange-100 text-orange-800', icon: XCircle },
  CANCELADO: { label: 'Cancelado', color: 'bg-gray-100 text-gray-600', icon: Ban },
  REJEITADO: { label: 'Rejeitado', color: 'bg-red-100 text-red-800', icon: XCircle },
}

export default function VisualizarOrcamentoPage() {
  const params = useParams()
  const router = useRouter()
  const id = params?.id as string
  const { toast } = useToast()
  
  const [orcamento, setOrcamento] = useState<Orcamento | null>(null)
  const [loading, setLoading] = useState(true)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [osVinculada, setOsVinculada] = useState<OSVinculada | null>(null)
  const [transformando, setTransformando] = useState(false)

  useEffect(() => {
    if (!id) return

    const fetchData = async () => {
      try {
        const response = await fetch(`/api/orcamentos/${id}`)
        const data = await response.json()
        
        if (data.orcamento) {
          setOrcamento(data.orcamento)
        } else {
          toast({ title: 'Erro', description: 'Orçamento não encontrado.', variant: 'destructive' })
        }
      } catch (error) {
        toast({ title: 'Erro', description: 'Não foi possível carregar o orçamento.', variant: 'destructive' })
      } finally {
        setLoading(false)
      }
    }

    fetchData()

    // Check for linked OS
    fetch(`/api/ordens-servico?search=&limit=200`).then(r => r.json()).then(data => {
      const linked = (data.ordensServico || []).find((os: any) => os.orcamentoId === id)
      if (linked) setOsVinculada({ id: linked.id, numero: linked.numero, status: linked.status })
    }).catch(() => {})
  }, [id])

  const handleStatusChange = async (newStatus: StatusOrcamento) => {
    if (!orcamento) return
    setUpdatingStatus(true)
    try {
      const response = await fetch(`/api/orcamentos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...orcamento, status: newStatus })
      })
      if (!response.ok) throw new Error('Erro ao atualizar status')
      const data = await response.json()
      setOrcamento(data.orcamento)
      toast({ title: 'Sucesso!', description: 'Status atualizado com sucesso.' })
    } catch (error) {
      toast({ title: 'Erro', description: 'Não foi possível atualizar o status.', variant: 'destructive' })
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleTransformarOS = async () => {
    if (!orcamento) return
    if (!confirm('Deseja transformar este orçamento em uma Ordem de Serviço? Os dados serão copiados automaticamente.')) return
    
    setTransformando(true)
    try {
      const response = await fetch(`/api/orcamentos/${id}/transformar-os`, { method: 'POST' })
      const data = await response.json()
      
      if (response.status === 409) {
        toast({ title: 'OS já existente', description: data.error, variant: 'destructive' })
        return
      }
      
      if (!response.ok) {
        toast({ title: 'Erro', description: data.error, variant: 'destructive' })
        return
      }
      
      const os = data.ordemServico
      setOsVinculada({ id: os.id, numero: os.numero, status: os.status })
      toast({ title: 'OS Criada!', description: `Ordem de Serviço #${os.numero} criada com sucesso.` })
      router.push(`/ordens-servico/${os.id}`)
    } catch (error) {
      toast({ title: 'Erro', description: 'Não foi possível criar a OS.', variant: 'destructive' })
    } finally {
      setTransformando(false)
    }
  }

  const handleGeneratePDF = () => { window.open(`/api/orcamentos/${id}/pdf`, '_blank') }

  const getPublicUrl = () => {
    if (!orcamento) return ''
    if (orcamento.publicToken) {
      return `${window.location.origin}/orcamento-publico/${orcamento.publicToken}`
    }
    return `${window.location.origin}/api/orcamentos/${id}/pdf`
  }

  const handleShare = async () => {
    if (!orcamento) return
    const publicUrl = getPublicUrl()
    if (navigator.share) {
      try { await navigator.share({ title: `Orçamento #${orcamento.numero}`, text: `Orçamento para ${orcamento.clienteNome}`, url: publicUrl }) } catch { }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(publicUrl)
      toast({ title: 'Link copiado!', description: 'Link público do orçamento copiado para a área de transferência.' })
    }
  }

  const handleSendWhatsApp = () => {
    if (!orcamento) return
    const publicUrl = getPublicUrl()
    const message = encodeURIComponent(`🔧 *Orçamento #${orcamento.numero}*\n\nOlá ${orcamento.clienteNome}!\n\n📋 *Veículo:* ${orcamento.veiculoModelo}\n💰 *Valor Total:* ${formatCurrency(orcamento.valorTotal)}\n⏰ *Validade:* ${orcamento.prazoValidade} dias\n\n📎 *Veja seu orçamento:* ${publicUrl}\n\nVocê pode aprovar ou reprovar diretamente pelo link.\n\nQualquer dúvida, estou à disposição!`.trim())
    window.open(`https://wa.me/?text=${message}`)
  }

  const handleSendEmail = () => {
    if (!orcamento) return
    const publicUrl = getPublicUrl()
    const subject = encodeURIComponent(`Orçamento #${orcamento.numero}`)
    const body = encodeURIComponent(`Olá ${orcamento.clienteNome},\n\nSegue o orçamento solicitado:\n\nOrçamento: #${orcamento.numero}\nVeículo: ${orcamento.veiculoModelo}\nValor Total: ${formatCurrency(orcamento.valorTotal)}\n\nVeja e aprove seu orçamento: ${publicUrl}\n\nAtenciosamente,\nOficina`)
    window.open(`mailto:${orcamento.clienteEmail || ''}?subject=${subject}&body=${body}`)
  }

  const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
  const formatDate = (date: Date | string) => new Date(date).toLocaleDateString('pt-BR')

  const getStatusBadge = (status: string) => {
    const cfg = statusConfig[status] || statusConfig['PENDENTE']
    const Icon = cfg.icon
    return (
      <Badge className={`${cfg.color} hover:${cfg.color}`}>
        <Icon className="h-3 w-3 mr-1" />
        {cfg.label}
      </Badge>
    )
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-64"></div>
          <div className="grid gap-6"><div className="h-48 bg-gray-200 rounded"></div><div className="h-48 bg-gray-200 rounded"></div></div>
        </div>
      </MainLayout>
    )
  }

  if (!orcamento) {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">Orçamento não encontrado</h3>
          <Button asChild><Link href="/orcamentos"><ArrowLeft className="h-4 w-4 mr-2" />Voltar aos Orçamentos</Link></Button>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-4">
              <Button asChild variant="ghost" size="sm">
                <Link href="/orcamentos"><ArrowLeft className="h-4 w-4 mr-2" />Voltar</Link>
              </Button>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-bold">Orçamento #{orcamento.numero}</h1>
                {getStatusBadge(orcamento.status)}
              </div>
            </div>
            <p className="text-muted-foreground">Criado em {formatDate(orcamento.createdAt)}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Select value={orcamento.status} onValueChange={handleStatusChange} disabled={updatingStatus}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PENDENTE">Pendente</SelectItem>
                <SelectItem value="ENVIADO">Enviado</SelectItem>
                <SelectItem value="APROVADO">Aprovado</SelectItem>
                <SelectItem value="REPROVADO">Reprovado</SelectItem>
                <SelectItem value="CANCELADO">Cancelado</SelectItem>
              </SelectContent>
            </Select>

            <Button asChild variant="outline">
              <Link href={`/orcamentos/${id}/editar`}><Edit className="h-4 w-4 mr-2" />Editar</Link>
            </Button>
            <Button variant="outline" onClick={handleGeneratePDF}>
              <Download className="h-4 w-4 mr-2" />PDF
            </Button>
            <Button variant="outline" onClick={handleShare}>
              <Share2 className="h-4 w-4 mr-2" />Compartilhar
            </Button>
          </div>
        </div>

        {/* OS Alert / Action */}
        {osVinculada ? (
          <Card className="border-indigo-200 bg-indigo-50">
            <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <ClipboardList className="h-5 w-5 text-indigo-600 flex-shrink-0" />
                <div>
                  <p className="font-medium text-indigo-900">Este orçamento foi transformado na OS #{osVinculada.numero}</p>
                  <p className="text-sm text-indigo-600">A Ordem de Serviço está vinculada e em andamento.</p>
                </div>
              </div>
              <Button asChild className="bg-indigo-600 hover:bg-indigo-700 text-white flex-shrink-0">
                <Link href={`/ordens-servico/${osVinculada.id}`}>
                  <ClipboardList className="h-4 w-4 mr-2" />Ver Ordem de Serviço
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : orcamento.status === 'APROVADO' ? (
          <Card className="border-green-200 bg-green-50">
            <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                <div>
                  <p className="font-medium text-green-900">Orçamento aprovado pelo cliente!</p>
                  <p className="text-sm text-green-600">Clique para transformar em uma Ordem de Serviço e iniciar o atendimento.</p>
                </div>
              </div>
              <Button onClick={handleTransformarOS} disabled={transformando} className="bg-green-600 hover:bg-green-700 text-white flex-shrink-0">
                {transformando ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ArrowRight className="h-4 w-4 mr-2" />}
                {transformando ? 'Criando OS...' : 'Transformar em Ordem de Serviço'}
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {/* Informações Principais */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            {/* Dados do Cliente e Veículo */}
            <div className="grid gap-6 md:grid-cols-2">
              <Card className="oficina-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg"><User className="h-5 w-5" />Cliente</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="font-medium">{orcamento.clienteNome}</p>
                  {orcamento.clienteTelefone && <div><p className="text-sm text-muted-foreground">Telefone</p><p>{orcamento.clienteTelefone}</p></div>}
                  {orcamento.clienteEmail && <div><p className="text-sm text-muted-foreground">E-mail</p><p>{orcamento.clienteEmail}</p></div>}
                </CardContent>
              </Card>

              <Card className="oficina-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg"><Car className="h-5 w-5" />Veículo</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="font-medium">{orcamento.veiculoModelo}</p>
                  {orcamento.veiculoPlaca && <div><p className="text-sm text-muted-foreground">Placa</p><p className="font-mono">{orcamento.veiculoPlaca}</p></div>}
                </CardContent>
              </Card>
            </div>

            {/* Serviços */}
            {orcamento.servicos && orcamento.servicos.length > 0 && (
              <Card className="oficina-card">
                <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" />Serviços</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {orcamento.servicos.map((servico, index) => (
                      <div key={servico.id || index} className="flex justify-between items-center p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{servico.descricao}</p>
                          <p className="text-sm text-muted-foreground">Qtd: {servico.quantidade} × {formatCurrency(servico.valorUnitario)}</p>
                        </div>
                        <p className="font-medium">{formatCurrency(servico.subtotal)}</p>
                      </div>
                    ))}
                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="font-medium">Subtotal Serviços:</span>
                      <span className="font-bold text-primary">{formatCurrency(orcamento.subtotalServicos)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Peças */}
            {orcamento.pecas && orcamento.pecas.length > 0 && (
              <Card className="oficina-card">
                <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" />Peças</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {orcamento.pecas.map((peca, index) => (
                      <div key={peca.id || index} className="flex justify-between items-center p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{peca.descricao}</p>
                          <p className="text-sm text-muted-foreground">Qtd: {peca.quantidade} × {formatCurrency(peca.valorUnitario)}</p>
                        </div>
                        <p className="font-medium">{formatCurrency(peca.subtotal)}</p>
                      </div>
                    ))}
                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="font-medium">Subtotal Peças:</span>
                      <span className="font-bold text-primary">{formatCurrency(orcamento.subtotalPecas)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Observações */}
            {orcamento.observacoes && (
              <Card className="oficina-card">
                <CardHeader><CardTitle>Observações</CardTitle></CardHeader>
                <CardContent><p className="whitespace-pre-wrap">{orcamento.observacoes}</p></CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card className="oficina-card">
              <CardHeader><CardTitle className="text-lg">Resumo Financeiro</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span>Serviços:</span><span>{formatCurrency(orcamento.subtotalServicos)}</span></div>
                  <div className="flex justify-between"><span>Peças:</span><span>{formatCurrency(orcamento.subtotalPecas)}</span></div>
                  <div className="flex justify-between"><span>Mão de obra:</span><span>{formatCurrency(orcamento.valorMaoObra)}</span></div>
                  <hr className="my-2" />
                  <div className="flex justify-between text-lg font-bold text-primary"><span>TOTAL:</span><span>{formatCurrency(orcamento.valorTotal)}</span></div>
                </div>
                <div className="pt-4 space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2"><Calendar className="h-4 w-4" /><span>Validade: {orcamento.prazoValidade} dias</span></div>
                </div>
              </CardContent>
            </Card>

            <Card className="oficina-card">
              <CardHeader><CardTitle className="text-lg">Enviar Orçamento</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" className="w-full justify-start" onClick={handleSendEmail} disabled={!orcamento.clienteEmail}>
                  <Mail className="h-4 w-4 mr-2" />Enviar por E-mail
                </Button>
                <Button variant="outline" className="w-full justify-start" onClick={handleSendWhatsApp}>
                  <MessageCircle className="h-4 w-4 mr-2" />Enviar por WhatsApp
                </Button>
                <Button variant="outline" className="w-full justify-start" onClick={() => window.print()}>
                  <Printer className="h-4 w-4 mr-2" />Imprimir
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
