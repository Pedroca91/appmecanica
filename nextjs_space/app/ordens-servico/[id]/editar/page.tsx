'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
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
import { STATUS_OS_LABELS, PRIORIDADE_OS_LABELS, ACESSORIOS_VEICULO } from '@/lib/types'
import type { Cliente, Veiculo } from '@/lib/types'

export default function EditarOSPage() {
  const params = useParams()
  const router = useRouter()
  const { data: session, status: sessionStatus } = useSession() || {}
  const { toast } = useToast()
  const id = params?.id as string
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [veiculos, setVeiculos] = useState<Veiculo[]>([])
  const [filteredVeiculos, setFilteredVeiculos] = useState<Veiculo[]>([])

  const [form, setForm] = useState({
    clienteId: '',
    veiculoId: '',
    titulo: '',
    descricaoProblema: '',
    diagnostico: '',
    observacoes: '',
    status: 'ABERTA',
    prioridade: 'MEDIA',
    dataPrevisaoEntrega: '',
    dataEntrega: '',
    valorPrevisto: '',
    valorFinal: '',
    tecnicoResponsavel: '',
    acessoriosRecebidos: [] as string[],
  })

  useEffect(() => {
    if (sessionStatus === 'loading') return
    if (!session?.user) { router.push('/login'); return }
  }, [session, sessionStatus, router])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [osRes, cRes, vRes] = await Promise.all([
          fetch(`/api/ordens-servico/${id}`),
          fetch('/api/clientes?limit=500'),
          fetch('/api/veiculos?limit=500'),
        ])
        const osData = await osRes.json()
        const cData = await cRes.json()
        const vData = await vRes.json()

        setClientes(cData.clientes || [])
        setVeiculos(vData.veiculos || [])

        if (osData.ordemServico) {
          const os = osData.ordemServico
          let acessorios: string[] = []
          try { acessorios = os.acessoriosRecebidos ? JSON.parse(os.acessoriosRecebidos) : [] } catch {}
          setForm({
            clienteId: os.clienteId,
            veiculoId: os.veiculoId,
            titulo: os.titulo,
            descricaoProblema: os.descricaoProblema || '',
            diagnostico: os.diagnostico || '',
            observacoes: os.observacoes || '',
            status: os.status,
            prioridade: os.prioridade,
            dataPrevisaoEntrega: os.dataPrevisaoEntrega ? new Date(os.dataPrevisaoEntrega).toISOString().split('T')[0] : '',
            dataEntrega: os.dataEntrega ? new Date(os.dataEntrega).toISOString().split('T')[0] : '',
            valorPrevisto: os.valorPrevisto ? String(Number(os.valorPrevisto)) : '',
            valorFinal: os.valorFinal ? String(Number(os.valorFinal)) : '',
            tecnicoResponsavel: os.tecnicoResponsavel || '',
            acessoriosRecebidos: acessorios,
          })
        }
      } catch (e) { console.error(e) }
      finally { setLoading(false) }
    }
    if (id) fetchData()
  }, [id])

  useEffect(() => {
    if (form.clienteId) {
      setFilteredVeiculos(veiculos.filter(v => v.clienteId === form.clienteId))
    } else {
      setFilteredVeiculos(veiculos)
    }
  }, [form.clienteId, veiculos])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch(`/api/ordens-servico/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          dataPrevisaoEntrega: form.dataPrevisaoEntrega || null,
          dataEntrega: form.dataEntrega || null,
          valorPrevisto: form.valorPrevisto || null,
          valorFinal: form.valorFinal || null,
        })
      })
      if (res.ok) {
        toast({ title: 'OS atualizada com sucesso' })
        router.push(`/ordens-servico/${id}`)
      } else {
        const data = await res.json()
        toast({ title: 'Erro', description: data.error, variant: 'destructive' })
      }
    } catch (error) {
      toast({ title: 'Erro ao atualizar', variant: 'destructive' })
    } finally { setSaving(false) }
  }

  const toggleAcessorio = (item: string) => {
    setForm(f => ({
      ...f,
      acessoriosRecebidos: f.acessoriosRecebidos.includes(item)
        ? f.acessoriosRecebidos.filter(a => a !== item)
        : [...f.acessoriosRecebidos, item]
    }))
  }

  if (loading) return <MainLayout><div className="p-8 text-center text-gray-500">Carregando...</div></MainLayout>

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href={`/ordens-servico/${id}`}>
            <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-1" /> Voltar</Button>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Editar Ordem de Serviço</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Cliente e Veículo */}
          <Card className="shadow-sm">
            <CardHeader><CardTitle className="text-lg">Cliente e Veículo</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Cliente</Label>
                  <Select value={form.clienteId} onValueChange={(v) => setForm(f => ({ ...f, clienteId: v, veiculoId: '' }))}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {clientes.filter(c => c.ativo).map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Veículo</Label>
                  <Select value={form.veiculoId} onValueChange={(v) => setForm(f => ({ ...f, veiculoId: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {filteredVeiculos.filter(v => v.ativo).map(v => (
                        <SelectItem key={v.id} value={v.id}>{v.modelo}{v.placa ? ` (${v.placa})` : ''}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Dados */}
          <Card className="shadow-sm">
            <CardHeader><CardTitle className="text-lg">Dados da OS</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Título</Label>
                <Input value={form.titulo} onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={(v) => setForm(f => ({ ...f, status: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(STATUS_OS_LABELS).map(([k, l]) => (
                        <SelectItem key={k} value={k}>{l}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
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
              </div>
              <div className="space-y-2">
                <Label>Descrição do Problema</Label>
                <Textarea value={form.descricaoProblema} onChange={e => setForm(f => ({ ...f, descricaoProblema: e.target.value }))} rows={3} />
              </div>
              <div className="space-y-2">
                <Label>Diagnóstico</Label>
                <Textarea value={form.diagnostico} onChange={e => setForm(f => ({ ...f, diagnostico: e.target.value }))} rows={3} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Previsão de Entrega</Label>
                  <Input type="date" value={form.dataPrevisaoEntrega} onChange={e => setForm(f => ({ ...f, dataPrevisaoEntrega: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Data de Entrega</Label>
                  <Input type="date" value={form.dataEntrega} onChange={e => setForm(f => ({ ...f, dataEntrega: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Técnico</Label>
                  <Input value={form.tecnicoResponsavel} onChange={e => setForm(f => ({ ...f, tecnicoResponsavel: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Valor Previsto (R$)</Label>
                  <Input type="number" step="0.01" value={form.valorPrevisto} onChange={e => setForm(f => ({ ...f, valorPrevisto: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Valor Final (R$)</Label>
                  <Input type="number" step="0.01" value={form.valorFinal} onChange={e => setForm(f => ({ ...f, valorFinal: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Observações</Label>
                <Textarea value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} rows={2} />
              </div>
            </CardContent>
          </Card>

          {/* Acessórios */}
          <Card className="shadow-sm">
            <CardHeader><CardTitle className="text-lg">Acessórios Recebidos</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {ACESSORIOS_VEICULO.map(item => (
                  <div key={item} className="flex items-center gap-2">
                    <Checkbox id={`acc-${item}`} checked={form.acessoriosRecebidos.includes(item)} onCheckedChange={() => toggleAcessorio(item)} />
                    <label htmlFor={`acc-${item}`} className="text-sm cursor-pointer">{item}</label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
            <Link href={`/ordens-servico/${id}`}>
              <Button type="button" variant="outline">Cancelar</Button>
            </Link>
            <Button type="submit" className="bg-red-600 hover:bg-red-700 text-white" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Salvar Alterações
            </Button>
          </div>
        </form>
      </div>
    </MainLayout>
  )
}
