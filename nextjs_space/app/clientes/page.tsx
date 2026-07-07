'use client'

import { useEffect, useState, useCallback } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table'
import {
  Search, Plus, Edit, Trash2, Eye, Users, Car, FileText, Phone, Mail, Loader2, ChevronLeft, ChevronRight
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { Cliente } from '@/lib/types'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import Link from 'next/link'

const emptyForm = { nome: '', telefone: '', email: '', cpfCnpj: '', endereco: '', observacoes: '' }

export default function ClientesPage() {
  const { toast } = useToast()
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
  const [selectedCliente, setSelectedCliente] = useState<any>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  const fetchClientes = useCallback(async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({ page: page.toString(), limit: '15', ...(search && { search }) })
      const res = await fetch(`/api/clientes?${params}`)
      const data = await res.json()
      setClientes(data.clientes || [])
      setTotalPages(data.totalPages || 1)
      setTotal(data.total || 0)
    } catch { toast({ title: 'Erro', description: 'Erro ao carregar clientes', variant: 'destructive' }) }
    finally { setLoading(false) }
  }, [page, search, toast])

  useEffect(() => { fetchClientes() }, [fetchClientes])

  const handleSearchSubmit = (e: React.FormEvent) => { e.preventDefault(); setPage(1); fetchClientes() }

  const openNew = () => { setEditingId(null); setForm(emptyForm); setDialogOpen(true) }
  const openEdit = (c: Cliente) => {
    setEditingId(c.id)
    setForm({ nome: c.nome, telefone: c.telefone || '', email: c.email || '', cpfCnpj: c.cpfCnpj || '', endereco: c.endereco || '', observacoes: c.observacoes || '' })
    setDialogOpen(true)
  }

  const openDetail = async (id: string) => {
    setDetailOpen(true)
    setLoadingDetail(true)
    try {
      const res = await fetch(`/api/clientes/${id}`)
      const data = await res.json()
      setSelectedCliente(data)
    } catch { toast({ title: 'Erro', description: 'Erro ao carregar detalhes', variant: 'destructive' }) }
    finally { setLoadingDetail(false) }
  }

  const handleSave = async () => {
    if (!form.nome.trim()) { toast({ title: 'Erro', description: 'Nome é obrigatório', variant: 'destructive' }); return }
    setSaving(true)
    try {
      const url = editingId ? `/api/clientes/${editingId}` : '/api/clientes'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
      if (!res.ok) { const d = await res.json(); throw new Error(d.error) }
      toast({ title: editingId ? 'Cliente atualizado!' : 'Cliente criado!' })
      setDialogOpen(false)
      fetchClientes()
    } catch (err: any) { toast({ title: 'Erro', description: err.message, variant: 'destructive' }) }
    finally { setSaving(false) }
  }

  const handleDelete = async (id: string, nome: string) => {
    if (!confirm(`Deseja inativar o cliente "${nome}"? O histórico será mantido.`)) return
    try {
      const res = await fetch(`/api/clientes/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Erro')
      toast({ title: 'Cliente inativado' })
      fetchClientes()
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
              <Users className="h-7 w-7 text-red-600" /> Clientes
            </h1>
            <p className="text-gray-500 mt-1">{total} cliente{total !== 1 ? 's' : ''} cadastrado{total !== 1 ? 's' : ''}</p>
          </div>
          <Button onClick={openNew} className="bg-red-600 hover:bg-red-700 text-white">
            <Plus className="h-4 w-4 mr-2" /> Novo Cliente
          </Button>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input placeholder="Buscar por nome, telefone, e-mail ou CPF/CNPJ..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
          </div>
          <Button type="submit" variant="outline">Buscar</Button>
        </form>

        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead className="hidden md:table-cell">Telefone</TableHead>
                  <TableHead className="hidden md:table-cell">E-mail</TableHead>
                  <TableHead className="text-center">Orçamentos</TableHead>
                  <TableHead className="text-center">Veículos</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-10">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-red-600" />
                  </TableCell></TableRow>
                ) : clientes.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-10 text-gray-500">
                    Nenhum cliente encontrado
                  </TableCell></TableRow>
                ) : clientes.map(c => (
                  <TableRow key={c.id} className="hover:bg-gray-50">
                    <TableCell className="font-medium">{c.nome}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      {c.telefone ? <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{c.telefone}</span> : <span className="text-gray-400">-</span>}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {c.email ? <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{c.email}</span> : <span className="text-gray-400">-</span>}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                        <FileText className="h-3 w-3 mr-1" />{c._count?.orcamentos || 0}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">
                        <Car className="h-3 w-3 mr-1" />{c._count?.veiculos || 0}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openDetail(c.id)}><Eye className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => openEdit(c)}><Edit className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" className="text-red-600" onClick={() => handleDelete(c.id, c.nome)}><Trash2 className="h-4 w-4" /></Button>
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
              <DialogTitle>{editingId ? 'Editar Cliente' : 'Novo Cliente'}</DialogTitle>
              <DialogDescription>Preencha os dados do cliente</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-2">
              <div><Label>Nome *</Label><Input value={form.nome} onChange={e => setForm({ ...form, nome: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Telefone</Label><Input value={form.telefone} onChange={e => setForm({ ...form, telefone: e.target.value })} /></div>
                <div><Label>E-mail</Label><Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>CPF/CNPJ</Label><Input value={form.cpfCnpj} onChange={e => setForm({ ...form, cpfCnpj: e.target.value })} /></div>
                <div><Label>Endereço</Label><Input value={form.endereco} onChange={e => setForm({ ...form, endereco: e.target.value })} /></div>
              </div>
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
              <DialogTitle>Detalhes do Cliente</DialogTitle>
              <DialogDescription>Informações completas e histórico</DialogDescription>
            </DialogHeader>
            {loadingDetail ? (
              <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-red-600" /></div>
            ) : selectedCliente ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-sm text-gray-500">Nome</p><p className="font-medium">{selectedCliente.cliente.nome}</p></div>
                  <div><p className="text-sm text-gray-500">Telefone</p><p>{selectedCliente.cliente.telefone || '-'}</p></div>
                  <div><p className="text-sm text-gray-500">E-mail</p><p>{selectedCliente.cliente.email || '-'}</p></div>
                  <div><p className="text-sm text-gray-500">CPF/CNPJ</p><p>{selectedCliente.cliente.cpfCnpj || '-'}</p></div>
                  <div><p className="text-sm text-gray-500">Endereço</p><p>{selectedCliente.cliente.endereco || '-'}</p></div>
                  <div><p className="text-sm text-gray-500">Total Gasto</p><p className="font-bold text-red-600">{fmtCurrency(selectedCliente.totalGasto)}</p></div>
                </div>
                {selectedCliente.cliente.observacoes && <div><p className="text-sm text-gray-500">Observações</p><p>{selectedCliente.cliente.observacoes}</p></div>}

                {/* Veículos */}
                <div>
                  <h4 className="font-semibold flex items-center gap-2 mb-2"><Car className="h-4 w-4" /> Veículos ({selectedCliente.cliente.veiculos?.length || 0})</h4>
                  {selectedCliente.cliente.veiculos?.length > 0 ? (
                    <div className="grid gap-2">
                      {selectedCliente.cliente.veiculos.map((v: any) => (
                        <div key={v.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div>
                            <span className="font-medium">{v.marca ? `${v.marca} ` : ''}{v.modelo}</span>
                            {v.placa && <Badge variant="outline" className="ml-2">{v.placa}</Badge>}
                            {v.ano && <span className="text-sm text-gray-500 ml-2">{v.ano}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : <p className="text-gray-400 text-sm">Nenhum veículo cadastrado</p>}
                </div>

                {/* Últimos orçamentos */}
                <div>
                  <h4 className="font-semibold flex items-center gap-2 mb-2"><FileText className="h-4 w-4" /> Últimos Orçamentos ({selectedCliente.totalOrcamentos})</h4>
                  {selectedCliente.cliente.orcamentos?.length > 0 ? (
                    <div className="space-y-2">
                      {selectedCliente.cliente.orcamentos.slice(0, 10).map((o: any) => (
                        <Link key={o.id} href={`/orcamentos/${o.id}`} className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="font-medium">#{o.numero}</span>
                              <span className="text-sm text-gray-500 ml-2">{o.veiculoModelo}</span>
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
