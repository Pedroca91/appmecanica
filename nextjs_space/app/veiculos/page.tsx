'use client'

import { useEffect, useState, useCallback } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table'
import {
  Search, Plus, Edit, Trash2, Eye, Car, FileText, User, Loader2, ChevronLeft, ChevronRight
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { Veiculo, Cliente } from '@/lib/types'
import Link from 'next/link'

const emptyForm = { clienteId: '', placa: '', marca: '', modelo: '', ano: '', cor: '', quilometragem: '', observacoes: '' }

export default function VeiculosPage() {
  const { toast } = useToast()
  const [veiculos, setVeiculos] = useState<Veiculo[]>([])
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [selectedVeiculo, setSelectedVeiculo] = useState<any>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  const fetchVeiculos = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({ page: page.toString(), limit: '15', ...(search && { search }) })
      const res = await fetch(`/api/veiculos?${params}`)
      const data = await res.json()
      setVeiculos(data.veiculos || [])
      setTotalPages(data.totalPages || 1)
      setTotal(data.total || 0)
    } catch { toast({ title: 'Erro', description: 'Erro ao carregar veículos', variant: 'destructive' }) }
    finally { setLoading(false) }
  }, [page, search, toast])

  const fetchClientes = async () => {
    try {
      const res = await fetch('/api/clientes?all=true')
      const data = await res.json()
      setClientes(data.clientes || [])
    } catch { /* silently fail */ }
  }

  useEffect(() => { fetchVeiculos() }, [fetchVeiculos])

  const handleSearchSubmit = (e: React.FormEvent) => { e.preventDefault(); setPage(1); fetchVeiculos() }

  const openNew = () => { setEditingId(null); setForm(emptyForm); fetchClientes(); setDialogOpen(true) }
  const openEdit = (v: Veiculo) => {
    setEditingId(v.id)
    setForm({ clienteId: v.clienteId, placa: v.placa || '', marca: v.marca || '', modelo: v.modelo, ano: v.ano || '', cor: v.cor || '', quilometragem: v.quilometragem || '', observacoes: v.observacoes || '' })
    fetchClientes()
    setDialogOpen(true)
  }

  const openDetail = async (id: string) => {
    setDetailOpen(true)
    setLoadingDetail(true)
    try {
      const res = await fetch(`/api/veiculos/${id}`)
      const data = await res.json()
      setSelectedVeiculo(data.veiculo)
    } catch { toast({ title: 'Erro', description: 'Erro ao carregar detalhes', variant: 'destructive' }) }
    finally { setLoadingDetail(false) }
  }

  const handleSave = async () => {
    if (!form.modelo.trim()) { toast({ title: 'Erro', description: 'Modelo é obrigatório', variant: 'destructive' }); return }
    if (!editingId && !form.clienteId) { toast({ title: 'Erro', description: 'Selecione um cliente', variant: 'destructive' }); return }
    setSaving(true)
    try {
      const url = editingId ? `/api/veiculos/${editingId}` : '/api/veiculos'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      if (!res.ok) { const d = await res.json(); throw new Error(d.error) }
      toast({ title: editingId ? 'Veículo atualizado!' : 'Veículo criado!' })
      setDialogOpen(false)
      fetchVeiculos()
    } catch (err: any) { toast({ title: 'Erro', description: err.message, variant: 'destructive' }) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id: string, modelo: string) => {
    if (!confirm(`Deseja inativar o veículo "${modelo}"? O histórico será mantido.`)) return
    try {
      const res = await fetch(`/api/veiculos/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Erro')
      toast({ title: 'Veículo inativado' })
      fetchVeiculos()
    } catch { toast({ title: 'Erro', description: 'Erro ao inativar', variant: 'destructive' }) }
  }

  const fmtCurrency = (v: any) => {
    const n = typeof v === 'object' && v?.toNumber ? v.toNumber() : Number(v)
    return isNaN(n) ? 'R$ 0,00' : n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  }

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Car className="h-7 w-7 text-red-600" /> Veículos
            </h1>
            <p className="text-gray-500 mt-1">{total} veículo{total !== 1 ? 's' : ''} cadastrado{total !== 1 ? 's' : ''}</p>
          </div>
          <Button onClick={openNew} className="bg-red-600 hover:bg-red-700 text-white">
            <Plus className="h-4 w-4 mr-2" /> Novo Veículo
          </Button>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input placeholder="Buscar por placa, modelo, marca ou cliente..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
          </div>
          <Button type="submit" variant="outline">Buscar</Button>
        </form>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Veículo</TableHead>
                  <TableHead>Placa</TableHead>
                  <TableHead className="hidden md:table-cell">Cliente</TableHead>
                  <TableHead className="hidden md:table-cell">Ano</TableHead>
                  <TableHead className="text-center">Orçamentos</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-10">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-red-600" />
                  </TableCell></TableRow>
                ) : veiculos.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-10 text-gray-500">
                    Nenhum veículo encontrado
                  </TableCell></TableRow>
                ) : veiculos.map(v => (
                  <TableRow key={v.id} className="hover:bg-gray-50">
                    <TableCell className="font-medium">{v.marca ? `${v.marca} ` : ''}{v.modelo}{v.cor ? ` - ${v.cor}` : ''}</TableCell>
                    <TableCell>{v.placa ? <Badge variant="outline">{v.placa}</Badge> : <span className="text-gray-400">-</span>}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      {v.cliente ? <span className="flex items-center gap-1"><User className="h-3 w-3" />{v.cliente.nome}</span> : '-'}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{v.ano || '-'}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                        <FileText className="h-3 w-3 mr-1" />{v._count?.orcamentos || 0}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openDetail(v.id)}><Eye className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => openEdit(v)}><Edit className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" className="text-red-600" onClick={() => handleDelete(v.id, v.modelo)}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {totalPages > 1 && (
          <div className="flex justify-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="h-4 w-4" /> Anterior
            </Button>
            <span className="flex items-center text-sm text-gray-600">Página {page} de {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
              Próxima <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Dialog criar/editar */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>{editingId ? 'Editar Veículo' : 'Novo Veículo'}</DialogTitle>
              <DialogDescription>Preencha os dados do veículo</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              {!editingId && (
                <div>
                  <Label>Cliente *</Label>
                  <Select value={form.clienteId} onValueChange={v => setForm({ ...form, clienteId: v })}>
                    <SelectTrigger><SelectValue placeholder="Selecione o cliente" /></SelectTrigger>
                    <SelectContent>
                      {clientes.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Marca</Label><Input value={form.marca} onChange={e => setForm({ ...form, marca: e.target.value })} placeholder="Ex: Fiat, VW, Toyota" /></div>
                <div><Label>Modelo *</Label><Input value={form.modelo} onChange={e => setForm({ ...form, modelo: e.target.value })} placeholder="Ex: Uno, Gol, Corolla" /></div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div><Label>Placa</Label><Input value={form.placa} onChange={e => setForm({ ...form, placa: e.target.value.toUpperCase() })} placeholder="ABC-1234" /></div>
                <div><Label>Ano</Label><Input value={form.ano} onChange={e => setForm({ ...form, ano: e.target.value })} placeholder="2024" /></div>
                <div><Label>Cor</Label><Input value={form.cor} onChange={e => setForm({ ...form, cor: e.target.value })} placeholder="Prata" /></div>
              </div>
              <div><Label>Quilometragem</Label><Input value={form.quilometragem} onChange={e => setForm({ ...form, quilometragem: e.target.value })} placeholder="50.000 km" /></div>
              <div><Label>Observações</Label><Textarea value={form.observacoes} onChange={e => setForm({ ...form, observacoes: e.target.value })} rows={2} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave} disabled={saving} className="bg-red-600 hover:bg-red-700 text-white">
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}{editingId ? 'Salvar' : 'Criar'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog detalhes */}
        <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Detalhes do Veículo</DialogTitle>
              <DialogDescription>Informações completas e histórico</DialogDescription>
            </DialogHeader>
            {loadingDetail ? (
              <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-red-600" /></div>
            ) : selectedVeiculo ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-sm text-gray-500">Veículo</p><p className="font-medium">{selectedVeiculo.marca ? `${selectedVeiculo.marca} ` : ''}{selectedVeiculo.modelo}</p></div>
                  <div><p className="text-sm text-gray-500">Placa</p><p>{selectedVeiculo.placa || '-'}</p></div>
                  <div><p className="text-sm text-gray-500">Ano</p><p>{selectedVeiculo.ano || '-'}</p></div>
                  <div><p className="text-sm text-gray-500">Cor</p><p>{selectedVeiculo.cor || '-'}</p></div>
                  <div><p className="text-sm text-gray-500">Quilometragem</p><p>{selectedVeiculo.quilometragem || '-'}</p></div>
                  <div><p className="text-sm text-gray-500">Cliente</p><p className="font-medium">{selectedVeiculo.cliente?.nome || '-'}</p></div>
                </div>
                {selectedVeiculo.observacoes && <div><p className="text-sm text-gray-500">Observações</p><p>{selectedVeiculo.observacoes}</p></div>}

                <div>
                  <h4 className="font-semibold flex items-center gap-2 mb-2"><FileText className="h-4 w-4" /> Histórico de Orçamentos ({selectedVeiculo._count?.orcamentos || 0})</h4>
                  {selectedVeiculo.orcamentos?.length > 0 ? (
                    <div className="space-y-2">
                      {selectedVeiculo.orcamentos.map((o: any) => (
                        <Link key={o.id} href={`/orcamentos/${o.id}`} className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="font-medium">#{o.numero}</span>
                              <span className="text-sm text-gray-500 ml-2">{o.clienteNome}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={o.status === 'APROVADO' ? 'default' : o.status === 'REJEITADO' ? 'destructive' : 'secondary'}>
                                {o.status === 'APROVADO' ? 'Aprovado' : o.status === 'REJEITADO' ? 'Rejeitado' : 'Pendente'}
                              </Badge>
                              <span className="font-bold">{fmtCurrency(o.valorTotal)}</span>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : <p className="text-gray-400 text-sm">Nenhum orçamento</p>}
                </div>
              </div>
            ) : null}
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  )
}
