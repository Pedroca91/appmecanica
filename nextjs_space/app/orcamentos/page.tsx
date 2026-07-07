'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Search, Plus, Eye, Edit, Trash2, FileText, Clock, CheckCircle, XCircle,
  ClipboardList, Send, Ban, AlertTriangle
} from 'lucide-react'
import { Orcamento } from '@/lib/types'
import { useToast } from '@/hooks/use-toast'

interface OrcamentoComOS extends Orcamento {
  osVinculada?: { id: string; numero: string; status: string } | null
}

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  PENDENTE: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  ENVIADO: { label: 'Enviado', color: 'bg-blue-100 text-blue-800', icon: Send },
  APROVADO: { label: 'Aprovado', color: 'bg-green-100 text-green-800', icon: CheckCircle },
  REPROVADO: { label: 'Reprovado', color: 'bg-orange-100 text-orange-800', icon: XCircle },
  CANCELADO: { label: 'Cancelado', color: 'bg-gray-100 text-gray-600', icon: Ban },
  REJEITADO: { label: 'Rejeitado', color: 'bg-red-100 text-red-800', icon: XCircle },
}

export default function OrcamentosPage() {
  const [orcamentos, setOrcamentos] = useState<OrcamentoComOS[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('TODOS')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const { toast } = useToast()

  const fetchOrcamentos = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '10',
        ...(search && { search }),
        ...(statusFilter !== 'TODOS' && { status: statusFilter })
      })

      const response = await fetch(`/api/orcamentos?${params}`)
      const data = await response.json()

      setOrcamentos(data.orcamentos || [])
      setTotalPages(data.totalPages || 1)
    } catch (error) {
      toast({ title: 'Erro', description: 'Não foi possível carregar os orçamentos.', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrcamentos()
  }, [search, statusFilter, currentPage])

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este orçamento?')) return
    try {
      await fetch(`/api/orcamentos/${id}`, { method: 'DELETE' })
      toast({ title: 'Sucesso', description: 'Orçamento excluído com sucesso!' })
      fetchOrcamentos()
    } catch (error) {
      toast({ title: 'Erro', description: 'Não foi possível excluir o orçamento.', variant: 'destructive' })
    }
  }

  const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
  const formatDate = (date: Date | string) => new Date(date).toLocaleDateString('pt-BR')

  const getStatusBadge = (status: string) => {
    const cfg = statusConfig[status] || statusConfig['PENDENTE']
    const Icon = cfg.icon
    return (
      <Badge className={`${cfg.color} hover:${cfg.color}`}>
        <Icon className="h-3 w-3 mr-1" />{cfg.label}
      </Badge>
    )
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Orçamentos</h1>
            <p className="text-muted-foreground">Gerencie todos os seus orçamentos</p>
          </div>
          <Button asChild size="lg" className="oficina-gradient text-white">
            <Link href="/orcamentos/novo"><Plus className="h-4 w-4 mr-2" />Novo Orçamento</Link>
          </Button>
        </div>

        {/* Filtros */}
        <Card className="oficina-card">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Buscar por número, cliente ou placa..." value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1) }} className="pl-10" />
                </div>
              </div>
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setCurrentPage(1) }}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TODOS">Todos</SelectItem>
                  <SelectItem value="PENDENTE">Pendente</SelectItem>
                  <SelectItem value="ENVIADO">Enviado</SelectItem>
                  <SelectItem value="APROVADO">Aprovado</SelectItem>
                  <SelectItem value="REPROVADO">Reprovado</SelectItem>
                  <SelectItem value="CANCELADO">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Lista */}
        {loading ? (
          <div className="space-y-4">
            {[1,2,3].map(i => <div key={i} className="h-32 bg-gray-200 rounded animate-pulse"></div>)}
          </div>
        ) : orcamentos?.length > 0 ? (
          <div className="grid gap-4">
            {orcamentos.map((orcamento) => (
              <Card key={orcamento.id} className="oficina-card animate-fade-in">
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="font-semibold text-lg">#{orcamento.numero}</h3>
                        {getStatusBadge(orcamento.status)}
                        {/* OS badge */}
                        {orcamento.osVinculada ? (
                          <Link href={`/ordens-servico/${orcamento.osVinculada.id}`}>
                            <Badge className="bg-indigo-100 text-indigo-700 hover:bg-indigo-200 cursor-pointer">
                              <ClipboardList className="h-3 w-3 mr-1" />OS #{orcamento.osVinculada.numero}
                            </Badge>
                          </Link>
                        ) : orcamento.status === 'APROVADO' ? (
                          <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">
                            <AlertTriangle className="h-3 w-3 mr-1" />Aguardando abertura de OS
                          </Badge>
                        ) : null}
                      </div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <p><strong>Cliente:</strong> {orcamento.clienteNome}</p>
                        <p><strong>Veículo:</strong> {orcamento.veiculoModelo}</p>
                        <p><strong>Data:</strong> {formatDate(orcamento.createdAt)}</p>
                      </div>
                    </div>
                    
                    <div className="flex flex-col lg:items-end gap-4">
                      <div className="text-right">
                        <p className="text-2xl font-bold text-primary">{formatCurrency(orcamento.valorTotal)}</p>
                        <p className="text-sm text-muted-foreground">Validade: {orcamento.prazoValidade} dias</p>
                      </div>
                      <div className="flex gap-2">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/orcamentos/${orcamento.id}`}><Eye className="h-4 w-4" /></Link>
                        </Button>
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/orcamentos/${orcamento.id}/editar`}><Edit className="h-4 w-4" /></Link>
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDelete(orcamento.id)} className="text-destructive hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="oficina-card">
            <CardContent className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">Nenhum orçamento encontrado</h3>
              <p className="text-muted-foreground mb-4">
                {search || statusFilter !== 'TODOS' ? 'Tente ajustar os filtros de busca.' : 'Comece criando seu primeiro orçamento.'}
              </p>
              <Button asChild><Link href="/orcamentos/novo"><Plus className="h-4 w-4 mr-2" />Novo Orçamento</Link></Button>
            </CardContent>
          </Card>
        )}

        {/* Paginação */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setCurrentPage(currentPage - 1)}>Anterior</Button>
            <span className="text-sm text-muted-foreground">Página {currentPage} de {totalPages}</span>
            <Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage(currentPage + 1)}>Próxima</Button>
          </div>
        )}
      </div>
    </MainLayout>
  )
}
