'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { ArrowLeft, Save, Loader2 } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useToast } from '@/hooks/use-toast'
import { PRIORIDADE_OS_LABELS, ACESSORIOS_VEICULO } from '@/lib/types'
import type { Cliente, Veiculo } from '@/lib/types'
import Link from 'next/link'

export default function NovaOSPage() {
  const { data: session, status: sessionStatus } = useSession() || {}
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [veiculos, setVeiculos] = useState<Veiculo[]>([])
  const [filteredVeiculos, setFilteredVeiculos] = useState<Veiculo[]>([])

  const [form, setForm] = useState({
    clienteId: '',
    veiculoId: '',
    orcamentoId: '',
    titulo: '',
    descricaoProblema: '',
    prioridade: 'MEDIA',
    dataEntrada: new Date().toISOString().split('T')[0],
    dataPrevisaoEntrega: '',
    valorPrevisto: '',
    tecnicoResponsavel: '',
    observacoes: '',
    acessoriosRecebidos: [] as string[],
  })

  useEffect(() => {
    if (sessionStatus === 'loading') return
    if (!session?.user) { router.push('/login'); return }
  }, [session, sessionStatus, router])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cRes, vRes] = await Promise.all([
          fetch('/api/clientes?limit=500'),
          fetch('/api/veiculos?limit=500'),
        ])
        const cData = await cRes.json()
        const vData = await vRes.json()
        setClientes(cData.clientes || [])
        setVeiculos(vData.veiculos || [])
      } catch (e) { console.error('Erro ao carregar dados:', e) }
    }
    fetchData()
  }, [])

  // Pre-fill from orcamento if provided
  useEffect(() => {
    const orcId = searchParams?.get('orcamentoId')
    if (orcId) {
      fetch(`/api/orcamentos/${orcId}`).then(r => r.json()).then(data => {
        if (data.orcamento) {
          const orc = data.orcamento
          setForm(f => ({
            ...f,
            orcamentoId: orcId,
            clienteId: orc.clienteId || '',
            veiculoId: orc.veiculoId || '',
            titulo: `OS - Orçamento #${orc.numero}`,
            descricaoProblema: orc.observacoes || '',
            valorPrevisto: orc.valorTotal ? String(Number(orc.valorTotal)) : '',
          }))
        }
      }).catch(() => {})
    }
  }, [searchParams])

  // Filter veiculos by selected cliente
  useEffect(() => {
    if (form.clienteId) {
      setFilteredVeiculos(veiculos.filter(v => v.clienteId === form.clienteId))
    } else {
      setFilteredVeiculos(veiculos)
    }
  }, [form.clienteId, veiculos])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.clienteId || !form.veiculoId || !form.titulo) {
      toast({ title: 'Erro', description: 'Cliente, veículo e título são obrigatórios.', variant: 'destructive' })
      return
    }

    setSaving(true)
    try {
      const res = await fetch('/api/ordens-servico', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          orcamentoId: form.orcamentoId || null,
          dataPrevisaoEntrega: form.dataPrevisaoEntrega || null,
          valorPrevisto: form.valorPrevisto || null,
        })
      })

      if (res.status === 409) {
        const data = await res.json()
        toast({ title: 'Atenção', description: data.error, variant: 'destructive' })
        if (data.existingOSId) router.push(`/ordens-servico/${data.existingOSId}`)
        return
      }

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error)
      }

      const data = await res.json()
      toast({ title: 'Sucesso', description: `OS #${data.ordemServico.numero} criada!` })
      router.push(`/ordens-servico/${data.ordemServico.id}`)
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message || 'Erro ao criar OS', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const toggleAcessorio = (item: string) => {
    setForm(f => ({
      ...f,
      acessoriosRecebidos: f.acessoriosRecebidos.includes(item)
        ? f.acessoriosRecebidos.filter(a => a !== item)
        : [...f.acessoriosRecebidos, item]
    }))
  }

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/ordens-servico">
            <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-1" /> Voltar</Button>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Nova Ordem de Serviço</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Cliente e Veículo */}
          <Card className="shadow-sm">
            <CardHeader><CardTitle className="text-lg">Cliente e Veículo</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Cliente *</Label>
                  <Select value={form.clienteId} onValueChange={(v) => setForm(f => ({ ...f, clienteId: v, veiculoId: '' }))}>
                    <SelectTrigger><SelectValue placeholder="Selecione o cliente" /></SelectTrigger>
                    <SelectContent>
                      {clientes.filter(c => c.ativo).map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Veículo *</Label>
                  <Select value={form.veiculoId} onValueChange={(v) => setForm(f => ({ ...f, veiculoId: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecione o veículo" /></SelectTrigger>
                    <SelectContent>
                      {filteredVeiculos.filter(v => v.ativo).map(v => (
                        <SelectItem key={v.id} value={v.id}>
                          {v.modelo}{v.placa ? ` (${v.placa})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Dados da OS */}
          <Card className="shadow-sm">
            <CardHeader><CardTitle className="text-lg">Dados da OS</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Título *</Label>
                <Input value={form.titulo} onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))} placeholder="Ex: Revisão completa 50.000km" />
              </div>
              <div className="space-y-2">
                <Label>Descrição do Problema</Label>
                <Textarea value={form.descricaoProblema} onChange={e => setForm(f => ({ ...f, descricaoProblema: e.target.value }))} placeholder="Descreva o problema relatado pelo cliente" rows={3} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Prioridade</Label>
                  <Select value={form.prioridade} onValueChange={(v) => setForm(f => ({ ...f, prioridade: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(PRIORIDADE_OS_LABELS).map(([k, l]) => (
                        <SelectItem key={k} value={k}>{l}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Data de Entrada</Label>
                  <Input type="date" value={form.dataEntrada} onChange={e => setForm(f => ({ ...f, dataEntrada: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Previsão de Entrega</Label>
                  <Input type="date" value={form.dataPrevisaoEntrega} onChange={e => setForm(f => ({ ...f, dataPrevisaoEntrega: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Valor Previsto (R$)</Label>
                  <Input type="number" step="0.01" value={form.valorPrevisto} onChange={e => setForm(f => ({ ...f, valorPrevisto: e.target.value }))} placeholder="0,00" />
                </div>
                <div className="space-y-2">
                  <Label>Técnico Responsável</Label>
                  <Input value={form.tecnicoResponsavel} onChange={e => setForm(f => ({ ...f, tecnicoResponsavel: e.target.value }))} placeholder="Nome do técnico" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Observações</Label>
                <Textarea value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} rows={2} />
              </div>
            </CardContent>
          </Card>

          {/* Acessórios Recebidos */}
          <Card className="shadow-sm">
            <CardHeader><CardTitle className="text-lg">Acessórios Recebidos</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {ACESSORIOS_VEICULO.map(item => (
                  <div key={item} className="flex items-center gap-2">
                    <Checkbox
                      id={`acc-${item}`}
                      checked={form.acessoriosRecebidos.includes(item)}
                      onCheckedChange={() => toggleAcessorio(item)}
                    />
                    <label htmlFor={`acc-${item}`} className="text-sm cursor-pointer">{item}</label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
            <Link href="/ordens-servico">
              <Button type="button" variant="outline">Cancelar</Button>
            </Link>
            <Button type="submit" className="bg-red-600 hover:bg-red-700 text-white" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Criar OS
            </Button>
          </div>
        </form>
      </div>
    </MainLayout>
  )
}
