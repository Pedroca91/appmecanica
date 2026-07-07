'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Image from 'next/image'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  FileText, User, Car, Wrench, Package,
  CheckCircle, ThumbsUp, ThumbsDown, MessageCircle, Loader2
} from 'lucide-react'

const STATUS_LABELS: Record<string, string> = {
  PENDENTE: 'Pendente',
  ENVIADO: 'Enviado',
  APROVADO: 'Aprovado',
  REPROVADO: 'Reprovado',
  CANCELADO: 'Cancelado',
  REJEITADO: 'Rejeitado',
}

const statusColors: Record<string, string> = {
  PENDENTE: 'bg-yellow-100 text-yellow-800',
  ENVIADO: 'bg-blue-100 text-blue-800',
  APROVADO: 'bg-green-100 text-green-800',
  REPROVADO: 'bg-red-100 text-red-800',
  CANCELADO: 'bg-gray-100 text-gray-800',
  REJEITADO: 'bg-red-100 text-red-800',
}

export default function OrcamentoPublicoPage() {
  const params = useParams()
  const token = params?.token as string
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [showApprovalDialog, setShowApprovalDialog] = useState(false)
  const [approvalAction, setApprovalAction] = useState<'aprovar' | 'reprovar'>('aprovar')
  const [comment, setComment] = useState('')
  const [clientName, setClientName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [approvalDone, setApprovalDone] = useState(false)
  const [approvalMsg, setApprovalMsg] = useState('')

  const fetchData = () => {
    if (!token) return
    fetch(`/api/orcamento-publico/${token}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then(d => setData(d))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [token])

  const handleApproval = async () => {
    setSubmitting(true)
    try {
      const res = await fetch(`/api/orcamento-publico/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ acao: approvalAction, comentario: comment, nomeCliente: clientName })
      })
      const result = await res.json()
      if (res.ok) {
        setApprovalDone(true)
        setApprovalMsg(result.message)
        setShowApprovalDialog(false)
        fetchData()
      } else {
        setApprovalMsg(result.error || 'Erro ao processar')
      }
    } catch {
      setApprovalMsg('Erro de conexão')
    } finally {
      setSubmitting(false)
    }
  }

  const openApproval = (action: 'aprovar' | 'reprovar') => {
    setApprovalAction(action)
    setComment('')
    setShowApprovalDialog(true)
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
    </div>
  )

  if (error || !data) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full"><CardContent className="p-8 text-center">
        <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
        <h2 className="text-xl font-bold mb-2">Orçamento não encontrado</h2>
        <p className="text-gray-500">O link pode estar expirado ou inválido.</p>
      </CardContent></Card>
    </div>
  )

  const { orcamento, oficina } = data
  const corPrimaria = oficina?.corPrimaria || '#dc2626'
  const corSecundaria = oficina?.corSecundaria || '#000000'
  const whatsappNumber = oficina?.whatsapp || oficina?.telefone || ''
  const canApprove = ['PENDENTE', 'ENVIADO'].includes(orcamento.status) && !orcamento.aprovadoEm

  const formatCurrency = (v: any) => {
    const num = typeof v === 'object' && v !== null ? Number(v) : Number(v)
    return isNaN(num) ? 'R$ 0,00' : num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="text-white py-6 px-4" style={{ background: `linear-gradient(135deg, ${corPrimaria}, ${corSecundaria})` }}>
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          {oficina?.logoUrl && (
            <div className="relative h-14 w-14 bg-white rounded-xl overflow-hidden shadow-md flex-shrink-0">
              <Image src={oficina.logoUrl} alt={oficina?.nome || 'Logo'} fill className="object-contain p-1" />
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold">{oficina?.nome || 'Oficina'}</h1>
            <div className="flex flex-wrap gap-3 text-sm mt-1 opacity-80">
              {oficina?.telefone && <span>{oficina.telefone}</span>}
              {oficina?.endereco && <span>• {oficina.endereco}</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 space-y-4 -mt-3">

        {/* Alerta de aprovação concluída */}
        {approvalDone && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
            <CheckCircle className="h-6 w-6 text-green-600 flex-shrink-0" />
            <p className="text-green-800 font-medium">{approvalMsg}</p>
          </div>
        )}

        {/* Info do Orçamento */}
        <Card className="shadow-lg border-0">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
              <div>
                <CardTitle className="text-xl">Orçamento #{orcamento.numero}</CardTitle>
                <p className="text-sm text-gray-500 mt-1">Emitido em {new Date(orcamento.createdAt).toLocaleDateString('pt-BR')}</p>
              </div>
              <Badge className={statusColors[orcamento.status] || 'bg-gray-100 text-gray-800'}>
                {STATUS_LABELS[orcamento.status] || orcamento.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <User className="h-5 w-5 mt-0.5 flex-shrink-0" style={{ color: corPrimaria }} />
                <div>
                  <p className="text-sm text-gray-500">Cliente</p>
                  <p className="font-medium">{orcamento.clienteNome}</p>
                </div>
              </div>
              {(orcamento.veiculoModelo || orcamento.veiculo) && (
                <div className="flex items-start gap-3">
                  <Car className="h-5 w-5 mt-0.5 flex-shrink-0" style={{ color: corPrimaria }} />
                  <div>
                    <p className="text-sm text-gray-500">Veículo</p>
                    <p className="font-medium">
                      {orcamento.veiculo?.modelo || orcamento.veiculoModelo}
                      {(orcamento.veiculo?.placa || orcamento.veiculoPlaca) ? ` (${orcamento.veiculo?.placa || orcamento.veiculoPlaca})` : ''}
                    </p>
                    {orcamento.veiculo && (
                      <p className="text-xs text-gray-400">{[orcamento.veiculo.marca, orcamento.veiculo.ano, orcamento.veiculo.cor].filter(Boolean).join(' · ')}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
            {orcamento.prazoValidade && (
              <p className="text-sm text-gray-500">Validade: {orcamento.prazoValidade} dias</p>
            )}
          </CardContent>
        </Card>

        {/* Serviços */}
        {orcamento.servicos?.length > 0 && (
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Wrench className="h-5 w-5" style={{ color: corPrimaria }} /> Serviços ({orcamento.servicos.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                {orcamento.servicos.map((s: any, i: number) => (
                  <div key={i} className="flex justify-between text-sm py-2 border-b border-gray-100 last:border-0">
                    <div>
                      <p className="font-medium">{s.descricao}</p>
                      <p className="text-gray-400">Qtd: {s.quantidade} × {formatCurrency(s.valorUnitario)}</p>
                    </div>
                    <span className="font-medium whitespace-nowrap">{formatCurrency(s.subtotal)}</span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 text-sm font-semibold">
                  <span>Subtotal Serviços</span>
                  <span>{formatCurrency(orcamento.subtotalServicos)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Peças */}
        {orcamento.pecas?.length > 0 && (
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Package className="h-5 w-5" style={{ color: corPrimaria }} /> Peças ({orcamento.pecas.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                {orcamento.pecas.map((p: any, i: number) => (
                  <div key={i} className="flex justify-between text-sm py-2 border-b border-gray-100 last:border-0">
                    <div>
                      <p className="font-medium">{p.descricao}</p>
                      <p className="text-gray-400">Qtd: {p.quantidade} × {formatCurrency(p.valorUnitario)}</p>
                    </div>
                    <span className="font-medium whitespace-nowrap">{formatCurrency(p.subtotal)}</span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 text-sm font-semibold">
                  <span>Subtotal Peças</span>
                  <span>{formatCurrency(orcamento.subtotalPecas)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Total */}
        <Card className="shadow-lg border-0" style={{ borderLeft: `4px solid ${corPrimaria}` }}>
          <CardContent className="p-6">
            <div className="flex justify-between items-center">
              <span className="text-lg font-bold text-gray-700">Valor Total</span>
              <span className="text-2xl font-bold" style={{ color: corPrimaria }}>{formatCurrency(orcamento.valorTotal)}</span>
            </div>
            {orcamento.observacoes && (
              <p className="text-sm text-gray-500 mt-3 border-t pt-3">{orcamento.observacoes}</p>
            )}
          </CardContent>
        </Card>

        {/* Botões de aprovação */}
        {canApprove && !approvalDone && (
          <Card className="shadow-lg border-2 border-orange-200 bg-orange-50">
            <CardContent className="p-6">
              <div className="text-center mb-4">
                <h3 className="text-lg font-bold text-orange-800">Aguardando sua aprovação</h3>
                <p className="text-sm text-orange-600 mt-1">Revise os valores acima e aprove ou reprove o orçamento</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={() => openApproval('aprovar')} className="bg-green-600 hover:bg-green-700 text-white gap-2 text-base py-5">
                  <ThumbsUp className="h-5 w-5" /> Aprovar Orçamento
                </Button>
                <Button onClick={() => openApproval('reprovar')} variant="outline" className="border-red-300 text-red-600 hover:bg-red-50 gap-2 text-base py-5">
                  <ThumbsDown className="h-5 w-5" /> Reprovar Orçamento
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Resposta já registrada */}
        {orcamento.aprovadoEm && (
          <Card className="shadow-sm border-0 bg-gray-50">
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">Resposta registrada em {new Date(orcamento.aprovadoEm).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              {orcamento.aprovadoPor && <p className="text-sm"><strong>Por:</strong> {orcamento.aprovadoPor}</p>}
              {orcamento.comentarioCliente && <p className="text-sm mt-1"><strong>Comentário:</strong> {orcamento.comentarioCliente}</p>}
            </CardContent>
          </Card>
        )}

        {/* Botão WhatsApp */}
        {whatsappNumber && (
          <div className="flex justify-center">
            <a
              href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá! Estou entrando em contato sobre o Orçamento #${orcamento.numero}.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-full font-medium shadow-lg transition-colors"
            >
              <MessageCircle className="h-5 w-5" />
              Falar com a oficina pelo WhatsApp
            </a>
          </div>
        )}

        {/* Footer */}
        <div className="text-center py-6 text-xs text-gray-400">
          <p>{oficina?.nome} • Orçamento #{orcamento.numero}</p>
        </div>
      </div>

      {/* Dialog de Aprovação/Reprovação */}
      <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className={approvalAction === 'aprovar' ? 'text-green-700' : 'text-red-700'}>
              {approvalAction === 'aprovar' ? '✅ Aprovar Orçamento' : '❌ Reprovar Orçamento'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">Seu nome</label>
              <input
                type="text"
                value={clientName}
                onChange={e => setClientName(e.target.value)}
                placeholder="Seu nome completo"
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1">
                Comentário {approvalAction === 'reprovar' && <span className="text-red-500">(obrigatório)</span>}
              </label>
              <textarea
                value={comment}
                onChange={e => setComment(e.target.value)}
                placeholder={approvalAction === 'aprovar' ? 'Comentário opcional...' : 'Motivo da reprovação...'}
                rows={3}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            {approvalMsg && !approvalDone && (
              <p className="text-sm text-red-600">{approvalMsg}</p>
            )}
            <div className="flex gap-3">
              <Button
                onClick={handleApproval}
                disabled={submitting || (approvalAction === 'reprovar' && !comment.trim())}
                className={approvalAction === 'aprovar' ? 'bg-green-600 hover:bg-green-700 flex-1' : 'bg-red-600 hover:bg-red-700 flex-1'}
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                  approvalAction === 'aprovar' ? 'Confirmar Aprovação' : 'Confirmar Reprovação'
                )}
              </Button>
              <Button variant="outline" onClick={() => setShowApprovalDialog(false)} disabled={submitting}>
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
