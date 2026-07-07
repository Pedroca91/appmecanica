
'use client'

import { useEffect, useState } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog'
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select'
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Plus,
  DollarSign,
  TrendingUp,
  Calendar,
  Trash2,
  AlertCircle
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface Pagamento {
  id: string
  valorRecebido: number
  dataRecebimento: string
  metodoPagamento: string
  observacoes?: string
}

interface Orcamento {
  id: string
  numero: string
  clienteNome: string
  veiculoModelo: string
  valorTotal: number
  valorMaoObra: number
  createdAt: string
  pagamentos: Pagamento[]
}

export default function FinanceiroPage() {
  const [orcamentos, setOrcamentos] = useState<Orcamento[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedOrcamento, setSelectedOrcamento] = useState<Orcamento | null>(null)
  const { toast } = useToast()

  // Form state
  const [formData, setFormData] = useState({
    valorRecebido: '',
    dataRecebimento: new Date().toISOString().split('T')[0],
    metodoPagamento: 'PIX',
    observacoes: ''
  })

  const fetchOrcamentos = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/pagamentos')
      const data = await response.json()
      setOrcamentos(data.orcamentos || [])
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro ao carregar orçamentos',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrcamentos()
  }, [])

  const calcularTotalRecebido = (orcamento: Orcamento) => {
    return orcamento.pagamentos.reduce((total, pag) => total + Number(pag.valorRecebido), 0)
  }

  const calcularSaldoRestante = (orcamento: Orcamento) => {
    const totalRecebido = calcularTotalRecebido(orcamento)
    return Number(orcamento.valorMaoObra) - totalRecebido
  }

  const calcularTotalGeral = () => {
    return orcamentos.reduce((total, orc) => total + calcularTotalRecebido(orc), 0)
  }

  const handleAddPagamento = async () => {
    if (!selectedOrcamento) return

    try {
      const response = await fetch('/api/pagamentos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orcamentoId: selectedOrcamento.id,
          ...formData
        })
      })

      if (!response.ok) throw new Error('Erro ao adicionar pagamento')

      toast({
        title: 'Sucesso',
        description: 'Pagamento registrado com sucesso'
      })

      setDialogOpen(false)
      setFormData({
        valorRecebido: '',
        dataRecebimento: new Date().toISOString().split('T')[0],
        metodoPagamento: 'PIX',
        observacoes: ''
      })
      fetchOrcamentos()
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro ao registrar pagamento',
        variant: 'destructive'
      })
    }
  }

  const handleDeletePagamento = async (pagamentoId: string) => {
    if (!confirm('Deseja realmente excluir este pagamento?')) return

    try {
      const response = await fetch(`/api/pagamentos?id=${pagamentoId}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Erro ao excluir pagamento')

      toast({
        title: 'Sucesso',
        description: 'Pagamento excluído com sucesso'
      })

      fetchOrcamentos()
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro ao excluir pagamento',
        variant: 'destructive'
      })
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-gray-500">Carregando...</div>
        </div>
      </MainLayout>
    )
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gerenciamento Financeiro</h1>
          <p className="text-gray-500 mt-2">
            Controle os valores recebidos dos orçamentos aprovados
          </p>
        </div>

        {/* Cards de Resumo */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Recebido</CardTitle>
              <DollarSign className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {formatCurrency(calcularTotalGeral())}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Orçamentos Aprovados</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{orcamentos.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">A Receber</CardTitle>
              <AlertCircle className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">
                {formatCurrency(
                  orcamentos.reduce((total, orc) => total + calcularSaldoRestante(orc), 0)
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Lista de Orçamentos */}
        <div className="space-y-4">
          {orcamentos.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <DollarSign className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-500">Nenhum orçamento aprovado encontrado</p>
              </CardContent>
            </Card>
          ) : (
            orcamentos.map((orcamento) => {
              const totalRecebido = calcularTotalRecebido(orcamento)
              const saldoRestante = calcularSaldoRestante(orcamento)
              const percentualRecebido = (totalRecebido / Number(orcamento.valorMaoObra)) * 100

              return (
                <Card key={orcamento.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          Orçamento #{orcamento.numero}
                        </CardTitle>
                        <CardDescription>
                          {orcamento.clienteNome} - {orcamento.veiculoModelo}
                        </CardDescription>
                      </div>
                      <Dialog open={dialogOpen && selectedOrcamento?.id === orcamento.id} 
                              onOpenChange={(open) => {
                                setDialogOpen(open)
                                if (open) setSelectedOrcamento(orcamento)
                              }}>
                        <DialogTrigger asChild>
                          <Button size="sm">
                            <Plus className="h-4 w-4 mr-2" />
                            Adicionar Pagamento
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Registrar Pagamento</DialogTitle>
                            <DialogDescription>
                              Orçamento #{orcamento.numero} - {orcamento.clienteNome}
                            </DialogDescription>
                          </DialogHeader>
                          
                          <div className="space-y-4">
                            <div>
                              <Label htmlFor="valorRecebido">Valor Recebido *</Label>
                              <Input
                                id="valorRecebido"
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                value={formData.valorRecebido}
                                onChange={(e) => setFormData({...formData, valorRecebido: e.target.value})}
                              />
                            </div>

                            <div>
                              <Label htmlFor="dataRecebimento">Data do Recebimento *</Label>
                              <Input
                                id="dataRecebimento"
                                type="date"
                                value={formData.dataRecebimento}
                                onChange={(e) => setFormData({...formData, dataRecebimento: e.target.value})}
                              />
                            </div>

                            <div>
                              <Label htmlFor="metodoPagamento">Método de Pagamento *</Label>
                              <Select
                                value={formData.metodoPagamento}
                                onValueChange={(value) => setFormData({...formData, metodoPagamento: value})}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="PIX">PIX</SelectItem>
                                  <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                                  <SelectItem value="CARTAO_DEBITO">Cartão de Débito</SelectItem>
                                  <SelectItem value="CARTAO_CREDITO">Cartão de Crédito</SelectItem>
                                  <SelectItem value="BOLETO">Boleto</SelectItem>
                                  <SelectItem value="TRANSFERENCIA">Transferência</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            <div>
                              <Label htmlFor="observacoes">Observações</Label>
                              <Input
                                id="observacoes"
                                placeholder="Observações adicionais"
                                value={formData.observacoes}
                                onChange={(e) => setFormData({...formData, observacoes: e.target.value})}
                              />
                            </div>
                          </div>

                          <DialogFooter>
                            <Button variant="outline" onClick={() => setDialogOpen(false)}>
                              Cancelar
                            </Button>
                            <Button onClick={handleAddPagamento}>
                              Salvar Pagamento
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Informações do Orçamento */}
                      <div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                        <div>
                          <p className="text-sm text-gray-500">Valor Mão de Obra</p>
                          <p className="text-lg font-semibold">
                            {formatCurrency(Number(orcamento.valorMaoObra))}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Total Recebido</p>
                          <p className="text-lg font-semibold text-green-600">
                            {formatCurrency(totalRecebido)}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">Saldo Restante</p>
                          <p className="text-lg font-semibold text-orange-600">
                            {formatCurrency(saldoRestante)}
                          </p>
                        </div>
                      </div>

                      {/* Barra de Progresso */}
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-gray-500">Progresso do Pagamento</span>
                          <span className="font-medium">{percentualRecebido.toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-green-600 h-2 rounded-full transition-all"
                            style={{ width: `${Math.min(percentualRecebido, 100)}%` }}
                          />
                        </div>
                      </div>

                      {/* Histórico de Pagamentos */}
                      {orcamento.pagamentos.length > 0 && (
                        <div>
                          <h4 className="font-semibold mb-3">Histórico de Pagamentos</h4>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Data</TableHead>
                                <TableHead>Valor</TableHead>
                                <TableHead>Método</TableHead>
                                <TableHead>Observações</TableHead>
                                <TableHead className="w-[50px]"></TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {orcamento.pagamentos.map((pagamento) => (
                                <TableRow key={pagamento.id}>
                                  <TableCell>
                                    {format(new Date(pagamento.dataRecebimento), 'dd/MM/yyyy', { locale: ptBR })}
                                  </TableCell>
                                  <TableCell className="font-medium text-green-600">
                                    {formatCurrency(Number(pagamento.valorRecebido))}
                                  </TableCell>
                                  <TableCell>
                                    <Badge variant="outline">
                                      {pagamento.metodoPagamento.replace('_', ' ')}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-gray-500">
                                    {pagamento.observacoes || '-'}
                                  </TableCell>
                                  <TableCell>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleDeletePagamento(pagamento.id)}
                                    >
                                      <Trash2 className="h-4 w-4 text-red-600" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>
      </div>
    </MainLayout>
  )
}
