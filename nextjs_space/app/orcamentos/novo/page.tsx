
'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Plus, 
  Trash2, 
  User, 
  Car, 
  FileText, 
  Calculator,
  Save,
  UserPlus,
  Search
} from 'lucide-react'
import { ItemServico, ItemPeca, OrcamentoForm, Cliente, Veiculo } from '@/lib/types'
import { useToast } from '@/hooks/use-toast'

export default function NovoOrcamentoPage() {
  const router = useRouter()
  const { toast } = useToast()
  
  const [form, setForm] = useState<OrcamentoForm>({
    clienteNome: '',
    clienteTelefone: '',
    clienteEmail: '',
    veiculoModelo: '',
    veiculoPlaca: '',
    valorMaoObra: '',
    prazoValidade: 15,
    observacoes: '',
    servicos: [],
    pecas: []
  })
  
  const [loading, setLoading] = useState(false)
  const [prazoDefault, setPrazoDefault] = useState(15)
  
  // Estado para clientes e veículos
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [veiculos, setVeiculos] = useState<Veiculo[]>([])
  const [selectedClienteId, setSelectedClienteId] = useState<string>('')
  const [selectedVeiculoId, setSelectedVeiculoId] = useState<string>('')
  const [modoCliente, setModoCliente] = useState<'existente' | 'novo'>('existente')
  const [modoVeiculo, setModoVeiculo] = useState<'existente' | 'novo'>('existente')

  // Buscar clientes
  useEffect(() => {
    const fetchClientes = async () => {
      try {
        const res = await fetch('/api/clientes?all=true')
        const data = await res.json()
        setClientes(data.clientes || [])
      } catch { /* silently fail */ }
    }
    fetchClientes()
  }, [])

  // Buscar veículos quando cliente é selecionado
  useEffect(() => {
    if (!selectedClienteId) { setVeiculos([]); return }
    const fetchVeiculos = async () => {
      try {
        const res = await fetch(`/api/veiculos?clienteId=${selectedClienteId}&limit=100`)
        const data = await res.json()
        setVeiculos(data.veiculos || [])
      } catch { /* silently fail */ }
    }
    fetchVeiculos()
  }, [selectedClienteId])

  // Quando seleciona um cliente existente
  const handleSelectCliente = (clienteId: string) => {
    setSelectedClienteId(clienteId)
    setSelectedVeiculoId('')
    const cliente = clientes.find(c => c.id === clienteId)
    if (cliente) {
      setForm(prev => ({
        ...prev,
        clienteNome: cliente.nome,
        clienteTelefone: cliente.telefone || '',
        clienteEmail: cliente.email || '',
      }))
    }
  }

  // Quando seleciona um veículo existente
  const handleSelectVeiculo = (veiculoId: string) => {
    setSelectedVeiculoId(veiculoId)
    const veiculo = veiculos.find(v => v.id === veiculoId)
    if (veiculo) {
      setForm(prev => ({
        ...prev,
        veiculoModelo: `${veiculo.marca ? veiculo.marca + ' ' : ''}${veiculo.modelo}`,
        veiculoPlaca: veiculo.placa || '',
      }))
    }
  }

  // Buscar configurações da oficina
  useEffect(() => {
    const fetchOficina = async () => {
      try {
        const response = await fetch('/api/oficina')
        const data = await response.json()
        
        if (data.oficina) {
          setPrazoDefault(data.oficina.prazoValidadePadrao || 15)
          setForm(prev => ({
            ...prev,
            prazoValidade: data.oficina.prazoValidadePadrao || 15,
            observacoes: data.oficina.observacoesPadrao || ''
          }))
        }
      } catch (error) {
        console.error('Erro ao buscar configurações da oficina:', error)
      }
    }

    fetchOficina()
  }, [])

  // Adicionar serviço
  const adicionarServico = () => {
    setForm(prev => ({
      ...prev,
      servicos: [...prev.servicos, {
        descricao: '',
        quantidade: 1,
        valorUnitario: 0,
        subtotal: 0
      }]
    }))
  }

  // Adicionar peça
  const adicionarPeca = () => {
    setForm(prev => ({
      ...prev,
      pecas: [...prev.pecas, {
        descricao: '',
        quantidade: 1,
        valorUnitario: 0,
        subtotal: 0
      }]
    }))
  }

  // Atualizar serviço
  const atualizarServico = (index: number, campo: keyof ItemServico, valor: any) => {
    setForm(prev => {
      const novosServicos = [...prev.servicos]
      novosServicos[index] = { ...novosServicos[index], [campo]: valor }
      
      // Recalcular subtotal
      if (campo === 'quantidade' || campo === 'valorUnitario') {
        const quantidade = campo === 'quantidade' ? valor : novosServicos[index].quantidade
        const valorUnitario = campo === 'valorUnitario' ? valor : novosServicos[index].valorUnitario
        novosServicos[index].subtotal = quantidade * valorUnitario
      }
      
      return { ...prev, servicos: novosServicos }
    })
  }

  // Atualizar peça
  const atualizarPeca = (index: number, campo: keyof ItemPeca, valor: any) => {
    setForm(prev => {
      const novasPecas = [...prev.pecas]
      novasPecas[index] = { ...novasPecas[index], [campo]: valor }
      
      // Recalcular subtotal
      if (campo === 'quantidade' || campo === 'valorUnitario') {
        const quantidade = campo === 'quantidade' ? valor : novasPecas[index].quantidade
        const valorUnitario = campo === 'valorUnitario' ? valor : novasPecas[index].valorUnitario
        novasPecas[index].subtotal = quantidade * valorUnitario
      }
      
      return { ...prev, pecas: novasPecas }
    })
  }

  // Remover serviço
  const removerServico = (index: number) => {
    setForm(prev => ({
      ...prev,
      servicos: prev.servicos.filter((_, i) => i !== index)
    }))
  }

  // Remover peça
  const removerPeca = (index: number) => {
    setForm(prev => ({
      ...prev,
      pecas: prev.pecas.filter((_, i) => i !== index)
    }))
  }

  // Calcular totais
  const subtotalServicos = form.servicos.reduce((total, item) => total + item.subtotal, 0)
  const subtotalPecas = form.pecas.reduce((total, item) => total + item.subtotal, 0)
  const valorMaoObra = parseFloat(form.valorMaoObra) || 0
  const valorTotal = subtotalServicos + subtotalPecas + valorMaoObra

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!form.clienteNome || !form.veiculoModelo) {
      toast({
        title: "Erro",
        description: "Preencha os campos obrigatórios: Cliente e Veículo.",
        variant: "destructive"
      })
      return
    }

    setLoading(true)
    
    try {
      const response = await fetch('/api/orcamentos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })

      if (!response.ok) throw new Error('Erro ao criar orçamento')

      const data = await response.json()
      
      toast({
        title: "Sucesso!",
        description: `Orçamento #${data.orcamento.numero} criado com sucesso.`
      })
      
      router.push(`/orcamentos/${data.orcamento.id}`)
      
    } catch (error) {
      console.error('Erro ao criar orçamento:', error)
      toast({
        title: "Erro",
        description: "Não foi possível criar o orçamento. Tente novamente.",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Novo Orçamento</h1>
            <p className="text-muted-foreground">
              Crie um novo orçamento para seu cliente
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Dados do Cliente */}
          <Card className="oficina-card">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Dados do Cliente
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => {
                  setModoCliente(m => m === 'existente' ? 'novo' : 'existente')
                  if (modoCliente === 'existente') {
                    setSelectedClienteId('')
                    setForm(prev => ({ ...prev, clienteNome: '', clienteTelefone: '', clienteEmail: '' }))
                  }
                }}>
                  {modoCliente === 'existente' ? <><UserPlus className="h-4 w-4 mr-1" />Novo Cliente</> : <><Search className="h-4 w-4 mr-1" />Cliente Existente</>}
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {modoCliente === 'existente' && clientes.length > 0 && (
                <div className="space-y-2">
                  <Label>Selecionar Cliente</Label>
                  <Select value={selectedClienteId} onValueChange={handleSelectCliente}>
                    <SelectTrigger><SelectValue placeholder="Selecione um cliente cadastrado" /></SelectTrigger>
                    <SelectContent>
                      {clientes.map(c => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nome}{c.telefone ? ` - ${c.telefone}` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="clienteNome">Nome Completo *</Label>
                  <Input
                    id="clienteNome"
                    value={form.clienteNome}
                    onChange={(e) => setForm(prev => ({ ...prev, clienteNome: e.target.value }))}
                    placeholder="Nome do cliente"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="clienteTelefone">Telefone</Label>
                  <Input
                    id="clienteTelefone"
                    value={form.clienteTelefone}
                    onChange={(e) => setForm(prev => ({ ...prev, clienteTelefone: e.target.value }))}
                    placeholder="(11) 99999-9999"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="clienteEmail">E-mail</Label>
                <Input
                  id="clienteEmail"
                  type="email"
                  value={form.clienteEmail}
                  onChange={(e) => setForm(prev => ({ ...prev, clienteEmail: e.target.value }))}
                  placeholder="cliente@email.com"
                />
              </div>
            </CardContent>
          </Card>

          {/* Dados do Veículo */}
          <Card className="oficina-card">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Car className="h-5 w-5" />
                  Dados do Veículo
                </div>
                {selectedClienteId && veiculos.length > 0 && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => {
                    setModoVeiculo(m => m === 'existente' ? 'novo' : 'existente')
                    if (modoVeiculo === 'existente') {
                      setSelectedVeiculoId('')
                      setForm(prev => ({ ...prev, veiculoModelo: '', veiculoPlaca: '' }))
                    }
                  }}>
                    {modoVeiculo === 'existente' ? <><Plus className="h-4 w-4 mr-1" />Novo Veículo</> : <><Search className="h-4 w-4 mr-1" />Veículo Existente</>}
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {modoVeiculo === 'existente' && selectedClienteId && veiculos.length > 0 && (
                <div className="space-y-2">
                  <Label>Selecionar Veículo</Label>
                  <Select value={selectedVeiculoId} onValueChange={handleSelectVeiculo}>
                    <SelectTrigger><SelectValue placeholder="Selecione um veículo do cliente" /></SelectTrigger>
                    <SelectContent>
                      {veiculos.map(v => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.marca ? `${v.marca} ` : ''}{v.modelo}{v.placa ? ` - ${v.placa}` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="veiculoModelo">Modelo/Marca *</Label>
                  <Input
                    id="veiculoModelo"
                    value={form.veiculoModelo}
                    onChange={(e) => setForm(prev => ({ ...prev, veiculoModelo: e.target.value }))}
                    placeholder="Ex: Honda Civic 2020"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="veiculoPlaca">Placa</Label>
                  <Input
                    id="veiculoPlaca"
                    value={form.veiculoPlaca}
                    onChange={(e) => setForm(prev => ({ ...prev, veiculoPlaca: e.target.value }))}
                    placeholder="ABC-1234"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Serviços */}
          <Card className="oficina-card">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Serviços
                </div>
                <Button type="button" onClick={adicionarServico} variant="outline" size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {form.servicos.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhum serviço adicionado</p>
                  <Button type="button" onClick={adicionarServico} variant="outline" size="sm" className="mt-2">
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar primeiro serviço
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {form.servicos.map((servico, index) => (
                    <div key={index} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end p-4 border rounded-lg">
                      <div className="md:col-span-2 space-y-2">
                        <Label>Descrição</Label>
                        <Input
                          value={servico.descricao}
                          onChange={(e) => atualizarServico(index, 'descricao', e.target.value)}
                          placeholder="Descrição do serviço"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Quantidade</Label>
                        <Input
                          type="number"
                          min="1"
                          value={servico.quantidade}
                          onChange={(e) => atualizarServico(index, 'quantidade', parseInt(e.target.value) || 0)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Valor Unitário</Label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={servico.valorUnitario}
                          onChange={(e) => atualizarServico(index, 'valorUnitario', parseFloat(e.target.value) || 0)}
                          placeholder="0,00"
                        />
                      </div>
                      <div className="flex items-end gap-2">
                        <div className="flex-1">
                          <Label>Subtotal</Label>
                          <div className="h-10 flex items-center px-3 bg-muted rounded-md text-sm font-medium">
                            {formatCurrency(servico.subtotal)}
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => removerServico(index)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Subtotal Serviços:</p>
                    <p className="text-lg font-semibold text-primary">{formatCurrency(subtotalServicos)}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Peças */}
          <Card className="oficina-card">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Peças
                </div>
                <Button type="button" onClick={adicionarPeca} variant="outline" size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Adicionar
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {form.pecas.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Nenhuma peça adicionada</p>
                  <Button type="button" onClick={adicionarPeca} variant="outline" size="sm" className="mt-2">
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar primeira peça
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {form.pecas.map((peca, index) => (
                    <div key={index} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end p-4 border rounded-lg">
                      <div className="md:col-span-2 space-y-2">
                        <Label>Descrição</Label>
                        <Input
                          value={peca.descricao}
                          onChange={(e) => atualizarPeca(index, 'descricao', e.target.value)}
                          placeholder="Descrição da peça"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Quantidade</Label>
                        <Input
                          type="number"
                          min="1"
                          value={peca.quantidade}
                          onChange={(e) => atualizarPeca(index, 'quantidade', parseInt(e.target.value) || 0)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Valor Unitário</Label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={peca.valorUnitario}
                          onChange={(e) => atualizarPeca(index, 'valorUnitario', parseFloat(e.target.value) || 0)}
                          placeholder="0,00"
                        />
                      </div>
                      <div className="flex items-end gap-2">
                        <div className="flex-1">
                          <Label>Subtotal</Label>
                          <div className="h-10 flex items-center px-3 bg-muted rounded-md text-sm font-medium">
                            {formatCurrency(peca.subtotal)}
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => removerPeca(index)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Subtotal Peças:</p>
                    <p className="text-lg font-semibold text-primary">{formatCurrency(subtotalPecas)}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Detalhes Finais */}
          <Card className="oficina-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Detalhes Finais
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="valorMaoObra">Mão de Obra</Label>
                  <Input
                    id="valorMaoObra"
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.valorMaoObra}
                    onChange={(e) => setForm(prev => ({ ...prev, valorMaoObra: e.target.value }))}
                    placeholder="0,00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="prazoValidade">Prazo de Validade (dias)</Label>
                  <Input
                    id="prazoValidade"
                    type="number"
                    min="1"
                    value={form.prazoValidade}
                    onChange={(e) => setForm(prev => ({ ...prev, prazoValidade: parseInt(e.target.value) || prazoDefault }))}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="observacoes">Observações</Label>
                <Textarea
                  id="observacoes"
                  value={form.observacoes}
                  onChange={(e) => setForm(prev => ({ ...prev, observacoes: e.target.value }))}
                  placeholder="Condições gerais, observações importantes..."
                  rows={3}
                />
              </div>

              {/* Resumo dos Valores */}
              <div className="bg-muted p-4 rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Subtotal Serviços:</span>
                  <span>{formatCurrency(subtotalServicos)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Subtotal Peças:</span>
                  <span>{formatCurrency(subtotalPecas)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Mão de Obra:</span>
                  <span>{formatCurrency(valorMaoObra)}</span>
                </div>
                <hr className="my-2" />
                <div className="flex justify-between text-lg font-bold text-primary">
                  <span>TOTAL:</span>
                  <span>{formatCurrency(valorTotal)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Botões de Ação */}
          <div className="flex gap-4 justify-end">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={loading}
              className="oficina-gradient text-white"
            >
              {loading ? (
                'Salvando...'
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Criar Orçamento
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </MainLayout>
  )
}
