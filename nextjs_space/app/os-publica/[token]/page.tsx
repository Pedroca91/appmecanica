'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Image from 'next/image'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  ClipboardList, User, Car, Camera, AlertTriangle, Wrench,
  CheckCircle, MessageCircle, ThumbsUp, ThumbsDown, Phone,
  FileText, Loader2, Send
} from 'lucide-react'

const STATUS_OS_LABELS: Record<string, string> = {
  ABERTA: 'Aberta',
  EM_DIAGNOSTICO: 'Em Diagnóstico',
  AGUARDANDO_ORCAMENTO: 'Aguardando Orçamento',
  AGUARDANDO_APROVACAO: 'Aguardando Aprovação',
  EM_EXECUCAO: 'Em Execução',
  AGUARDANDO_PECA: 'Aguardando Peça',
  PRONTA: 'Pronta',
  ENTREGUE: 'Entregue',
  CANCELADA: 'Cancelada',
}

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

const PRIORIDADE_LABELS: Record<string, string> = {
  BAIXA: 'Baixa',
  MEDIA: 'Média',
  NORMAL: 'Normal',
  ALTA: 'Alta',
  URGENTE: 'Urgente',
}

export default function OSPublicaPage() {
  const params = useParams()
  const token = params?.token as string
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [selectedFoto, setSelectedFoto] = useState<any>(null)
  const [showApprovalDialog, setShowApprovalDialog] = useState(false)
  const [approvalAction, setApprovalAction] = useState<'aprovar' | 'reprovar'>('aprovar')
  const [comment, setComment] = useState('')
  const [clientName, setClientName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [approvalDone, setApprovalDone] = useState(false)
  const [approvalMsg, setApprovalMsg] = useState('')

  const fetchData = () => {
    if (!token) return
    fetch(`/api/os-publica/${token}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json() })
      .then(d => setData(d))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [token])

  const handleApproval = async () => {
    setSubmitting(true)
    try {
      const res = await fetch(`/api/os-publica/${token}`, {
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
        <ClipboardList className="h-12 w-12 mx-auto mb-4 text-gray-300" />
        <h2 className="text-xl font-bold mb-2">OS não encontrada</h2>
        <p className="text-gray-500">O link pode estar expirado ou inválido.</p>
      </CardContent></Card>
    </div>
  )

  const { os, oficina } = data
  const corPrimaria = oficina?.corPrimaria || '#dc2626'
  const corSecundaria = oficina?.corSecundaria || '#000000'
  const whatsappNumber = oficina?.whatsapp || oficina?.telefone || ''
  const canApprove = os.status === 'AGUARDANDO_APROVACAO' && !os.aprovadoEm

  const formatCurrency = (v: any) => {
    const num = typeof v === 'object' && v !== null ? Number(v) : Number(v)
    return isNaN(num) ? 'R$ 0,00' : num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header com branding da oficina */}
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

        {/* Info da OS */}
        <Card className="shadow-lg border-0">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-3">
              <div>
                <CardTitle className="text-xl">OS #{os.numero}</CardTitle>
                <p className="text-gray-600 mt-1">{os.titulo}</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Badge className={statusColors[os.status] || 'bg-gray-100 text-gray-800'}>
                  {STATUS_OS_LABELS[os.status] || os.status}
                </Badge>
                <Badge variant="secondary">{PRIORIDADE_LABELS[os.prioridade] || os.prioridade}</Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <User className="h-5 w-5 mt-0.5 flex-shrink-0" style={{ color: corPrimaria }} />
                <div>
                  <p className="text-sm text-gray-500">Cliente</p>
                  <p className="font-medium">{os.cliente?.nome}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Car className="h-5 w-5 mt-0.5 flex-shrink-0" style={{ color: corPrimaria }} />
                <div>
                  <p className="text-sm text-gray-500">Veículo</p>
                  <p className="font-medium">{os.veiculo?.modelo}{os.veiculo?.placa ? ` (${os.veiculo.placa})` : ''}</p>
                  {(os.veiculo?.marca || os.veiculo?.ano) && (
                    <p className="text-xs text-gray-400">{[os.veiculo.marca, os.veiculo.ano, os.veiculo.cor].filter(Boolean).join(' · ')}</p>
                  )}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div><p className="text-gray-500">Entrada</p><p>{new Date(os.dataEntrada).toLocaleDateString('pt-BR')}</p></div>
              {os.dataPrevisaoEntrega && <div><p className="text-gray-500">Previsão</p><p>{new Date(os.dataPrevisaoEntrega).toLocaleDateString('pt-BR')}</p></div>}
              {os.dataEntrega && <div><p className="text-gray-500">Entrega</p><p>{new Date(os.dataEntrega).toLocaleDateString('pt-BR')}</p></div>}
            </div>
            {os.descricaoProblema && <div><p className="text-sm text-gray-500">Problema Relatado</p><p className="text-sm">{os.descricaoProblema}</p></div>}
            {os.diagnostico && <div><p className="text-sm text-gray-500">Diagnóstico</p><p className="text-sm">{os.diagnostico}</p></div>}
          </CardContent>
        </Card>

        {/* Orçamento vinculado */}
        {os.orcamento && (
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <FileText className="h-5 w-5" style={{ color: corPrimaria }} /> Orçamento #{os.orcamento.numero}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {os.orcamento.servicos?.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Serviços</p>
                  <div className="space-y-1">
                    {os.orcamento.servicos.map((s: any, i: number) => (
                      <div key={i} className="flex justify-between text-sm py-1 border-b border-gray-100">
                        <span>{s.descricao} (x{s.quantidade})</span>
                        <span className="font-medium">{formatCurrency(s.subtotal)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {os.orcamento.pecas?.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Peças</p>
                  <div className="space-y-1">
                    {os.orcamento.pecas.map((p: any, i: number) => (
                      <div key={i} className="flex justify-between text-sm py-1 border-b border-gray-100">
                        <span>{p.descricao} (x{p.quantidade})</span>
                        <span className="font-medium">{formatCurrency(p.subtotal)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex justify-between items-center pt-2 border-t font-bold text-lg">
                <span>Total</span>
                <span style={{ color: corPrimaria }}>{formatCurrency(os.orcamento.valorTotal)}</span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Botões de aprovação */}
        {canApprove && !approvalDone && (
          <Card className="shadow-lg border-2 border-orange-200 bg-orange-50">
            <CardContent className="p-6">
              <div className="text-center mb-4">
                <h3 className="text-lg font-bold text-orange-800">Aguardando sua aprovação</h3>
                <p className="text-sm text-orange-600 mt-1">Revise os detalhes acima e aprove ou reprove o serviço</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={() => openApproval('aprovar')} className="bg-green-600 hover:bg-green-700 text-white gap-2 text-base py-5">
                  <ThumbsUp className="h-5 w-5" /> Aprovar Serviço
                </Button>
                <Button onClick={() => openApproval('reprovar')} variant="outline" className="border-red-300 text-red-600 hover:bg-red-50 gap-2 text-base py-5">
                  <ThumbsDown className="h-5 w-5" /> Reprovar Serviço
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Resposta já registrada */}
        {os.aprovadoEm && (
          <Card className="shadow-sm border-0 bg-gray-50">
            <CardContent className="p-4">
              <p className="text-sm text-gray-500">Resposta do cliente registrada em {new Date(os.aprovadoEm).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              {os.aprovadoPor && <p className="text-sm"><strong>Por:</strong> {os.aprovadoPor}</p>}
              {os.comentarioCliente && <p className="text-sm mt-1"><strong>Comentário:</strong> {os.comentarioCliente}</p>}
            </CardContent>
          </Card>
        )}

        {/* Vistoria */}
        {os.vistoria && (
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-3"><CardTitle className="text-lg flex items-center gap-2"><CheckCircle className="h-5 w-5 text-green-600" /> Vistoria de Entrada</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {os.vistoria.quilometragemEntrada && <p><span className="text-gray-500">Quilometragem:</span> {os.vistoria.quilometragemEntrada} km</p>}
              {os.vistoria.nivelCombustivel && <p><span className="text-gray-500">Combustível:</span> {os.vistoria.nivelCombustivel}</p>}
              {os.vistoria.observacoesGerais && <p><span className="text-gray-500">Observações:</span> {os.vistoria.observacoesGerais}</p>}
            </CardContent>
          </Card>
        )}

        {/* Fotos (apenas visíveis ao cliente) */}
        {os.fotos?.length > 0 && (
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-3"><CardTitle className="text-lg flex items-center gap-2"><Camera className="h-5 w-5 text-blue-600" /> Fotos ({os.fotos.length})</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {os.fotos.map((foto: any) => (
                  <div key={foto.id} className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer" onClick={() => setSelectedFoto(foto)}>
                    {foto.signedUrl && <Image src={foto.signedUrl} alt={foto.descricao || foto.categoria} fill className="object-cover" />}
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 p-2">
                      <p className="text-white text-xs">{foto.categoria}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Avarias */}
        {os.avarias?.length > 0 && (
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-3"><CardTitle className="text-lg flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-orange-600" /> Avarias ({os.avarias.length})</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {os.avarias.map((av: any, i: number) => (
                  <div key={i} className="flex items-start gap-3 pb-3 border-b last:border-0">
                    <div>
                      <div className="flex gap-2">
                        <Badge variant="secondary">{av.tipo}</Badge>
                        <Badge className={av.gravidade === 'Grave' ? 'bg-red-100 text-red-700' : av.gravidade === 'Média' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}>{av.gravidade}</Badge>
                      </div>
                      <p className="text-sm mt-1"><span className="text-gray-500">Local:</span> {av.local}</p>
                      {av.descricao && <p className="text-sm text-gray-600">{av.descricao}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Peças com Defeito */}
        {os.pecasDefeito?.length > 0 && (
          <Card className="shadow-sm border-0">
            <CardHeader className="pb-3"><CardTitle className="text-lg flex items-center gap-2"><Wrench className="h-5 w-5" style={{ color: corPrimaria }} /> Peças com Defeito ({os.pecasDefeito.length})</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {os.pecasDefeito.map((p: any, i: number) => (
                  <div key={i} className="pb-3 border-b last:border-0">
                    <div className="flex justify-between items-start">
                      <p className="font-medium">{p.nomePeca}</p>
                      <Badge variant="secondary">{p.status}</Badge>
                    </div>
                    {p.localizacao && <p className="text-sm text-gray-500">Local: {p.localizacao}</p>}
                    {p.descricaoDefeito && <p className="text-sm text-gray-600">{p.descricaoDefeito}</p>}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Botão WhatsApp */}
        {whatsappNumber && (
          <div className="flex justify-center">
            <a
              href={`https://wa.me/${whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá! Estou entrando em contato sobre a OS #${os.numero}.`)}`}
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
          <p>{oficina?.nome} • Acompanhamento de Ordem de Serviço</p>
        </div>
      </div>

      {/* Photo Lightbox */}
      <Dialog open={!!selectedFoto} onOpenChange={() => setSelectedFoto(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>{selectedFoto?.descricao || selectedFoto?.categoria}</DialogTitle></DialogHeader>
          {selectedFoto?.signedUrl && (
            <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
              <Image src={selectedFoto.signedUrl} alt={selectedFoto.descricao || ''} fill className="object-contain" />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog de Aprovação/Reprovação */}
      <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className={approvalAction === 'aprovar' ? 'text-green-700' : 'text-red-700'}>
              {approvalAction === 'aprovar' ? '✅ Aprovar Serviço' : '❌ Reprovar Serviço'}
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
