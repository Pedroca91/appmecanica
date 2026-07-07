'use client'

import { useEffect, useState } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Download,
  FileText,
  Wrench,
  Package,
  DollarSign,
  Users,
  Car,
  UserCheck,
  Shield,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ClipboardList,
  Camera,
  AlertTriangle
} from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/hooks/use-toast'

interface ExportItem {
  id: string
  title: string
  description: string
  icon: React.ReactNode
  endpoint: string
  filename: string
  color: string
}

export default function BackupPage() {
  const { data: session, status } = useSession() || {}
  const router = useRouter()
  const { toast } = useToast()
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [exported, setExported] = useState<Set<string>>(new Set())

  const isAdmin = (session?.user as any)?.role === 'admin'

  useEffect(() => {
    if (status === 'loading') return
    if (!session?.user) {
      router.push('/login')
      return
    }
    if (!isAdmin) {
      router.push('/dashboard')
      toast({
        title: 'Acesso negado',
        description: 'Apenas administradores podem acessar esta página.',
        variant: 'destructive'
      })
    }
  }, [session, status, isAdmin, router, toast])

  const exportItems: ExportItem[] = [
    {
      id: 'orcamentos',
      title: 'Orçamentos',
      description: 'Exporta todos os orçamentos com dados de clientes, veículos, status e valores.',
      icon: <FileText className="h-6 w-6" />,
      endpoint: '/api/exportar/orcamentos',
      filename: 'orcamentos',
      color: 'bg-red-600'
    },
    {
      id: 'servicos',
      title: 'Serviços',
      description: 'Exporta todos os itens de serviço vinculados aos orçamentos com descrição, quantidade e valores.',
      icon: <Wrench className="h-6 w-6" />,
      endpoint: '/api/exportar/servicos',
      filename: 'servicos',
      color: 'bg-red-700'
    },
    {
      id: 'pecas',
      title: 'Peças',
      description: 'Exporta todos os itens de peças vinculados aos orçamentos com descrição, quantidade e valores.',
      icon: <Package className="h-6 w-6" />,
      endpoint: '/api/exportar/pecas',
      filename: 'pecas',
      color: 'bg-red-800'
    },
    {
      id: 'pagamentos',
      title: 'Pagamentos',
      description: 'Exporta todos os pagamentos registrados com valores, datas e métodos de pagamento.',
      icon: <DollarSign className="h-6 w-6" />,
      endpoint: '/api/exportar/pagamentos',
      filename: 'pagamentos',
      color: 'bg-gray-700'
    },
    {
      id: 'clientes-cadastro',
      title: 'Clientes (Cadastro)',
      description: 'Exporta todos os clientes cadastrados com telefone, e-mail, CPF/CNPJ, endereço, quantidade de veículos e orçamentos.',
      icon: <UserCheck className="h-6 w-6" />,
      endpoint: '/api/exportar/clientes-cadastro',
      filename: 'clientes_cadastro',
      color: 'bg-red-900'
    },
    {
      id: 'veiculos',
      title: 'Veículos',
      description: 'Exporta todos os veículos cadastrados com modelo, placa, marca, ano, cor, proprietário e quantidade de orçamentos.',
      icon: <Car className="h-6 w-6" />,
      endpoint: '/api/exportar/veiculos',
      filename: 'veiculos',
      color: 'bg-gray-700'
    },
    {
      id: 'clientes',
      title: 'Clientes Consolidados (Legado)',
      description: 'Lista consolidada de clientes extraída dos orçamentos antigos, agrupando por nome com total de orçamentos e valor.',
      icon: <Users className="h-6 w-6" />,
      endpoint: '/api/exportar/clientes',
      filename: 'clientes_consolidados',
      color: 'bg-gray-800'
    },
    {
      id: 'ordens-servico',
      title: 'Ordens de Serviço',
      description: 'Exporta todas as ordens de serviço com status, prioridade, datas, valores e técnico responsável.',
      icon: <ClipboardList className="h-6 w-6" />,
      endpoint: '/api/exportar/ordens-servico',
      filename: 'ordens_servico',
      color: 'bg-blue-700'
    },
    {
      id: 'vistorias',
      title: 'Vistorias',
      description: 'Exporta todas as vistorias com quilometragem, combustível, quantidade de fotos, avarias e peças.',
      icon: <Camera className="h-6 w-6" />,
      endpoint: '/api/exportar/vistorias',
      filename: 'vistorias',
      color: 'bg-blue-800'
    },
    {
      id: 'avarias',
      title: 'Avarias',
      description: 'Exporta todas as avarias registradas com tipo, local, gravidade e descrição.',
      icon: <AlertTriangle className="h-6 w-6" />,
      endpoint: '/api/exportar/avarias',
      filename: 'avarias',
      color: 'bg-orange-700'
    },
    {
      id: 'pecas-defeito',
      title: 'Peças com Defeito',
      description: 'Exporta todas as peças com defeito registradas com nome, código, localização e status.',
      icon: <Wrench className="h-6 w-6" />,
      endpoint: '/api/exportar/pecas-defeito',
      filename: 'pecas_defeito',
      color: 'bg-orange-800'
    }
  ]

  const handleExport = async (item: ExportItem) => {
    setLoadingId(item.id)
    try {
      const response = await fetch(item.endpoint)
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Erro desconhecido' }))
        throw new Error(errorData.error || 'Erro ao exportar')
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const now = new Date().toISOString().split('T')[0]
      a.download = `${item.filename}_${now}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)

      setExported(prev => new Set(prev).add(item.id))
      
      toast({
        title: 'Exportação concluída!',
        description: `${item.title} exportados com sucesso.`,
      })
    } catch (error: any) {
      console.error('Erro na exportação:', error)
      toast({
        title: 'Erro na exportação',
        description: error.message || 'Ocorreu um erro ao exportar os dados.',
        variant: 'destructive'
      })
    } finally {
      setLoadingId(null)
    }
  }

  const handleExportAll = async () => {
    for (const item of exportItems) {
      await handleExport(item)
      // Pequena pausa entre downloads
      await new Promise(resolve => setTimeout(resolve, 500))
    }
  }

  if (status === 'loading' || !isAdmin) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-red-600" />
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Shield className="h-7 w-7 text-red-600" />
              Backup e Exportação
            </h1>
            <p className="text-gray-500 mt-1">
              Exporte os dados do sistema em formato CSV para backup ou análise.
            </p>
          </div>
          <Button
            onClick={handleExportAll}
            disabled={loadingId !== null}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            {loadingId ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            Exportar Tudo
          </Button>
        </div>

        {/* Aviso de segurança */}
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-amber-800">
                  Exportação Segura
                </p>
                <p className="text-sm text-amber-700 mt-1">
                  Os arquivos CSV são gerados diretamente do banco de dados em tempo real.
                  Nenhum dado é alterado ou removido durante a exportação.
                  Os arquivos são compatíveis com Excel, Google Sheets e LibreOffice.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cards de exportação */}
        <div className="grid gap-4">
          {exportItems.map(item => (
            <Card key={item.id} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-6 pb-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`${item.color} p-3 rounded-lg text-white`}>
                      {item.icon}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                        {item.title}
                        {exported.has(item.id) && (
                          <Badge variant="outline" className="text-green-600 border-green-300 bg-green-50">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Exportado
                          </Badge>
                        )}
                      </h3>
                      <p className="text-sm text-gray-500 mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleExport(item)}
                    disabled={loadingId !== null}
                    variant="outline"
                    className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 ml-4 flex-shrink-0"
                  >
                    {loadingId === item.id ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4 mr-2" />
                    )}
                    Exportar CSV
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Rodapé informativo */}
        <Card className="bg-gray-50 border-gray-200">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-gray-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-700">
                  Acesso Restrito
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Esta página é acessível apenas para administradores.
                  Todas as exportações são registradas no log do servidor para auditoria.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
