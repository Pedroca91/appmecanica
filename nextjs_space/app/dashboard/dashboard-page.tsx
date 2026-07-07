
'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  FileText, 
  Plus, 
  Clock, 
  CheckCircle, 
  XCircle, 
  DollarSign,
  Wrench,
  TrendingUp,
  Users,
  ClipboardList,
  Car,
  Truck,
  Package
} from 'lucide-react'
import { DashboardStats, Orcamento } from '@/lib/types'
import { useSession } from 'next-auth/react'

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [orcamentosRecentes, setOrcamentosRecentes] = useState<Orcamento[]>([])
  const [loading, setLoading] = useState(true)
  const { data: session } = useSession() || {}
  
  const isAdmin = session?.user?.role === 'admin'

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, orcamentosRes] = await Promise.all([
          fetch('/api/dashboard/stats'),
          fetch('/api/orcamentos?limit=5')
        ])

        const statsData = await statsRes.json()
        const orcamentosData = await orcamentosRes.json()

        setStats(statsData)
        setOrcamentosRecentes(orcamentosData.orcamentos || [])
      } catch (error) {
        console.error('Erro ao carregar dados do dashboard:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; className: string }> = {
      PENDENTE: { label: 'Pendente', className: 'bg-yellow-100 text-yellow-800' },
      ENVIADO: { label: 'Enviado', className: 'bg-blue-100 text-blue-800' },
      APROVADO: { label: 'Aprovado', className: 'bg-green-100 text-green-800' },
      REJEITADO: { label: 'Rejeitado', className: 'bg-red-100 text-red-800' },
      REPROVADO: { label: 'Reprovado', className: 'bg-red-100 text-red-800' },
      CANCELADO: { label: 'Cancelado', className: 'bg-gray-100 text-gray-800' },
    }

    const config = statusConfig[status] || { label: status, className: 'bg-gray-100 text-gray-800' }
    return (
      <Badge variant="default" className={config.className}>
        {config.label}
      </Badge>
    )
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-64"></div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[1,2,3,4].map(i => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
              Visão geral do seu sistema de orçamentos
            </p>
          </div>
          <Button asChild size="lg" className="oficina-gradient text-white">
            <Link href="/orcamentos/novo">
              <Plus className="h-4 w-4 mr-2" />
              Novo Orçamento
            </Link>
          </Button>
        </div>

        {/* Cards de Estatísticas */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Card className="oficina-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total de Orçamentos
              </CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold animate-count-up">
                {stats?.totalOrcamentos || 0}
              </div>
            </CardContent>
          </Card>

          <Card className="oficina-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Valor Total
              </CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary animate-count-up">
                {formatCurrency(stats?.valorTotal || 0)}
              </div>
            </CardContent>
          </Card>

          <Card className="oficina-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Pendentes
              </CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600 animate-count-up">
                {stats?.orcamentosPendentes || 0}
              </div>
            </CardContent>
          </Card>

          <Card className="oficina-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Aprovados
              </CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600 animate-count-up">
                {stats?.orcamentosAprovados || 0}
              </div>
            </CardContent>
          </Card>

          <Card className="oficina-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Clientes
              </CardTitle>
              <Users className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold animate-count-up">
                {(stats as any)?.totalClientes || 0}
              </div>
            </CardContent>
          </Card>

          <Card className="oficina-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Veículos
              </CardTitle>
              <Car className="h-4 w-4 text-gray-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold animate-count-up">
                {(stats as any)?.totalVeiculos || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Cards de OS */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          <Card className="oficina-card border-l-4 border-l-blue-500">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <ClipboardList className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-2xl font-bold">{(stats as any)?.totalOS || 0}</p>
                  <p className="text-xs text-gray-500">Total OS</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="oficina-card border-l-4 border-l-yellow-500">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-yellow-600" />
                <div>
                  <p className="text-2xl font-bold">{(stats as any)?.osAbertas || 0}</p>
                  <p className="text-xs text-gray-500">OS Abertas</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="oficina-card border-l-4 border-l-indigo-500">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Wrench className="h-5 w-5 text-indigo-600" />
                <div>
                  <p className="text-2xl font-bold">{(stats as any)?.osEmExecucao || 0}</p>
                  <p className="text-xs text-gray-500">Em Execução</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="oficina-card border-l-4 border-l-green-500">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <div>
                  <p className="text-2xl font-bold">{(stats as any)?.osProntas || 0}</p>
                  <p className="text-xs text-gray-500">Prontas</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="oficina-card border-l-4 border-l-gray-400">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Truck className="h-5 w-5 text-gray-500" />
                <div>
                  <p className="text-2xl font-bold">{(stats as any)?.osEntregues || 0}</p>
                  <p className="text-xs text-gray-500">Entregues</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Orçamentos Recentes */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card className="oficina-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Orçamentos Recentes
                </CardTitle>
              </CardHeader>
              <CardContent>
                {orcamentosRecentes?.length > 0 ? (
                  <div className="space-y-4">
                    {orcamentosRecentes.map((orcamento) => (
                      <Link 
                        key={orcamento.id}
                        href={`/orcamentos/${orcamento.id}`}
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 hover:shadow-sm transition-all cursor-pointer"
                      >
                        <div className="space-y-1">
                          <p className="font-medium">#{orcamento.numero}</p>
                          <p className="text-sm text-muted-foreground">
                            {orcamento.clienteNome} - {orcamento.veiculoModelo}
                          </p>
                        </div>
                        <div className="text-right space-y-1">
                          <p className="font-medium text-primary">
                            {formatCurrency(orcamento.valorTotal)}
                          </p>
                          {getStatusBadge(orcamento.status)}
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Nenhum orçamento encontrado</p>
                    <Button asChild variant="outline" size="sm" className="mt-2">
                      <Link href="/orcamentos/novo">
                        Criar primeiro orçamento
                      </Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Ações Rápidas */}
          <div>
            <Card className="oficina-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wrench className="h-5 w-5" />
                  Ações Rápidas
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href="/orcamentos">
                    <FileText className="h-4 w-4 mr-2" />
                    Ver Todos os Orçamentos
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href="/orcamentos/novo">
                    <Plus className="h-4 w-4 mr-2" />
                    Criar Novo Orçamento
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href="/financeiro">
                    <DollarSign className="h-4 w-4 mr-2" />
                    Gerenciamento Financeiro
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href="/ordens-servico">
                    <ClipboardList className="h-4 w-4 mr-2" />
                    Ordens de Serviço
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href="/ordens-servico/nova">
                    <Plus className="h-4 w-4 mr-2" />
                    Nova OS
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href="/oficina">
                    <Wrench className="h-4 w-4 mr-2" />
                    Configurar Oficina
                  </Link>
                </Button>
                {isAdmin && (
                  <Button asChild variant="outline" className="w-full justify-start border-purple-200 text-purple-700 hover:bg-purple-50">
                    <Link href="/admin/usuarios">
                      <Users className="h-4 w-4 mr-2" />
                      Gerenciar Usuários
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
