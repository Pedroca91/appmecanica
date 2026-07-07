'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Plus, Search, ClipboardList, Eye, Edit, Wrench, Clock,
  CheckCircle, Truck, AlertTriangle, Package, XCircle,
  ChevronLeft, ChevronRight, FileText
} from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { STATUS_OS_LABELS, PRIORIDADE_OS_LABELS } from '@/lib/types'
import type { OrdemServico } from '@/lib/types'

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

const prioridadeColors: Record<string, string> = {
  BAIXA: 'bg-gray-100 text-gray-700',
  MEDIA: 'bg-blue-100 text-blue-700',
  ALTA: 'bg-orange-100 text-orange-700',
  URGENTE: 'bg-red-100 text-red-700',
}

export default function OrdensServicoPage() {
  const { data: session, status: sessionStatus } = useSession() || {}
  const router = useRouter()
  const [ordensServico, setOrdensServico] = useState<OrdemServico[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [prioridadeFilter, setPrioridadeFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({})

  useEffect(() => {
    if (sessionStatus === 'loading') return
    if (!session?.user) { router.push('/login'); return }
  }, [session, sessionStatus, router])

  const fetchOS = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (statusFilter) params.set('status', statusFilter)
      if (prioridadeFilter) params.set('prioridade', prioridadeFilter)
      params.set('page', page.toString())
      params.set('limit', '20')

      const res = await fetch(`/api/ordens-servico?${params}`)
      const data = await res.json()
      setOrdensServico(data.ordensServico || [])
      setTotal(data.total || 0)
      setTotalPages(data.pages || 1)
      setStatusCounts(data.statusCounts || {})
    } catch (error) {
      console.error('Erro ao buscar OS:', error)
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter, prioridadeFilter, page])

  useEffect(() => { fetchOS() }, [fetchOS])

  const totalOS = Object.values(statusCounts).reduce((a, b) => a + b, 0)

  const summaryCards = [
    { label: 'Total', count: totalOS, icon: ClipboardList, color: 'text-gray-600' },
    { label: 'Abertas', count: (statusCounts['ABERTA'] || 0) + (statusCounts['EM_DIAGNOSTICO'] || 0), icon: Clock, color: 'text-blue-600' },
    { label: 'Em Execução', count: statusCounts['EM_EXECUCAO'] || 0, icon: Wrench, color: 'text-indigo-600' },
    { label: 'Aguardando Peça', count: statusCounts['AGUARDANDO_PECA'] || 0, icon: Package, color: 'text-amber-600' },
    { label: 'Prontas', count: statusCounts['PRONTA'] || 0, icon: CheckCircle, color: 'text-green-600' },
    { label: 'Entregues', count: statusCounts['ENTREGUE'] || 0, icon: Truck, color: 'text-gray-500' },
  ]

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Ordens de Serviço</h1>
            <p className="text-gray-500 mt-1">Gerencie suas ordens de serviço</p>
          </div>
          <Link href="/ordens-servico/nova">
            <Button className="bg-red-600 hover:bg-red-700 text-white">
              <Plus className="h-4 w-4 mr-2" /> Nova OS
            </Button>
          </Link>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {summaryCards.map((card) => (
            <Card key={card.label} className="shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <card.icon className={`h-5 w-5 ${card.color}`} />
                  <div>
                    <p className="text-2xl font-bold">{card.count}</p>
                    <p className="text-xs text-gray-500">{card.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filters */}
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Buscar por número, cliente, veículo, placa..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pl-9"
                />
              </div>
              <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === 'all' ? '' : v); setPage(1) }}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  {Object.entries(STATUS_OS_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={prioridadeFilter} onValueChange={(v) => { setPrioridadeFilter(v === 'all' ? '' : v); setPage(1) }}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Prioridade" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {Object.entries(PRIORIDADE_OS_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* List */}
        <Card className="shadow-sm">
          <CardContent className="p-0">
            {loading ? (
              <div className="p-8 text-center text-gray-500">Carregando...</div>
            ) : ordensServico.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <ClipboardList className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p>Nenhuma ordem de serviço encontrada</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left p-3 text-xs font-medium text-gray-500 uppercase">Nº</th>
                      <th className="text-left p-3 text-xs font-medium text-gray-500 uppercase">Título</th>
                      <th className="text-left p-3 text-xs font-medium text-gray-500 uppercase hidden md:table-cell">Cliente</th>
                      <th className="text-left p-3 text-xs font-medium text-gray-500 uppercase hidden lg:table-cell">Veículo</th>
                      <th className="text-left p-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                      <th className="text-left p-3 text-xs font-medium text-gray-500 uppercase hidden sm:table-cell">Prioridade</th>
                      <th className="text-left p-3 text-xs font-medium text-gray-500 uppercase hidden lg:table-cell">Entrada</th>
                      <th className="text-right p-3 text-xs font-medium text-gray-500 uppercase">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordensServico.map((os) => (
                      <tr key={os.id} className="border-b hover:bg-gray-50 transition-colors">
                        <td className="p-3 font-mono text-sm font-medium">#{os.numero}</td>
                        <td className="p-3">
                          <div className="font-medium text-sm">{os.titulo}</div>
                          {os.orcamento && (
                            <div className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                              <FileText className="h-3 w-3" /> Orç. #{(os.orcamento as any).numero}
                            </div>
                          )}
                        </td>
                        <td className="p-3 hidden md:table-cell text-sm text-gray-600">{(os.cliente as any)?.nome}</td>
                        <td className="p-3 hidden lg:table-cell text-sm text-gray-600">
                          {(os.veiculo as any)?.modelo}{(os.veiculo as any)?.placa ? ` (${(os.veiculo as any).placa})` : ''}
                        </td>
                        <td className="p-3">
                          <Badge className={`text-xs ${statusColors[os.status] || 'bg-gray-100'}`}>
                            {STATUS_OS_LABELS[os.status] || os.status}
                          </Badge>
                        </td>
                        <td className="p-3 hidden sm:table-cell">
                          <Badge className={`text-xs ${prioridadeColors[os.prioridade] || 'bg-gray-100'}`}>
                            {PRIORIDADE_OS_LABELS[os.prioridade] || os.prioridade}
                          </Badge>
                        </td>
                        <td className="p-3 hidden lg:table-cell text-sm text-gray-500">
                          {new Date(os.dataEntrada).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex gap-1 justify-end">
                            <Link href={`/ordens-servico/${os.id}`}>
                              <Button variant="ghost" size="sm" title="Ver detalhes">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Link href={`/ordens-servico/${os.id}/editar`}>
                              <Button variant="ghost" size="sm" title="Editar">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between p-4 border-t">
                <p className="text-sm text-gray-500">{total} ordem(ns) encontrada(s)</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="text-sm py-1 px-2">{page} / {totalPages}</span>
                  <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
